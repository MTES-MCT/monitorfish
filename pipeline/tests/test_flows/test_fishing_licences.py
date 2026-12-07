import datetime
import io
import os
from email.message import EmailMessage
from unittest.mock import patch

import pandas as pd
import pytest
import requests_mock
from prefect import task
from prefect.logging import disable_run_logger

from config import CNSP_FRANCE_EMAIL_ADDRESS
from src.flows.fishing_licences import (
    FISHING_LICENCES_PAGE_URL,
    download_fishing_licences_file,
    extract_fishing_licences_file_url,
    fishing_licences_flow,
    load_fishing_licences,
    parse_date,
    parse_registration_number,
    read_fishing_licences_sheets,
    send_message,
    transform_fishing_licences,
)
from src.read_query import read_query

COLUMNS = [
    "NOM",
    "QM",
    "IMMAT",
    "TYPE",
    "ZONE",
    "INFO COMPLEMENTAIRE",
    "DEBUT",
    "FIN",
    "DELIVRANCE",
    "AUTORITE",
]


def make_ods() -> bytes:
    def sheet(rows, delivrance="DELIVRANCE"):
        cols = [delivrance if c == "DELIVRANCE" else c for c in COLUMNS]
        return pd.DataFrame(rows, columns=cols)

    memn = sheet(
        [
            ["VESSEL ONE", "CH", 111111, "COQUILLE", "HDF", None, 2026, 2027,
             pd.Timestamp("2026-12-02"), "AUTHORITY A"],
        ]
    )  # fmt: skip
    namo = sheet(
        [
            ["VESSEL TWO", "BR  ", "222 222", "COQUILLES", "LORIENT", " ", "2026/2027",
             pd.Timestamp("2027-12-31"), pd.Timestamp("2026-08-12"), "AUTHORITY B"],
        ],
        delivrance="DATE DE DELIVRANCE/MAJ",
    )  # fmt: skip
    sa = sheet(
        [
            ["VESSEL THREE", "LS", 333333, "SENNE", "CHARENTE", "Campagne 2026",
             pd.Timestamp("2026-01-01"), pd.Timestamp("2026-12-31"), None, "AUTHORITY C"],
        ]
    )  # fmt: skip
    med = sheet(
        [
            ["VESSEL FOUR", None, "444444/555555", "OURSINS", "CORSE", None,
             "Campagne 2026", None, None, "AUTHORITY D"],
        ]
    )  # fmt: skip

    buffer = io.BytesIO()
    with pd.ExcelWriter(buffer, engine="odf") as writer:
        pd.DataFrame({"a": [1]}).to_excel(writer, sheet_name="Global_Data")
        memn.to_excel(writer, sheet_name="GL_MEMN", index=False)
        namo.to_excel(writer, sheet_name="GL_NAMO", index=False)
        sa.to_excel(writer, sheet_name="GL_SA", index=False)
        med.to_excel(writer, sheet_name="GL_MED", index=False)
        pd.DataFrame({"a": [1]}).to_excel(writer, sheet_name="AGP_import")
    return buffer.getvalue()


def make_page(n_links: int) -> str:
    links = "".join(
        f'<li><a href="/IMG/ods/file{i}.ods"><span>f</span></a></li>'
        for i in range(n_links)
    )
    return f'<html><body><ul class="download-list">{links}</ul></body></html>'


def test_extract_fishing_licences_file_url():
    with requests_mock.Mocker() as m:
        m.get(FISHING_LICENCES_PAGE_URL, text=make_page(1))
        with disable_run_logger():
            url = extract_fishing_licences_file_url.fn()

    assert url == "https://legipeche.metier.e2.rie.gouv.fr/IMG/ods/file0.ods"


@pytest.mark.parametrize("n_links", [0, 2])
def test_extract_fishing_licences_file_url_raises_unless_single_link(n_links):
    with requests_mock.Mocker() as m:
        m.get(FISHING_LICENCES_PAGE_URL, text=make_page(n_links))
        with disable_run_logger(), pytest.raises(ValueError, match="exactly 1 element"):
            extract_fishing_licences_file_url.fn()


def test_download_fishing_licences_file_raises_if_not_ods():
    with requests_mock.Mocker() as m:
        m.get("https://example.com/f.ods", content=b"not an ods")
        with pytest.raises(ValueError, match="not an ods file"):
            download_fishing_licences_file.fn("https://example.com/f.ods")


def test_parse_date():
    ts = pd.Timestamp("2026-08-12")
    assert parse_date(ts, is_end=False) == (datetime.date(2026, 8, 12), False)
    assert parse_date(2026, is_end=False) == (datetime.date(2026, 1, 1), False)
    assert parse_date(2027, is_end=True) == (datetime.date(2027, 12, 31), False)
    assert parse_date("2026/2027", is_end=False) == (datetime.date(2026, 1, 1), False)
    assert parse_date("2025/2026", is_end=True) == (datetime.date(2026, 12, 31), False)
    assert parse_date("Campagne 2026", is_end=False) == (
        datetime.date(2026, 1, 1),
        False,
    )
    assert parse_date("31/12/2026", is_end=True) == (datetime.date(2026, 12, 31), False)
    assert parse_date(None, is_end=True) == (None, False)
    assert parse_date(" ", is_end=True) == (None, False)
    # Errors
    assert parse_date("n'importe quoi", is_end=True) == (None, True)
    assert parse_date("32/13/2026", is_end=True) == (None, True)
    assert parse_date(pd.Timestamp("0226-12-31"), is_end=True) == (None, True)


def test_parse_registration_number():
    assert parse_registration_number(111111) == ("111111", False)
    assert parse_registration_number("222 222") == ("222222", False)
    assert parse_registration_number(12345) == ("012345", False)
    assert parse_registration_number("444444/555555") == (None, True)
    assert parse_registration_number("XX999999") == (None, True)
    assert parse_registration_number(None) == (None, True)


def test_read_and_transform_fishing_licences():
    raw = read_fishing_licences_sheets.fn(make_ods())
    res, errors = transform_fishing_licences.fn(raw)

    assert res.facade.tolist() == ["MEMN", "NAMO", "SA", "MED"]
    assert res.columns.tolist() == [
        "facade",
        "vessel_name",
        "maritime_district",
        "registration_number",
        "licence_type",
        "zone",
        "additional_information",
        "start_date",
        "end_date",
        "issue_date",
        "authority",
    ]
    assert res.registration_number.tolist() == ["111111", "222222", "333333", None]
    assert res.maritime_district.tolist() == ["CH", "BR", "LS", None]
    assert res.additional_information.tolist() == [None, None, "Campagne 2026", None]
    assert res.start_date.tolist() == [
        datetime.date(2026, 1, 1),
        datetime.date(2026, 1, 1),
        datetime.date(2026, 1, 1),
        datetime.date(2026, 1, 1),
    ]
    assert res.end_date.tolist() == [
        datetime.date(2027, 12, 31),
        datetime.date(2027, 12, 31),
        datetime.date(2026, 12, 31),
        None,
    ]
    assert res.issue_date.tolist() == [
        datetime.date(2026, 12, 2),
        datetime.date(2026, 8, 12),
        None,
        None,
    ]

    assert errors.to_dict(orient="records") == [
        {
            "facade": "MED",
            "source_row": 2,
            "vessel_name": "VESSEL FOUR",
            "column": "IMMAT",
            "value": "444444/555555",
        }
    ]


def test_transform_fishing_licences_ignores_blank_lines():
    raw = read_fishing_licences_sheets.fn(make_ods())
    blank_line = {c: None for c in raw.columns}
    blank_line.update({"facade": "MED", "source_row": 99, "vessel_name": "  "})
    raw = pd.concat([raw, pd.DataFrame([blank_line])], ignore_index=True)

    res, errors = transform_fishing_licences.fn(raw)

    assert len(res) == 4
    assert errors.source_row.tolist() == [2]


def test_load_fishing_licences_raises_if_empty():
    empty = pd.DataFrame(columns=["facade", "vessel_name"])
    with disable_run_logger(), pytest.raises(ValueError, match="No fishing licences"):
        load_fishing_licences.fn(empty)


def test_read_fishing_licences_sheets_raises_on_missing_tab():
    buffer = io.BytesIO()
    with pd.ExcelWriter(buffer, engine="odf") as writer:
        pd.DataFrame({"a": [1]}).to_excel(writer, sheet_name="GL_MEMN")
    with pytest.raises(ValueError):
        read_fishing_licences_sheets.fn(buffer.getvalue())


@patch("src.flows.fishing_licences.send_message")
@patch("src.flows.fishing_licences.extract_fishing_licences_file_url")
@patch("src.flows.fishing_licences.download_fishing_licences_file")
def test_flow(mock_download, mock_extract, mock_send_message, reset_test_data):
    mock_extract.side_effect = task(lambda: "url")
    mock_download.side_effect = task(lambda url: make_ods())
    mock_send_message.side_effect = task(lambda msg, is_integration: None)

    state = fishing_licences_flow(return_state=True)
    assert state.is_completed()

    res = read_query(
        "SELECT * FROM fishing_licences ORDER BY id", db="monitorfish_remote"
    )
    assert res.facade.tolist() == ["MEMN", "NAMO", "SA", "MED"]
    assert res.registration_number.tolist() == ["111111", "222222", "333333", None]
    assert res.start_date.tolist() == [datetime.date(2026, 1, 1)] * 4

    email = state.result()
    assert isinstance(email, EmailMessage)
    assert email["To"] == CNSP_FRANCE_EMAIL_ADDRESS
    assert (
        email["subject"] == "[Monitorfish] Licences de pêche : erreurs dans le fichier"
    )
    html = email.get_body().get_content()
    assert "444444/555555" in html
    assert "VESSEL FOUR" in html
    assert "1 valeur(s)" in html
    assert [a.get_filename() for a in email.iter_attachments()] == [
        "erreurs_licences_de_peche.csv"
    ]


def test_requests_are_made_without_proxy(monkeypatch):
    for var in ["http_proxy", "HTTPS_PROXY", "ALL_PROXY"]:
        monkeypatch.setenv(var, "http://proxy.example:3128")

    with requests_mock.Mocker() as m:
        m.get(FISHING_LICENCES_PAGE_URL, text=make_page(1))
        with disable_run_logger():
            extract_fishing_licences_file_url.fn()

    assert not any(
        v in os.environ
        for v in ["http_proxy", "https_proxy", "all_proxy"]
        + ["HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY"]
    )


@pytest.mark.parametrize("is_integration,expected_calls", [(True, 0), (False, 1)])
def test_send_message_is_mocked_in_integration(is_integration, expected_calls):
    msg = EmailMessage()
    with patch("src.flows.fishing_licences.send_email") as mock_send_email:
        with disable_run_logger():
            send_message.fn(msg, is_integration=is_integration)

    assert mock_send_email.call_count == expected_calls
