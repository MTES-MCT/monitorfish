import datetime
import io
import os
import re
import zipfile
from email.message import EmailMessage
from typing import List, Optional, Tuple
from urllib.parse import urljoin

import jinja2
import pandas as pd
import requests
from parsel import Selector
from prefect import flow, get_run_logger, task

from config import (
    CNSP_FRANCE_EMAIL_ADDRESS,
    EMAIL_STYLESHEETS_LOCATION,
    EMAIL_TEMPLATES_LOCATION,
    IS_INTEGRATION,
)
from src.generic_tasks import load
from src.helpers.emails import create_html_email, send_email
from src.sentry import report_flow_failure_to_sentry
from src.shared_tasks.dates import get_utcnow

FISHING_LICENCES_PAGE_URL = (
    "https://legipeche.metier.e2.rie.gouv.fr/global-licence-a14585.html"
)
DOWNLOAD_LINKS_XPATH = '//ul[@class="download-list"]/li/a'
ODS_MIMETYPE = "application/vnd.oasis.opendocument.spreadsheet"

# `2026`, `2026/2027`, `Campagne 2026`, `campagne 2026-2027`
CAMPAIGN_PATTERN = re.compile(
    r"(?:campagne\s*)?(\d{4})(?:\s*[/-]\s*(\d{4}))?", flags=re.IGNORECASE
)
FULL_DATE_PATTERN = re.compile(
    r"\d{1,2}[/.-]\d{1,2}[/.-]\d{4}(?:\s+\d{2}:\d{2}(?::\d{2})?)?"
)

# Dates outside of this range are considered as typos (e.g. `0226-12-31`)
MIN_PLAUSIBLE_YEAR = 1990
MAX_PLAUSIBLE_YEAR = 2100

DATE_COLUMNS = {"start_date": False, "end_date": True, "issue_date": False}
SOURCE_ROW_COLUMN = "source_row"

SHEETS_PREFIX = "GL_"
SHEETS_OF_INTEREST = ["GL_MEMN", "GL_NAMO", "GL_SA", "GL_MED"]

# The `GL_NAMO` tab names the issue date column differently from the other tabs.
COLUMN_ALIASES = {"DATE DE DELIVRANCE/MAJ": "DELIVRANCE"}
COLUMNS_MAPPING = {
    "NOM": "vessel_name",
    "QM": "maritime_district",
    "IMMAT": "registration_number",
    "TYPE": "licence_type",
    "ZONE": "zone",
    "INFO COMPLEMENTAIRE": "additional_information",
    "DEBUT": "start_date",
    "FIN": "end_date",
    "DELIVRANCE": "issue_date",
    "AUTORITE": "authority",
}


PROXY_ENV_VARIABLES = [
    "http_proxy",
    "https_proxy",
    "all_proxy",
    "HTTP_PROXY",
    "HTTPS_PROXY",
    "ALL_PROXY",
]


def _make_session_without_proxy() -> requests.Session:
    """Légipêche is an intranet website, it must be reached without proxy: unsets all
    proxy environment variables and returns a session that ignores the environment."""
    for proxy_env in PROXY_ENV_VARIABLES:
        os.environ.pop(proxy_env, None)

    session = requests.Session()
    session.trust_env = False
    return session


def _is_empty(value) -> bool:
    return pd.isna(value) or str(value).strip() == ""


def _parse_date(value, *, is_end: bool) -> Tuple[Optional[datetime.date], bool]:
    """Forces the parsing of a date cell.

    Accepted values are dates, `DD/MM/YYYY` strings, bare years (`2026`), campaigns
    (`2026/2027`, `Campagne 2026`). Bare years and campaigns are parsed as 1st
    January of the first year for start (and issue) dates, and as 31st December of
    the last year for end dates.

    Returns:
        Tuple[Optional[datetime.date], bool]: the parsed date (`None` if the cell is
        empty or could not be parsed) and whether the parsing failed.
    """
    if _is_empty(value):
        return None, False

    if isinstance(value, (pd.Timestamp, datetime.datetime)):
        return value.date(), False

    text = str(value).strip()

    match = CAMPAIGN_PATTERN.fullmatch(text)
    if match:
        first_year, last_year = int(match.group(1)), int(
            match.group(2) or match.group(1)
        )
        if is_end:
            return datetime.date(max(first_year, last_year), 12, 31), False
        return datetime.date(min(first_year, last_year), 1, 1), False

    if FULL_DATE_PATTERN.fullmatch(text):
        parsed = pd.to_datetime(text, dayfirst=True, errors="coerce")
        if not pd.isna(parsed):
            return parsed.date(), False

    return None, True


def _format_value_for_report(value) -> str:
    if _is_empty(value):
        return "(vide)"
    if isinstance(value, pd.Timestamp):
        return value.strftime("%d/%m/%Y")
    return str(value)


def parse_date(value, *, is_end: bool) -> Tuple[Optional[datetime.date], bool]:
    """See `_parse_date`. Dates with an implausible year are considered as errors."""
    parsed, failed = _parse_date(value, is_end=is_end)
    if parsed is not None and not (
        MIN_PLAUSIBLE_YEAR <= parsed.year <= MAX_PLAUSIBLE_YEAR
    ):
        return None, True
    return parsed, failed


def parse_registration_number(value) -> Tuple[Optional[str], bool]:
    """Forces the parsing of a registration number : whitespaces are removed and
    numbers with less than 6 digits (leading zeros lost in the spreadsheet) are
    zero-padded.

    Returns:
        Tuple[Optional[str], bool]: the parsed registration number (`None` if it
        could not be parsed) and whether the parsing failed.
    """
    if _is_empty(value):
        return None, True

    text = re.sub(r"\s+", "", str(value))
    if text.isdigit() and text.isascii() and len(text) <= 6:
        return text.zfill(6), False

    return None, True


@task
def extract_fishing_licences_file_url(
    page_url: str = FISHING_LICENCES_PAGE_URL,
) -> str:
    """Finds the url of the fishing licences spreadsheet in the downloads list of the
    page. The list must contain exactly one element."""
    logger = get_run_logger()

    with _make_session_without_proxy() as session:
        response = session.get(page_url, timeout=60)
    response.raise_for_status()

    links = Selector(text=response.text).xpath(DOWNLOAD_LINKS_XPATH)
    if len(links) != 1:
        raise ValueError(
            f"Expected exactly 1 element in the downloads list of {page_url}, "
            f"found {len(links)}."
        )

    href = links[0].xpath("@href").get()
    if not href:
        raise ValueError(f"The download link of {page_url} has no href.")

    file_url = urljoin(response.url, href)
    logger.info(f"Found fishing licences file: {file_url}")
    return file_url


@task
def download_fishing_licences_file(file_url: str) -> bytes:
    """Downloads the file and checks that it is an ods spreadsheet."""
    with _make_session_without_proxy() as session:
        response = session.get(file_url, timeout=300)
    response.raise_for_status()
    content = response.content

    try:
        with zipfile.ZipFile(io.BytesIO(content)) as z:
            mimetype = z.read("mimetype").decode().strip()
    except (zipfile.BadZipFile, KeyError):
        mimetype = None

    if mimetype != ODS_MIMETYPE:
        raise ValueError(f"The file downloaded from {file_url} is not an ods file.")

    return content


@task
def read_fishing_licences_sheets(content: bytes) -> pd.DataFrame:
    """Reads the tabs of interest of the spreadsheet and concatenates them, adding a
    `facade` column."""
    sheets = pd.read_excel(
        io.BytesIO(content),
        sheet_name=SHEETS_OF_INTEREST,
        engine="odf",
        dtype=object,
    )

    expected_columns = set(COLUMNS_MAPPING)
    dfs: List[pd.DataFrame] = []
    for sheet_name, df in sheets.items():
        df = df.rename(
            columns=lambda c: COLUMN_ALIASES.get(str(c).strip(), str(c).strip())
        )
        missing = expected_columns - set(df.columns)
        if missing:
            raise ValueError(f"Tab {sheet_name} is missing columns: {sorted(missing)}")

        df = df[list(COLUMNS_MAPPING)].rename(columns=COLUMNS_MAPPING)
        df.insert(0, "facade", sheet_name.removeprefix(SHEETS_PREFIX))
        # Line number in the spreadsheet (line 1 is the header)
        df[SOURCE_ROW_COLUMN] = df.index + 2
        dfs.append(df)

    return pd.concat(dfs, ignore_index=True)


ERRORS_COLUMNS = {
    "facade": "Onglet",
    SOURCE_ROW_COLUMN: "Ligne",
    "vessel_name": "Navire",
    "column": "Colonne",
    "value": "Valeur",
}
ERRORS_COLUMNS_LABELS = {
    "registration_number": "IMMAT",
    "start_date": "DEBUT",
    "end_date": "FIN",
    "issue_date": "DELIVRANCE",
}


@task
def transform_fishing_licences(
    raw_fishing_licences: pd.DataFrame,
) -> Tuple[pd.DataFrame, pd.DataFrame]:
    """Cleans text columns and forces the parsing of dates and registration numbers.

    Returns:
        Tuple[pd.DataFrame, pd.DataFrame]: the fishing licences to load (values that
        could not be parsed are `None`), and the values that could not be parsed, with
        their location in the source file.
    """
    # Drop blank lines (e.g. trailing empty lines of a tab), they are not errors
    is_blank = raw_fishing_licences[list(COLUMNS_MAPPING.values())].map(_is_empty)
    raw = raw_fishing_licences[~is_blank.all(axis=1)].reset_index(drop=True)
    licences = raw.drop(columns=SOURCE_ROW_COLUMN).copy()

    for col in COLUMNS_MAPPING.values():
        licences[col] = raw[col].map(lambda v: None if _is_empty(v) else str(v).strip())

    parsed_columns = {
        col: [parse_date(v, is_end=is_end) for v in raw[col]]
        for col, is_end in DATE_COLUMNS.items()
    }
    parsed_columns["registration_number"] = [
        parse_registration_number(v) for v in raw["registration_number"]
    ]

    errors = []
    for col, results in parsed_columns.items():
        licences[col] = pd.Series([r[0] for r in results], dtype=object)
        failed = pd.Series([r[1] for r in results], dtype=bool)
        col_errors = raw.loc[
            failed, ["facade", SOURCE_ROW_COLUMN, "vessel_name"]
        ].copy()
        col_errors["column"] = ERRORS_COLUMNS_LABELS[col]
        col_errors["value"] = raw.loc[failed, col].map(_format_value_for_report)
        errors.append(col_errors)

    parsing_errors = (
        pd.concat(errors, ignore_index=True)
        .sort_values(["facade", SOURCE_ROW_COLUMN], kind="stable")
        .reset_index(drop=True)
    )

    return licences, parsing_errors


@task
def get_style() -> str:
    with open(EMAIL_STYLESHEETS_LOCATION / "splendid.css") as f:
        return f.read()


@task
def render_email_html(parsing_errors: pd.DataFrame, utcnow: datetime.datetime) -> str:
    with open(EMAIL_TEMPLATES_LOCATION / "fishing_licences/body.jinja") as f:
        body_template = jinja2.Template(f.read())
    with open(EMAIL_TEMPLATES_LOCATION / "fishing_licences/main.jinja") as f:
        main_template = jinja2.Template(f.read())

    body = body_template.render(
        errors=parsing_errors.rename(columns=ERRORS_COLUMNS).to_html(
            index=False, justify="center", na_rep="-"
        ),
        n_errors=len(parsing_errors),
        page_url=FISHING_LICENCES_PAGE_URL,
        verification_date=utcnow.date().strftime("%d/%m/%Y"),
    )
    return main_template.render(style=get_style.fn(), body=body)


@task
def create_parsing_errors_message(
    html: str, parsing_errors: pd.DataFrame
) -> EmailMessage:
    if not CNSP_FRANCE_EMAIL_ADDRESS:
        raise ValueError("CNSP_FRANCE_EMAIL_ADDRESS environment variable is not set.")

    csv = parsing_errors.rename(columns=ERRORS_COLUMNS).to_csv(index=False)
    return create_html_email(
        to=CNSP_FRANCE_EMAIL_ADDRESS,
        subject="[Monitorfish] Licences de pêche : erreurs dans le fichier",
        html=html,
        attachments=[("erreurs_licences_de_peche.csv", csv.encode("utf-8-sig"))],
    )


@task
def send_message(msg: EmailMessage, is_integration: bool):
    logger = get_run_logger()

    if is_integration:
        logger.info("(Mock) Sending email.")
    else:
        logger.info("Sending email.")
        send_email(msg)


@task
def load_fishing_licences(fishing_licences: pd.DataFrame):
    logger = get_run_logger()

    # The table is entirely replaced : never wipe it with an empty file
    if len(fishing_licences) == 0:
        raise ValueError(
            "No fishing licences found in the file, "
            "refusing to replace the table with an empty one."
        )

    load(
        fishing_licences,
        table_name="fishing_licences",
        schema="public",
        db_name="monitorfish_remote",
        logger=logger,
        how="replace",
    )


@flow(
    name="Monitorfish - Fishing licences",
    on_failure=[report_flow_failure_to_sentry],
    on_crashed=[report_flow_failure_to_sentry],
)
def fishing_licences_flow(is_integration: bool = IS_INTEGRATION):
    logger = get_run_logger()

    file_url = extract_fishing_licences_file_url()
    content = download_fishing_licences_file(file_url)
    raw_fishing_licences = read_fishing_licences_sheets(content)
    fishing_licences, parsing_errors = transform_fishing_licences(raw_fishing_licences)
    load_fishing_licences(fishing_licences)

    if len(parsing_errors) == 0:
        logger.info("All values were parsed successfully.")
        return None

    html = render_email_html(parsing_errors, get_utcnow())
    msg = create_parsing_errors_message(html, parsing_errors)
    send_message(msg, is_integration=is_integration)
    return msg
