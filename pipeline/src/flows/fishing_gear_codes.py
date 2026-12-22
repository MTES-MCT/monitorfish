import pandas as pd
from prefect import flow, get_run_logger, task

from config import LIBRARY_LOCATION
from src.generic_tasks import load
from src.sentry import report_flow_failure_to_sentry


@task
def extract_fishing_gear_codes():
    return pd.read_csv(LIBRARY_LOCATION / "data/fishing_gear_codes.csv", comment="#")


@task
def extract_fishing_gear_codes_groups():
    return pd.read_csv(LIBRARY_LOCATION / "data/fishing_gear_codes_groups.csv")


@task
def extract_fishing_gear_control_types():
    return pd.read_csv(
        LIBRARY_LOCATION / "data/fishing_gear_control_types.csv", comment="#"
    )


def get_gear_control_type_mapping(
    fishing_gear_codes: pd.DataFrame,
    fishing_gear_control_types: pd.DataFrame,
) -> dict:
    """Returns a mapping from `fishing_gear_code` to `control_type`."""
    code_mapping = fishing_gear_control_types[
        fishing_gear_control_types["scope"] == "code"
    ].set_index("value")["control_type"]
    category_mapping = fishing_gear_control_types[
        fishing_gear_control_types["scope"] == "category"
    ].set_index("value")["control_type"]

    # Guard against category drift between the two referentials.
    mapped_categories = set(category_mapping.index)
    referential_categories = set(fishing_gear_codes["fishing_gear_category"].dropna())
    unknown_categories = mapped_categories - referential_categories
    if unknown_categories:
        raise ValueError(
            f"Control-type mapping references unknown categories: {sorted(unknown_categories)}"
        )

    return {
        row["fishing_gear_code"]: (
            code_mapping.get(row["fishing_gear_code"])
            or category_mapping.get(row["fishing_gear_category"])
            or "EMPTY"
        )
        for _, row in fishing_gear_codes.iterrows()
    }


@task
def add_control_type(fishing_gear_codes, fishing_gear_control_types):
    control_type_mapping = get_gear_control_type_mapping(
        fishing_gear_codes, fishing_gear_control_types
    )

    fishing_gear_codes = fishing_gear_codes.copy()
    fishing_gear_codes["control_type"] = fishing_gear_codes["fishing_gear_code"].map(
        control_type_mapping
    )

    return fishing_gear_codes


@task
def load_fishing_gear_codes(fishing_gear_codes):
    logger = get_run_logger()

    load(
        fishing_gear_codes,
        table_name="fishing_gear_codes",
        schema="public",
        db_name="monitorfish_remote",
        logger=logger,
        how="replace",
    )


@task
def load_fishing_gear_codes_groups(fishing_gear_codes_groups):
    logger = get_run_logger()

    load(
        fishing_gear_codes_groups,
        table_name="fishing_gear_codes_groups",
        schema="public",
        db_name="monitorfish_remote",
        logger=logger,
        how="replace",
    )


@flow(
    name="Monitorfish - Fishing gears",
    on_failure=[report_flow_failure_to_sentry],
    on_crashed=[report_flow_failure_to_sentry],
)
def fishing_gear_codes_flow():
    fishing_gear_codes = extract_fishing_gear_codes()
    fishing_gear_codes_groups = extract_fishing_gear_codes_groups()
    fishing_gear_control_types = extract_fishing_gear_control_types()
    fishing_gear_codes = add_control_type(
        fishing_gear_codes, fishing_gear_control_types
    )
    load_fishing_gear_codes_groups(fishing_gear_codes_groups)
    load_fishing_gear_codes(fishing_gear_codes)
