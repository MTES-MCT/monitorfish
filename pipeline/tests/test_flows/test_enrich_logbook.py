from datetime import datetime, timezone
from logging import Logger

import numpy as np
import pandas as pd
import pytest
import pytz
from sqlalchemy import text

from config import default_risk_factors
from src.db_config import create_engine
from src.flows.enrich_logbook import (
    compute_pno_risk_factors,
    compute_pno_segments,
    compute_pno_types,
    enrich_logbook_flow,
    extract_control_anteriority,
    extract_infringement_risk_levels,
    extract_pno_catches,
    extract_pno_trips_period,
    extract_pno_types,
    extract_vessels_with_active_reportings,
    flag_pnos_to_verify_and_send,
    load_enriched_pnos,
    merge_pnos_data,
    reset_pnos,
)
from src.helpers.dates import Period
from src.read_query import read_query


@pytest.fixture
def control_anteriority() -> pd.DataFrame:
    return pd.DataFrame(
        {
            "cfr": ["ABC000055481", "ABC000306959", "OLD_VESSEL_1"],
            "control_rate_risk_factor": [1.75, 1.75, 1.75],
            "infraction_rate_risk_factor": [1.0, 1.0, 1.0],
        }
    )


@pytest.fixture
def sample_control_anteriority() -> pd.DataFrame:
    return pd.DataFrame(
        {
            "cfr": ["CFR000000001", "CFR000000006", "CFR000000004"],
            "control_rate_risk_factor": [1.75, 4, 2.5],
            "infraction_rate_risk_factor": [1.0, 3.0, 1.0],
        }
    )


@pytest.fixture
def expected_infringement_risk_levels() -> pd.DataFrame:
    current_year = datetime.now(timezone.utc).replace(tzinfo=None).year

    return pd.DataFrame(
        {
            "year": [current_year - 1, current_year - 1, current_year, current_year],
            "facade": ["SA", "SA", "SA", "SA"],
            "segment": ["SWW01/02/03", "SWW04", "SWW01/02/03", "SWW04"],
            "infringement_risk_level": [2.0, 2.0, 1.0, 4.0],
        }
    )


@pytest.fixture
def expected_pno_types() -> pd.DataFrame:
    return pd.DataFrame(
        {
            "pno_type_id": [1, 1, 1, 2, 2, 3, 4],
            "pno_type_name": [
                "Préavis type 1",
                "Préavis type 1",
                "Préavis type 1",
                "Préavis type 2",
                "Préavis type 2",
                "Préavis par pavillon",
                "Préavis par engin",
            ],
            "minimum_notification_period": [4.0, 4.0, 4.0, 4.0, 4.0, 4.0, 4.0],
            "has_designated_ports": [True, True, True, True, True, True, True],
            "is_duration_class": [False] * 7,
            "pno_type_rule_id": [1, 2, 3, 4, 5, 6, 7],
            "species": [
                ["HKE", "BSS", "COD", "ANF", "SOL"],
                ["HKE"],
                ["HER", "MAC", "HOM", "WHB"],
                ["HKE", "BSS", "COD", "ANF", "SOL"],
                ["HER", "MAC", "HOM", "WHB"],
                [],
                [],
            ],
            "fao_areas": [
                [
                    "27.3.a",
                    "27.4",
                    "27.6",
                    "27.7",
                    "27.8.a",
                    "27.8.b",
                    "27.8.c",
                    "27.8.d",
                    "27.9.a",
                ],
                ["37"],
                ["27", "34.1.2", "34.2"],
                [
                    "27.3.a",
                    "27.4",
                    "27.6",
                    "27.7",
                    "27.8.a",
                    "27.8.b",
                    "27.8.c",
                    "27.8.d",
                    "27.9.a",
                ],
                ["27", "34.1.2", "34.2"],
                [],
                [],
            ],
            "gears": [[], [], [], [], [], [], ["SB"]],
            "flag_states": [[], [], [], [], [], ["GBR", "VEN"], []],
            "minimum_quantity_kg": [0.0, 0.0, 10000.0, 2000.0, 10000.0, 0.0, 0.0],
            "facades": [[]] * 7,
            "vessel_department_codes": [[]] * 7,
            "min_vessel_length": [None] * 7,
            "max_vessel_length": [None] * 7,
            "min_trip_duration_hours": [None] * 7,
            "max_trip_duration_hours": [None] * 7,
            "has_catches_on_board": [None] * 7,
            "has_declared_catches": [None] * 7,
        }
    )


@pytest.fixture
def sample_pno_catches() -> pd.DataFrame:
    return pd.DataFrame(
        {
            "logbook_reports_pno_id": [1, 2, 3, 4, 4, 4, 5, 5, 5, 6, 7, 8],
            "cfr": [
                "CFR000000001",
                "CFR000000002",
                "CFR000000003",
                "CFR000000004",
                "CFR000000004",
                "CFR000000004",
                "___TARGET___",
                "___TARGET___",
                "___TARGET___",
                "CFR000000006",
                "CFR000000001",  # The same vessel has two PNOs
                "CFR000000008",
            ],
            "predicted_arrival_datetime_utc": [
                datetime(2021, 5, 2),
                datetime(2022, 5, 2),
                datetime(2023, 5, 2),
                datetime(2023, 5, 3),
                datetime(2023, 5, 3),
                datetime(2023, 5, 3),
                datetime(2023, 5, 6),
                datetime(2023, 5, 6),
                datetime(2023, 5, 6),
                datetime(2023, 5, 9),
                datetime(2023, 5, 10),
                datetime(2023, 5, 11),
            ],
            "year": [
                2021,
                2022,
                2023,
                2023,
                2023,
                2023,
                2023,
                2023,
                2023,
                2023,
                2023,
                2023,
            ],
            "species": [
                "HKE",
                "HKE",
                "HKE",
                "BSS",
                "COD",
                "COD",
                "MAC",
                "HOM",
                "HER",
                "HKE",
                None,
                None,
            ],
            "trip_gears": [
                [
                    {"gear": "OTT", "mesh": 140, "dimensions": "250.0"},
                    {"gear": "OTT", "mesh": 120, "dimensions": "250.0"},
                ],
                [{"gear": "TBB", "mesh": 140, "dimensions": "250.0"}],
                [],
                [{"gear": "OTB", "mesh": 100, "dimensions": "250.0"}],
                [{"gear": "OTB", "mesh": 100, "dimensions": "250.0"}],
                [{"gear": "OTB", "mesh": 100, "dimensions": "250.0"}],
                [{"gear": "PTM", "mesh": 70, "dimensions": "250.0"}],
                [{"gear": "PTM", "mesh": 70, "dimensions": "250.0"}],
                [{"gear": "PTM", "mesh": 70, "dimensions": "250.0"}],
                [{"gear": "OTM", "mesh": 80, "dimensions": "200.0"}],
                [{"gear": "OTM", "mesh": 80, "dimensions": "200.0"}],
                [{"gear": "SB", "mesh": 20, "dimensions": "4.5"}],
            ],
            "fao_area": [
                "27.9.a",
                "27.9.a",
                "37.1.3",
                "27.7.d",
                "27.8.c",
                "27.10.c",
                "27.7.d",
                "27.8.a",
                "34.1.2",
                "27.2.a",
                None,
                None,
            ],
            "weight": [
                1500.0,
                2500.0,
                2500.0,
                800.0,
                800.0,
                800.0,
                5000.0,
                5000.0,
                5000.0,
                3500.0,
                None,
                None,
            ],
            "flag_state": [
                "FRA",
                "FRA",
                "GBR",
                "FRA",
                "FRA",
                "FRA",
                "FRA",
                "FRA",
                "FRA",
                "FRA",
                "FRA",
                "FRA",
            ],
            "locode": [
                "FRABH",
                "FRABH",
                "FRUUU",
                "FRLEH",
                "FRLEH",
                "FRLEH",
                "FRAMO",
                "FRAMO",
                "FRAMO",
                "FRAAA",
                "FRDPE",
                "FRLEH",
            ],
            "facade": [
                "SA",
                "SA",
                "MEMN",
                "SA",
                "SA",
                "SA",
                "NAMO",
                "NAMO",
                "NAMO",
                "MED",
                "Guadeloupe",
                "Guadeloupe",
            ],
            "country_code_iso2": ["GB"] + ["FR"] * 11,
            "vessel_type": ["Navire polyvalent"] * 12,
            "scip_species_type": [None] * 12,
            "trip_duration_hours": [
                12.0,
                36.0,
                100.0,
                None,
                None,
                None,
                48.0,
                48.0,
                48.0,
                6.5,
                20.0,
                2.0,
            ],
            "vessel_length": [
                14.0,
                25.0,
                30.0,
                11.5,
                11.5,
                11.5,
                None,
                None,
                None,
                18.0,
                14.0,
                8.0,
            ],
            "vessel_department_code": [
                "29",
                "56",
                None,
                "13",
                "13",
                "13",
                "35",
                "35",
                "35",
                "34",
                "29",
                "971",
            ],
        }
    )


@pytest.fixture
def sample_infringement_risk_levels() -> pd.DataFrame:
    return pd.DataFrame(
        {
            "year": [2023, 2023, 2023, 2023, 2023, 2022, 2022],
            "facade": ["MED", "MED", "MEMN", "SA", "Guadeloupe", "SA", "MED"],
            "segment": [
                "SHKE27",
                "SOTM",
                "SOTM",
                "SxTB8910",
                "SOTM",
                "SxTB8910",
                "SHKE27",
            ],
            "infringement_risk_level": [2.0, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6],
        }
    )


@pytest.fixture
def expected_pno_catches() -> pd.DataFrame:
    return pd.DataFrame(
        {
            "logbook_reports_pno_id": [13, 14],
            "cfr": ["SOCR4T3", "SOCR4T3"],
            "predicted_arrival_datetime_utc": [
                datetime(2020, 5, 6, 20, 41, 3, 340000),
                datetime(2020, 5, 6, 20, 41, 9, 200000),
            ],
            "trip_duration_hours": [49.0, 49.0],
            "year": [2020, 2020],
            "species": ["GHL", None],
            "trip_gears": [
                [{"gear": "TBB", "mesh": 140, "dimensions": "250.0"}],
                [{"gear": "TBB", "mesh": 140, "dimensions": "250.0"}],
            ],
            "fao_area": ["27.7.a", None],
            "weight": [1500.0, None],
            "flag_state": ["CYP", "CYP"],
            "locode": ["GBPHD", "NOFAC"],
            "facade": ["MEMN", "Hors façade"],
            "country_code_iso2": ["FR", "NO"],
            "vessel_type": [None, None],
            "vessel_length": [None, None],
            "vessel_department_code": [None, None],
            "scip_species_type": ["DEMERSAL", None],
        }
    )


@pytest.fixture
def segments() -> pd.DataFrame:
    return pd.DataFrame(
        {
            "year": [2023, 2023, 2023, 2023, 2015],
            "segment": ["SOTM", "SHKE27", "NWW01", "SxTB8910", "SxTB8910-2015"],
            "segment_name": [
                "Chaluts pélagiques",
                "Merlu en zone 27",
                "Senne de plage",
                "Merlu Morue xTB zones 8 9 10",
                "Merlu Morue xTB zones 8 9 10 (2015)",
            ],
            "gears": [
                ["OTM", "PTM"],
                [],
                ["SB"],
                ["OTB", "PTB"],
                ["OTB", "PTB"],
            ],
            "fao_areas": [
                [],
                ["27"],
                [],
                ["27.8", "27.9", "27.10"],
                ["27.8", "27.9", "27.10"],
            ],
            "min_mesh": [50, None, 10, 50, 50],
            "max_mesh": [150, None, 150, 150, 150],
            "priority": [0.0, 1.0, 0.0, 0.0, 0.0],
            "target_species": [
                [],
                ["HKE"],
                [],
                ["HKE", "COD"],
                ["HKE", "COD"],
            ],
            "min_share_of_target_species": [0.0, 0.0, 0.0, 0.0, 0.0],
            "main_scip_species_type": [None, None, None, None, None],
            "vessel_types": [[], [], [], [], []],
            "impact_risk_factor": [2.5, 2.8, 1.9, 3.5, 3.2],
        }
    )


@pytest.fixture
def expected_computed_pno_types() -> pd.DataFrame:
    return pd.DataFrame(
        {
            "logbook_reports_pno_id": [1, 2, 3, 4, 5, 6, 7, 8],
            "cfr": [
                "CFR000000001",
                "CFR000000002",
                "CFR000000003",
                "CFR000000004",
                "___TARGET___",
                "CFR000000006",
                "CFR000000001",  # The same vessel has two PNOs
                "CFR000000008",
            ],
            "locode": [
                "FRABH",
                "FRABH",
                "FRUUU",
                "FRLEH",
                "FRAMO",
                "FRAAA",
                "FRDPE",
                "FRLEH",
            ],
            "country_code_iso2": ["GB", "FR", "FR", "FR", "FR", "FR", "FR", "FR"],
            "flag_state": ["FRA", "FRA", "GBR", "FRA", "FRA", "FRA", "FRA", "FRA"],
            "predicted_arrival_datetime_utc": [
                datetime(2021, 5, 2),
                datetime(2022, 5, 2),
                datetime(2023, 5, 2),
                datetime(2023, 5, 3),
                datetime(2023, 5, 6),
                datetime(2023, 5, 9),
                datetime(2023, 5, 10),
                datetime(2023, 5, 11),
            ],
            "trip_duration_hours": [12.0, 36.0, 100.0, np.nan, 48.0, 6.5, 20.0, 2.0],
            "trip_gears": [
                [
                    {"gear": "OTT", "mesh": 140, "dimensions": "250.0"},
                    {"gear": "OTT", "mesh": 120, "dimensions": "250.0"},
                ],
                [{"gear": "TBB", "mesh": 140, "dimensions": "250.0"}],
                [],
                [{"gear": "OTB", "mesh": 100, "dimensions": "250.0"}],
                [{"gear": "PTM", "mesh": 70, "dimensions": "250.0"}],
                [{"gear": "OTM", "mesh": 80, "dimensions": "200.0"}],
                [{"gear": "OTM", "mesh": 80, "dimensions": "200.0"}],
                [{"gear": "SB", "mesh": 20, "dimensions": "4.5"}],
            ],
            "pno_types": [
                [
                    {
                        "pnoTypeName": "Préavis type 1",
                        "minimumNotificationPeriod": 4.0,
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                    }
                ],
                [
                    {
                        "pnoTypeName": "Préavis type 1",
                        "minimumNotificationPeriod": 4.0,
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                    },
                    {
                        "pnoTypeName": "Préavis type 2",
                        "minimumNotificationPeriod": 4.0,
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                    },
                ],
                [
                    {
                        "pnoTypeName": "Préavis par pavillon",
                        "minimumNotificationPeriod": 4.0,
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                    },
                    {
                        "pnoTypeName": "Préavis type 1",
                        "minimumNotificationPeriod": 4.0,
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                    },
                ],
                [
                    {
                        "pnoTypeName": "Préavis type 1",
                        "minimumNotificationPeriod": 4.0,
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                    }
                ],
                [
                    {
                        "pnoTypeName": "Préavis type 1",
                        "minimumNotificationPeriod": 4.0,
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                    },
                    {
                        "pnoTypeName": "Préavis type 2",
                        "minimumNotificationPeriod": 4.0,
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                    },
                ],
                np.nan,
                np.nan,
                [
                    {
                        "pnoTypeName": "Préavis par engin",
                        "minimumNotificationPeriod": 4.0,
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                    }
                ],
            ],
        }
    )


@pytest.fixture
def expected_computed_pno_segments() -> pd.DataFrame:
    return pd.DataFrame(
        {
            "logbook_reports_pno_id": [1, 2, 3, 4, 5, 6, 7, 8],
            "trip_segments": [
                pd._libs.missing.NAType(),
                pd._libs.missing.NAType(),
                pd._libs.missing.NAType(),
                [
                    {
                        "segment": "SxTB8910",
                        "segmentName": "Merlu Morue xTB zones 8 9 10",
                    }
                ],
                [{"segment": "SOTM", "segmentName": "Chaluts pélagiques"}],
                [
                    {"segment": "SHKE27", "segmentName": "Merlu en zone 27"},
                ],
                [{"segment": "SOTM", "segmentName": "Chaluts pélagiques"}],
                [{"segment": "NWW01", "segmentName": "Senne de plage"}],
            ],
            "impact_risk_factor": [
                default_risk_factors["impact_risk_factor"],
                default_risk_factors["impact_risk_factor"],
                default_risk_factors["impact_risk_factor"],
                3.5,
                2.5,
                2.8,
                2.5,
                1.9,
            ],
            "infringement_risk_level": [
                default_risk_factors["infringement_risk_level"],
                default_risk_factors["infringement_risk_level"],
                default_risk_factors["infringement_risk_level"],
                2.3,
                default_risk_factors["infringement_risk_level"],
                2.0,
                2.4,
                default_risk_factors["infringement_risk_level"],
            ],
        }
    )


@pytest.fixture
def pnos_to_load() -> pd.DataFrame:
    return pd.DataFrame(
        {
            "logbook_reports_pno_id": [13, 14],
            "trip_gears": [
                [
                    {"gear": "OTT", "mesh": 120, "dimensions": "250.0"},
                    {"gear": "OTT", "mesh": 140, "dimensions": "250.0"},
                ],
                [],
            ],
            "pno_types": [
                [
                    {
                        "pnoTypeName": "Préavis type 1",
                        "minimumNotificationPeriod": 4.0,
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                    },
                    {
                        "pnoTypeName": "Préavis type 2",
                        "minimumNotificationPeriod": 4.0,
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                    },
                ],
                None,
            ],
            "trip_duration_hours": [25.5, np.nan],
            "trip_segments": [
                None,
                [
                    {"segment": "SHKE27", "segmentName": "Merlu en zone 27"},
                    {"segment": "SOTM", "segmentName": "Chaluts pélagiques"},
                ],
            ],
            "is_in_verification_scope": [False, True],
            "is_verified": [False, False],
            "is_sent": [False, False],
            "is_being_sent": [True, False],
            "risk_factor": [1.0, 3.8],
        }
    )


@pytest.fixture
def pnos_to_load_bis(pnos_to_load) -> pd.DataFrame:
    return pnos_to_load.assign(
        is_in_verification_scope=~pnos_to_load.is_in_verification_scope,
        is_verified=~pnos_to_load.is_verified,
        is_sent=~pnos_to_load.is_sent,
        is_being_sent=~pnos_to_load.is_being_sent,
    )


@pytest.fixture
def pno_in_test_data() -> pd.Series:
    return pd.Series(
        {
            "id": 8,
            "enriched": False,
            "trip_gears": None,
            "pno_types": None,
            "trip_segments": None,
            "is_in_verification_scope": None,
            "is_verified": None,
            "is_sent": None,
            "is_being_sent": None,
        }
    )


@pytest.fixture
def expected_loaded_pnos() -> pd.DataFrame:
    return pd.DataFrame(
        {
            "id": [8, 13, 14],
            "enriched": [False, True, True],
            "trip_gears": [
                None,
                [
                    {"gear": "OTT", "mesh": 120, "dimensions": "250.0"},
                    {"gear": "OTT", "mesh": 140, "dimensions": "250.0"},
                ],
                [],
            ],
            "pno_types": [
                None,
                [
                    {
                        "pnoTypeName": "Préavis type 1",
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                        "minimumNotificationPeriod": 4.0,
                    },
                    {
                        "pnoTypeName": "Préavis type 2",
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                        "minimumNotificationPeriod": 4.0,
                    },
                ],
                [],
            ],
            "trip_duration_hours": [np.nan, 25.5, np.nan],
            "trip_segments": [
                None,
                [],
                [
                    {"segment": "SHKE27", "segmentName": "Merlu en zone 27"},
                    {"segment": "SOTM", "segmentName": "Chaluts pélagiques"},
                ],
            ],
            "is_in_verification_scope": [None, False, True],
            "is_verified": [None, False, False],
            "is_sent": [None, False, False],
            "is_being_sent": [None, True, False],
        }
    )


@pytest.fixture
def expected_loaded_pnos_bis() -> pd.DataFrame:
    return pd.DataFrame(
        {
            "id": [8, 13, 14],
            "enriched": [False, True, True],
            "trip_gears": [
                None,
                [
                    {"gear": "OTT", "mesh": 120, "dimensions": "250.0"},
                    {"gear": "OTT", "mesh": 140, "dimensions": "250.0"},
                ],
                [],
            ],
            "pno_types": [
                None,
                [
                    {
                        "pnoTypeName": "Préavis type 1",
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                        "minimumNotificationPeriod": 4.0,
                    },
                    {
                        "pnoTypeName": "Préavis type 2",
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                        "minimumNotificationPeriod": 4.0,
                    },
                ],
                [],
            ],
            "trip_duration_hours": [np.nan, 25.5, np.nan],
            "trip_segments": [
                None,
                [],
                [
                    {"segment": "SHKE27", "segmentName": "Merlu en zone 27"},
                    {"segment": "SOTM", "segmentName": "Chaluts pélagiques"},
                ],
            ],
            "is_in_verification_scope": [None, False, True],
            "is_verified": [None, False, False],
            "is_sent": [None, False, False],
            "is_being_sent": [None, True, False],
        }
    )


@pytest.fixture
def merged_pnos() -> pd.DataFrame:
    return pd.DataFrame(
        {
            "logbook_reports_pno_id": [1, 2, 3, 4, 5, 6, 7, 8],
            "cfr": [
                "CFR000000001",
                "CFR000000002",
                "CFR000000003",
                "CFR000000004",
                "___TARGET___",
                "CFR000000006",
                "CFR000000001",  # The same vessel has two PNOs
                "CFR000000008",
            ],
            "locode": [
                "FRABH",
                "FRABH",
                "FRUUU",
                "FRLEH",
                "FRAMO",
                "FRAAA",
                "FRDPE",
                "FRLEH",
            ],
            "country_code_iso2": ["GB", "FR", "FR", "FR", "FR", "FR", "FR", "FR"],
            "flag_state": ["FRA", "FRA", "GBR", "FRA", "FRA", "FRA", "FRA", "FRA"],
            "predicted_arrival_datetime_utc": [
                datetime(2021, 5, 2),
                datetime(2022, 5, 2),
                datetime(2023, 5, 2),
                datetime(2023, 5, 3),
                datetime(2023, 5, 6),
                datetime(2023, 5, 9),
                datetime(2023, 5, 10),
                datetime(2023, 5, 11),
            ],
            "trip_duration_hours": [12.0, 36.0, 100.0, np.nan, 48.0, 6.5, 20.0, 2.0],
            "trip_gears": [
                [
                    {"gear": "OTT", "mesh": 140, "dimensions": "250.0"},
                    {"gear": "OTT", "mesh": 120, "dimensions": "250.0"},
                ],
                [{"gear": "TBB", "mesh": 140, "dimensions": "250.0"}],
                [],
                [{"gear": "OTB", "mesh": 100, "dimensions": "250.0"}],
                [{"gear": "PTM", "mesh": 70, "dimensions": "250.0"}],
                [{"gear": "OTM", "mesh": 80, "dimensions": "200.0"}],
                [{"gear": "OTM", "mesh": 80, "dimensions": "200.0"}],
                [{"gear": "SB", "mesh": 20, "dimensions": "4.5"}],
            ],
            "pno_types": [
                [
                    {
                        "pnoTypeName": "Préavis type 1",
                        "minimumNotificationPeriod": 4.0,
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                    }
                ],
                [
                    {
                        "pnoTypeName": "Préavis type 1",
                        "minimumNotificationPeriod": 4.0,
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                    },
                    {
                        "pnoTypeName": "Préavis type 2",
                        "minimumNotificationPeriod": 4.0,
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                    },
                ],
                [
                    {
                        "pnoTypeName": "Préavis par pavillon",
                        "minimumNotificationPeriod": 4.0,
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                    },
                    {
                        "pnoTypeName": "Préavis type 1",
                        "minimumNotificationPeriod": 4.0,
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                    },
                ],
                [
                    {
                        "pnoTypeName": "Préavis type 1",
                        "minimumNotificationPeriod": 4.0,
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                    }
                ],
                [
                    {
                        "pnoTypeName": "Préavis type 1",
                        "minimumNotificationPeriod": 4.0,
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                    },
                    {
                        "pnoTypeName": "Préavis type 2",
                        "minimumNotificationPeriod": 4.0,
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                    },
                ],
                np.nan,
                np.nan,
                [
                    {
                        "pnoTypeName": "Préavis par engin",
                        "minimumNotificationPeriod": 4.0,
                        "hasDesignatedPorts": True,
                        "isDurationClass": False,
                    }
                ],
            ],
            "trip_segments": [
                pd._libs.missing.NAType(),
                pd._libs.missing.NAType(),
                pd._libs.missing.NAType(),
                [
                    {
                        "segment": "SxTB8910",
                        "segmentName": "Merlu Morue xTB zones 8 9 10",
                    }
                ],
                [{"segment": "SOTM", "segmentName": "Chaluts pélagiques"}],
                [
                    {"segment": "SHKE27", "segmentName": "Merlu en zone 27"},
                ],
                [{"segment": "SOTM", "segmentName": "Chaluts pélagiques"}],
                [{"segment": "NWW01", "segmentName": "Senne de plage"}],
            ],
            "impact_risk_factor": [
                default_risk_factors["impact_risk_factor"],
                default_risk_factors["impact_risk_factor"],
                default_risk_factors["impact_risk_factor"],
                3.5,
                2.5,
                2.8,
                2.5,
                1.9,
            ],
            "infringement_risk_level": [
                default_risk_factors["infringement_risk_level"],
                default_risk_factors["infringement_risk_level"],
                default_risk_factors["infringement_risk_level"],
                2.3,
                default_risk_factors["infringement_risk_level"],
                2.0,
                2.4,
                default_risk_factors["infringement_risk_level"],
            ],
        }
    )


@pytest.fixture
def pnos_with_risk_factors(merged_pnos) -> pd.DataFrame:
    return merged_pnos.drop(
        columns=["impact_risk_factor", "infringement_risk_level"]
    ).assign(
        risk_factor=[
            1.46782244,
            2.46228882,
            2.46228882,
            2.30166857,
            2.95751527,
            3.21502451,
            1.81191872,
            2.79955958,
        ]
    )


@pytest.fixture
def flagged_pnos(pnos_with_risk_factors) -> pd.DataFrame:
    return pnos_with_risk_factors.assign(
        is_in_verification_scope=[True, True, True, True, True, True, False, True],
        is_verified=[False, False, False, False, False, False, False, False],
        is_sent=[False, False, False, False, False, False, False, False],
        is_being_sent=[False, False, False, False, False, False, True, False],
    )


@pytest.fixture
def flagged_pnos_with_active_reportings(flagged_pnos) -> pd.DataFrame:
    return flagged_pnos.assign(
        is_in_verification_scope=[True, True, True, True, True, True, True, True],
        is_being_sent=[False, False, False, False, False, False, False, False],
    )


def test_extract_infringement_risk_levels(
    reset_test_data, expected_infringement_risk_levels
):
    res = extract_infringement_risk_levels()
    pd.testing.assert_frame_equal(res, expected_infringement_risk_levels)


def test_extract_pno_types(reset_test_data, expected_pno_types):
    pno_types = extract_pno_types()
    pd.testing.assert_frame_equal(pno_types, expected_pno_types)


def test_extract_pno_trips_period(reset_test_data):
    pno_period = Period(
        start=datetime(2020, 5, 6, 18, 30, 0), end=datetime(2020, 5, 6, 18, 50, 0)
    )
    expected_trips_period = Period(
        start=pytz.UTC.localize(datetime(2020, 5, 4, 19, 41, 3, 340000)),
        end=pytz.UTC.localize(datetime(2020, 5, 6, 20, 41, 9, 200000)),
    )
    trips_period = extract_pno_trips_period(period=pno_period)
    assert trips_period == expected_trips_period


def test_extract_pno_trips_period_when_no_pno_is_in_queried_period(reset_test_data):
    pno_period = Period(
        start=datetime(1950, 1, 1, 0, 0, 0), end=datetime(1950, 1, 1, 0, 0, 0)
    )

    trips_period = extract_pno_trips_period(period=pno_period)
    assert trips_period is None


def test_extract_pno_catches(reset_test_data, expected_pno_catches):
    pno_catches = extract_pno_catches(
        pno_emission_period=Period(
            start=datetime(2020, 5, 6, 18, 30, 0), end=datetime(2020, 5, 6, 18, 50, 0)
        ),
        trips_period=Period(
            start=pytz.UTC.localize(datetime(2020, 5, 4, 19, 41, 3, 340000)),
            end=pytz.UTC.localize(datetime(2020, 5, 6, 20, 41, 9, 200000)),
        ),
    )

    pd.testing.assert_frame_equal(
        pno_catches.sort_values("logbook_reports_pno_id").reset_index(drop=True),
        expected_pno_catches,
    )


def test_extract_control_anteriority(reset_test_data, control_anteriority):
    res = extract_control_anteriority()
    pd.testing.assert_frame_equal(res, control_anteriority)


def test_extract_vessels_with_active_reportings():
    res = extract_vessels_with_active_reportings()
    assert res == {"SOME_VESSEL"}


def test_compute_pno_types(
    expected_pno_types, sample_pno_catches, expected_computed_pno_types
):
    res = compute_pno_types(sample_pno_catches, expected_pno_types)
    pd.testing.assert_frame_equal(res, expected_computed_pno_types)


def test_compute_pno_types_with_empty_gears_list_only(
    expected_pno_types, sample_pno_catches, expected_computed_pno_types
):
    assert sample_pno_catches.loc[2, "trip_gears"] == []
    res = compute_pno_types(sample_pno_catches.loc[[2]], expected_pno_types)
    pd.testing.assert_frame_equal(
        res, expected_computed_pno_types.loc[[2]].reset_index(drop=True)
    )


@pytest.fixture
def pno_types_with_pno_level_criteria() -> pd.DataFrame:
    types = [
        # name, minimum_notification_period, rule
        (
            "Sans capture",
            0.5,
            {"min_vessel_length": 12, "has_declared_catches": False},
        ),
        (
            "Préavis zéro",
            0.5,
            {"has_declared_catches": True, "has_catches_on_board": False},
        ),
        (
            "NAMO - marée ≥ 96h",
            4.0,
            {
                "facades": ["NAMO"],
                "min_trip_duration_hours": 96,
                "min_vessel_length": 12,
                "has_catches_on_board": True,
            },
        ),
        (
            "NAMO - marée 24-96h",
            3.0,
            {
                "facades": ["NAMO"],
                "min_trip_duration_hours": 24,
                "max_trip_duration_hours": 96,
                "min_vessel_length": 12,
                "has_catches_on_board": True,
            },
        ),
        (
            "NAMO - marée < 24h",
            1.0,
            {
                "facades": ["NAMO"],
                "max_trip_duration_hours": 24,
                "min_vessel_length": 12,
                "has_catches_on_board": True,
            },
        ),
        (
            "NAMO - CSJ",
            0.5,
            {
                "species": ["SCE"],
                "facades": ["NAMO"],
                "vessel_department_codes": ["22", "29", "35"],
                "min_vessel_length": 12,
                "has_catches_on_board": True,
            },
        ),
        (
            "Espadon",
            4.0,
            {"species": ["SWO"], "fao_areas": ["37"], "max_vessel_length": 12},
        ),
        (
            "Anchois",
            4.0,
            {"species": ["ANE"], "fao_areas": ["27.8"], "minimum_quantity_kg": 1000.0},
        ),
    ]
    list_columns = [
        "species",
        "gears",
        "fao_areas",
        "flag_states",
        "facades",
        "vessel_department_codes",
    ]
    nullable_columns = [
        "min_vessel_length",
        "max_vessel_length",
        "min_trip_duration_hours",
        "max_trip_duration_hours",
        "has_catches_on_board",
        "has_declared_catches",
    ]
    return pd.DataFrame(
        [
            {
                "pno_type_id": i,
                "pno_type_name": name,
                "minimum_notification_period": minimum_notification_period,
                "has_designated_ports": False,
                "is_duration_class": "marée" in name,
                "pno_type_rule_id": i,
                "minimum_quantity_kg": rule.get("minimum_quantity_kg", 0.0),
                **{
                    c: rule.get(
                        c, ["FRA"] if c == "flag_states" and "marée" in name else []
                    )
                    for c in list_columns
                },
                **{c: rule.get(c) for c in nullable_columns},
            }
            for i, (name, minimum_notification_period, rule) in enumerate(types, 1)
        ]
    )


@pytest.fixture
def sample_pno_catches_with_pno_level_criteria() -> pd.DataFrame:
    # id, species, fao_area, weight, facade, country, length, duration, department
    catches = [
        (1, "SOL", "27.8.a", 50.0, "NAMO", "FR", 15.0, 10.0, "56"),
        (2, "SOL", "27.8.a", 50.0, "NAMO", "FR", 15.0, 50.0, "56"),
        # Unknown vessel length and trip duration : strictest rules apply
        (3, "SOL", "27.8.a", 50.0, "NAMO", "FR", None, None, None),
        (4, "SCE", "27.7.e", 300.0, "NAMO", "FR", 15.0, 10.0, "29"),
        (5, "SCE", "27.7.e", 300.0, "NAMO", "FR", 15.0, 10.0, "56"),
        (6, None, None, None, "NAMO", "FR", 20.0, 10.0, "29"),
        # All catches have a weight of 0 : "Préavis zéro", whatever the vessel length
        (11, "SOL", "27.8.a", 0.0, "NAMO", "FR", 8.0, 10.0, "56"),
        (12, "SOL", "27.8.a", 0.0, "NAMO", "FR", 20.0, 10.0, "56"),
        (12, "COD", "27.4.b", None, "NAMO", "FR", 20.0, 10.0, "56"),
        (7, "COD", "27.4.b", 800.0, "NAMO", "FR", 20.0, 200.0, "62"),
        (8, "SWO", "37.1.1", 20.0, "MED", "FR", 8.0, 5.0, "34"),
        (9, "ANE", "27.8.a", 800.0, "SA", "FR", 8.0, 5.0, "64"),
        (10, "ANE", "27.8.b", 600.0, "NAMO", "FR", 15.0, 100.0, "29"),
        (10, "ANE", "27.8.b", 600.0, "NAMO", "FR", 15.0, 100.0, "29"),
        # Non-French vessel : duration classes do not apply
        (13, "SOL", "27.8.a", 50.0, "NAMO", "GB", 15.0, 10.0, "56"),
    ]
    df = pd.DataFrame(
        catches,
        columns=[
            "logbook_reports_pno_id",
            "species",
            "fao_area",
            "weight",
            "facade",
            "country_code_iso2",
            "vessel_length",
            "trip_duration_hours",
            "vessel_department_code",
        ],
    )
    return df.assign(
        cfr=df.logbook_reports_pno_id.map(lambda i: f"CFR{i:09}"),
        predicted_arrival_datetime_utc=datetime(2025, 5, 2),
        year=2025,
        trip_gears=[[{"gear": "OTB", "mesh": 80, "dimensions": None}]] * len(df),
        flag_state=df.country_code_iso2.map({"GB": "GBR"}).fillna("FRA"),
        locode="FRXXX",
    )


def test_compute_pno_types_with_pno_level_criteria(
    sample_pno_catches_with_pno_level_criteria, pno_types_with_pno_level_criteria
):
    res = compute_pno_types(
        sample_pno_catches_with_pno_level_criteria, pno_types_with_pno_level_criteria
    )
    pno_type_names = res.set_index("logbook_reports_pno_id").pno_types.map(
        lambda types: sorted(t["pnoTypeName"] for t in types),
        na_action="ignore",
    )

    assert pno_type_names.fillna("").to_dict() == {
        1: ["NAMO - marée < 24h"],
        2: ["NAMO - marée 24-96h"],
        3: ["NAMO - marée ≥ 96h"],
        4: ["NAMO - CSJ", "NAMO - marée < 24h"],
        5: ["NAMO - marée < 24h"],
        6: ["Sans capture"],
        7: ["NAMO - marée ≥ 96h"],
        8: ["Espadon"],
        9: "",
        10: ["Anchois", "NAMO - marée ≥ 96h"],
        11: ["Préavis zéro"],
        12: ["Préavis zéro"],
        13: "",
    }


def test_compute_pno_segments(
    sample_pno_catches,
    segments,
    sample_infringement_risk_levels,
    expected_computed_pno_segments,
):
    res = compute_pno_segments(
        sample_pno_catches, segments, sample_infringement_risk_levels
    )
    pd.testing.assert_frame_equal(res, expected_computed_pno_segments)


def test_compute_pno_segments_with_empty_gears_only(
    sample_pno_catches,
    segments,
    sample_infringement_risk_levels,
    expected_computed_pno_segments,
):
    assert sample_pno_catches.loc[2, "trip_gears"] == []
    res = compute_pno_segments(
        sample_pno_catches.loc[[2]], segments, sample_infringement_risk_levels
    )
    pd.testing.assert_frame_equal(
        res, expected_computed_pno_segments.loc[[2]].reset_index(drop=True)
    )


def test_merge_pnos_data(
    expected_computed_pno_types,
    expected_computed_pno_segments,
    merged_pnos,
):
    res = merge_pnos_data(
        expected_computed_pno_types,
        expected_computed_pno_segments,
    )
    pd.testing.assert_frame_equal(res, merged_pnos)


def test_compute_pno_risk_factors(
    merged_pnos, sample_control_anteriority, pnos_with_risk_factors
):
    res = compute_pno_risk_factors(
        pnos=merged_pnos,
        control_anteriority=sample_control_anteriority,
    )
    pd.testing.assert_frame_equal(res, pnos_with_risk_factors)


def test_flag_pnos_to_verify_and_send(
    pnos_with_risk_factors,
    flagged_pnos,
    flagged_pnos_with_active_reportings,
    pno_units_targeting_vessels,
    pno_units_ports_and_segments_subscriptions,
):
    # Test without vessels with active reportings
    res = flag_pnos_to_verify_and_send(
        pnos=pnos_with_risk_factors,
        pno_units_targeting_vessels=pno_units_targeting_vessels,
        pno_units_ports_and_segments_subscriptions=pno_units_ports_and_segments_subscriptions,
        predicted_arrival_threshold=datetime(2023, 5, 2, 14, 12, 25),
        vessels_with_active_reportings=set(),
    )
    pd.testing.assert_frame_equal(res, flagged_pnos)

    # Test with vessels with active reportings
    res = flag_pnos_to_verify_and_send(
        pnos=pnos_with_risk_factors,
        pno_units_targeting_vessels=pno_units_targeting_vessels,
        pno_units_ports_and_segments_subscriptions=pno_units_ports_and_segments_subscriptions,
        predicted_arrival_threshold=datetime(2023, 5, 2, 14, 12, 25),
        vessels_with_active_reportings=set(["CFR000000001", "CFR000000006"]),
    )
    pd.testing.assert_frame_equal(res, flagged_pnos_with_active_reportings)


def test_load_then_reset_logbook(
    reset_test_data,
    pnos_to_load,
    pnos_to_load_bis,
    expected_loaded_pnos,
    expected_loaded_pnos_bis,
):
    query = (
        "SELECT "
        "id, "
        "enriched, "
        "trip_gears, "
        "value->'pnoTypes' AS pno_types, "
        "(value->>'tripDurationHours')::DOUBLE PRECISION AS trip_duration_hours, "
        "trip_segments, "
        "(value->>'isInVerificationScope')::BOOLEAN AS is_in_verification_scope, "
        "(value->>'isVerified')::BOOLEAN AS is_verified, "
        "(value->>'isSent')::BOOLEAN AS is_sent, "
        "(value->>'isBeingSent')::BOOLEAN AS is_being_sent "
        "FROM logbook_reports "
        "WHERE "
        "   log_type = 'PNO' AND "
        "   operation_datetime_utc < ("
        "       CURRENT_TIMESTAMP AT TIME ZONE 'UTC' "
        "       - INTERVAL '2 months'"
        "   ) "
        "ORDER BY id "
    )
    initial_pnos = read_query(query, db="monitorfish_remote")
    pno_period = Period(
        start=datetime(2020, 5, 6, 18, 30, 0), end=datetime(2020, 5, 6, 18, 50, 0)
    )
    logger = Logger("myLogger")
    load_enriched_pnos(enriched_pnos=pnos_to_load, period=pno_period, logger=logger)
    final_pnos = read_query(query, db="monitorfish_remote")

    assert not initial_pnos.enriched.any()
    assert not final_pnos.loc[final_pnos.id == 8, "enriched"].values[0]
    assert final_pnos.loc[final_pnos.id.isin([13, 14]), "enriched"].all()

    pd.testing.assert_frame_equal(final_pnos, expected_loaded_pnos)

    # Reset logbook and check that the logbook_reports table is back to its original
    # state, except for the distribution attributes, which are not reset.
    reset_pnos(pno_period)

    distribution_attributes = [
        "is_in_verification_scope",
        "is_verified",
        "is_sent",
        "is_being_sent",
    ]

    pnos_after_reset = read_query(query, db="monitorfish_remote")

    pd.testing.assert_frame_equal(
        pnos_after_reset.drop(columns=distribution_attributes),
        initial_pnos.drop(columns=distribution_attributes),
    )

    pd.testing.assert_frame_equal(
        pnos_after_reset[distribution_attributes],
        expected_loaded_pnos[distribution_attributes],
    )

    # Loading enriched PNOs should update all attributes except ditribution
    # attributes which should remain unchanged if not null.
    load_enriched_pnos(enriched_pnos=pnos_to_load_bis, period=pno_period, logger=logger)

    pnos_bis_loaded = read_query(query, db="monitorfish_remote")

    pd.testing.assert_frame_equal(pnos_bis_loaded, expected_loaded_pnos_bis)

    with pytest.raises(AssertionError):
        pd.testing.assert_frame_equal(
            pnos_bis_loaded.loc[
                pnos_bis_loaded.id.isin(pnos_to_load_bis.logbook_reports_pno_id),
                distribution_attributes,
            ].reset_index(),
            pnos_to_load_bis[distribution_attributes],
            check_dtype=False,
        )


def test_flow(reset_test_data):
    query = (
        "SELECT "
        "    id, "
        "    enriched, "
        "    trip_gears, "
        "    value->'pnoTypes' AS pno_types, "
        "    (value->>'riskFactor')::DOUBLE PRECISION AS risk_factor, "
        "    trip_segments "
        "FROM logbook_reports "
        "WHERE "
        "   log_type = 'PNO' AND "
        "   operation_datetime_utc < ("
        "       CURRENT_TIMESTAMP AT TIME ZONE 'UTC' "
        "       - INTERVAL '2 months'"
        "   ) "
        "ORDER BY id "
    )

    initial_pnos = read_query(query, db="monitorfish_remote")

    now = datetime.now(timezone.utc).replace(tzinfo=None)
    pno_start_date = datetime(2020, 5, 5)
    pno_end_date = datetime(2020, 5, 7)

    start_hours_ago = int((now - pno_start_date).total_seconds() / 3600)
    end_hours_ago = int((now - pno_end_date).total_seconds() / 3600)
    minutes_per_chunk = 2 * 24 * 60

    # First run
    state = enrich_logbook_flow(
        start_hours_ago=start_hours_ago,
        end_hours_ago=end_hours_ago,
        minutes_per_chunk=minutes_per_chunk,
        recompute_all=False,
        return_state=True,
    )
    assert state.is_completed()

    pnos_after_first_run = read_query(query, db="monitorfish_remote")

    # Manual update : reset PNO n°13, modify PNO n°14
    e = create_engine("monitorfish_remote")
    with e.begin() as conn:
        conn.execute(text("UPDATE logbook_reports SET enriched = false WHERE id = 13;"))

        conn.execute(
            text(
                "UPDATE logbook_reports "
                """SET trip_gears = '[{"gear": "This was set manually"}]'::jsonb """
                "WHERE id = 14;"
            )
        )

    # Second run without reset : manual modifications on PNO n°13 should be preserved
    state = enrich_logbook_flow(
        start_hours_ago=start_hours_ago,
        end_hours_ago=end_hours_ago,
        minutes_per_chunk=minutes_per_chunk,
        recompute_all=False,
        return_state=True,
    )
    assert state.is_completed()

    pnos_after_second_run_without_reset = read_query(query, db="monitorfish_remote")

    # Third run with reset : manual modifications on PNO n°13 should be erased and
    # recomputed.
    state = enrich_logbook_flow(
        start_hours_ago=start_hours_ago,
        end_hours_ago=end_hours_ago,
        minutes_per_chunk=minutes_per_chunk,
        recompute_all=True,
        return_state=True,
    )
    assert state.is_completed()

    pnos_after_third_run_with_reset = read_query(query, db="monitorfish_remote")

    # Initially no PNO should be enriched
    assert (
        not initial_pnos[["enriched", "trip_gears", "pno_types", "trip_segments"]]
        .any()
        .any()
    )

    # After first run PNO with ids 13 and 14 should be enriched
    assert set(pnos_after_first_run.loc[pnos_after_first_run.enriched, "id"]) == {
        13,
        14,
    }
    assert pnos_after_first_run.loc[pnos_after_first_run.id == 13, "trip_gears"].iloc[
        0
    ] == [{"gear": "TBB", "mesh": 140, "dimensions": "250.0"}]

    assert pnos_after_first_run.loc[pnos_after_first_run.id == 14, "trip_gears"].iloc[
        0
    ] == [{"gear": "TBB", "mesh": 140, "dimensions": "250.0"}]

    # After second run without reset, manual modifications on PNO n°14 should be
    # preserved
    assert pnos_after_second_run_without_reset.loc[
        pnos_after_second_run_without_reset.id == 13, "trip_gears"
    ].iloc[0] == [{"gear": "TBB", "mesh": 140, "dimensions": "250.0"}]
    assert pnos_after_second_run_without_reset.loc[
        pnos_after_second_run_without_reset.id == 14, "trip_gears"
    ].iloc[0] == [{"gear": "This was set manually"}]

    # After third run with reset, manual modifications on PNO n°14 should be erased and
    # recomputed.
    pd.testing.assert_frame_equal(pnos_after_first_run, pnos_after_third_run_with_reset)


def test_flow_with_no_pno_in_period_does_nothing(reset_test_data):
    query = "SELECT * FROM logbook_reports ORDER BY id"
    initial_logbook = read_query(query, db="monitorfish_remote")

    state = enrich_logbook_flow(
        start_hours_ago=0,
        end_hours_ago=0,
        minutes_per_chunk=10,
        recompute_all=False,
        return_state=True,
    )
    assert state.is_completed()
    final_logbook = read_query(query, db="monitorfish_remote")
    pd.testing.assert_frame_equal(initial_logbook, final_logbook)


def test_flow_when_ports_are_unknown(reset_test_data):
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    engine = create_engine("monitorfish_remote")
    with engine.begin() as con:
        con.execute(text("DELETE FROM ports"))

    pno_start_date = datetime(2020, 5, 5)
    pno_end_date = datetime(2020, 5, 7)

    start_hours_ago = int((now - pno_start_date).total_seconds() / 3600)
    end_hours_ago = int((now - pno_end_date).total_seconds() / 3600)
    minutes_per_chunk = 2 * 24 * 60

    state = enrich_logbook_flow(
        start_hours_ago=start_hours_ago,
        end_hours_ago=end_hours_ago,
        minutes_per_chunk=minutes_per_chunk,
        recompute_all=False,
        return_state=True,
    )
    assert state.is_completed()
