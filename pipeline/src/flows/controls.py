from typing import Tuple

import geopandas as gpd
import pandas as pd
from prefect import flow, get_run_logger, task
from sqlalchemy import DDL

from config import LIBRARY_LOCATION, POSEIDON_CONTROL_ID_TO_MONITORENV_MISSION_ID_SHIFT
from src.db_config import create_engine
from src.entities.missions import (
    InfractionType,
    MissionActionType,
    MissionOrigin,
    MissionType,
)
from src.flows.fishing_gear_codes import get_gear_control_type_mapping
from src.generic_tasks import extract, load
from src.helpers.controls import make_infractions
from src.helpers.fao_areas import remove_redundant_fao_area_codes
from src.processing import df_to_dict_series, zeros_ones_to_bools
from src.sentry import report_flow_failure_to_sentry
from src.shared_tasks.facades import extract_facade_areas


# ********************************** Tasks and flow ***********************************
@task
def extract_controls(number_of_months: int) -> pd.DataFrame:
    """
    Extracts controls data from FMC database for the specified number of months, going
    back at most to January 1st 2013.

    Args:
        number_of_months (int): number of months of controls data to extract, going
            backwards from the present. If the computed start date of the extraction is
            before January 1st 2013, the data will be extracted from January 1st 2013 to
            the present.

    Returns:
        pd.DataFrame: DataFrame with controls data.
    """

    parse_dates = [
        "action_datetime_utc",
    ]

    try:
        assert isinstance(number_of_months, int)
    except AssertionError:
        raise ValueError(
            f"number_of_months must be of type int, got {type(number_of_months)}"
        )

    try:
        assert 0 < number_of_months <= 240
    except AssertionError:
        raise ValueError(
            f"number_of_months must be > 0 and <= 240, got {number_of_months}"
        )

    return extract(
        db_name="fmc",
        query_filepath="fmc/controls.sql",
        parse_dates=parse_dates,
        params={"number_of_months": number_of_months},
    )


@task
def extract_catch_controls() -> pd.DataFrame:
    return extract(
        db_name="fmc",
        query_filepath="fmc/catch_controls.sql",
    )


@task
def extract_ports() -> pd.DataFrame:
    """
    Extracts ports as a `DataFrame`.

    Returns:
        pd.DataFrame : DataFrame of ports.
    """
    return extract(
        db_name="monitorfish_remote",
        query_filepath="monitorfish/ports_fao_areas_and_facade.sql",
    )


@task
def extract_fao_areas() -> gpd.GeoDataFrame:
    """
    Extracts FAO areas as a `GeoDataFrame`.

    Returns:
        gpd.GeoDataFrame: GeoDataFrame of FAO areas.
    """
    return extract(
        db_name="monitorfish_remote",
        query_filepath="monitorfish/fao_areas.sql",
        backend="geopandas",
        geom_col="geometry",
        crs=4326,
    )


@task
def extract_gear_control_types() -> dict:
    """
    Returns a mapping from fishing gear code to control type, built from the fishing
    gear referential CSVs (the single source of truth).
    """
    fishing_gear_codes = pd.read_csv(
        LIBRARY_LOCATION / "data/fishing_gear_codes.csv", comment="#"
    )
    fishing_gear_control_types = pd.read_csv(
        LIBRARY_LOCATION / "data/fishing_gear_control_types.csv", comment="#"
    )

    return get_gear_control_type_mapping(fishing_gear_codes, fishing_gear_control_types)


@task
def transform_catch_controls(catch_controls: pd.DataFrame) -> pd.DataFrame:
    catch_controls = catch_controls.copy(deep=True)
    catch_controls_columns = {
        "species_code": "speciesCode",
        "catch_weight": "weight",
        "number_fish": "nbFish",
    }

    catch_controls = catch_controls.rename(columns=catch_controls_columns)
    catch_controls["species_onboard"] = df_to_dict_series(
        catch_controls[catch_controls_columns.values()], remove_nulls=True
    )

    catch_controls = (
        catch_controls.groupby("id")["species_onboard"].apply(list).reset_index()
    )

    return catch_controls


def _build_gear_control(
    gear_code: str,
    gear_was_controlled,
    declared_mesh,
    controlled_mesh,
    gear_control_types: dict,
) -> dict:
    """
    Builds a gear control dictionary in the `gear_onboard` JSONB discriminated union
    shape, mirroring the format migrated by the backend.
    """
    control_type = gear_control_types.get(gear_code, "EMPTY")
    legacy_declared_mesh = float(declared_mesh) if pd.notna(declared_mesh) else None
    legacy_controlled_mesh = (
        float(controlled_mesh) if pd.notna(controlled_mesh) else None
    )

    mesh_control = {}
    if pd.notna(declared_mesh):
        mesh_control["declaredMeshMillimeters"] = float(declared_mesh)
    if pd.notna(controlled_mesh):
        mesh_control["controlledMeshMillimeters"] = float(controlled_mesh)

    if control_type == "OTT":
        control = {"type": "OTT", "port": mesh_control, "starboard": {}}
    elif control_type in ("TRAWL", "NET"):
        control = {"type": control_type, **mesh_control}
    elif control_type == "DREDGE":
        control = {"type": control_type}
        if pd.notna(declared_mesh):
            control["declaredRingsDiameterMillimeters"] = float(declared_mesh)
        if pd.notna(controlled_mesh):
            control["controlledRingsDiameterMillimeters"] = float(controlled_mesh)
    else:
        control = {"type": control_type}

    # Legacy flat fields are kept in the persisted `gear_onboard` JSONB until the service
    # consuming the old database shape can be upgraded. They duplicate the new `control`
    # measurements and must not be used as the source of truth.
    return {
        "gearCode": gear_code,
        "gearWasControlled": (
            None if pd.isna(gear_was_controlled) else bool(gear_was_controlled)
        ),
        "declaredMesh": legacy_declared_mesh,
        "controlledMesh": legacy_controlled_mesh,
        "hasUncontrolledMesh": legacy_controlled_mesh is None,
        "averageWireThickness": None,
        "wireType": None,
        "control": control,
    }


@task
def transform_controls(controls: pd.DataFrame, gear_control_types: dict):
    controls = controls.copy(deep=True)
    logger = get_run_logger()

    # ---------------------------------------------------------------------------------
    # Transform boolean values stored as "0"s and "1"s in Oracle to booleans
    logger.info("Converting '0's and '1' to booleans")
    bool_cols = [
        "mission_order",
        "vessel_targeted",
        "diversion",
        "seizure",
        "gear_1_was_controlled",
        "gear_2_was_controlled",
        "gear_3_was_controlled",
    ]

    controls[bool_cols] = zeros_ones_to_bools(controls[bool_cols])
    controls["vessel_targeted"] = controls["vessel_targeted"].map(
        {True: "YES", False: "NO"}
    )

    # ---------------------------------------------------------------------------------
    # Transform gear control data
    # 1. First build a dictionnary of control data for each of the 3 gears controlled

    logger.info("Transforming gears control data columns to dictionnary")
    col_maps = [
        {
            "column_names_to_json_keys": {
                "gear_1_code": "gearCode",
                "gear_1_was_controlled": "gearWasControlled",
                "declared_mesh_1": "declaredMeshMillimeters",
                "controlled_mesh_1": "controlledMeshMillimeters",
            },
            "result_col": "gear_1",
        },
        {
            "column_names_to_json_keys": {
                "gear_2_code": "gearCode",
                "gear_2_was_controlled": "gearWasControlled",
                "declared_mesh_2": "declaredMeshMillimeters",
                "controlled_mesh_2": "controlledMeshMillimeters",
            },
            "result_col": "gear_2",
        },
        {
            "column_names_to_json_keys": {
                "gear_3_code": "gearCode",
                "gear_3_was_controlled": "gearWasControlled",
                "declared_mesh_3": "declaredMeshMillimeters",
                "controlled_mesh_3": "controlledMeshMillimeters",
            },
            "result_col": "gear_3",
        },
    ]

    for col_map in col_maps:
        gear_data_df = controls[col_map["column_names_to_json_keys"].keys()]
        gear_data_df = gear_data_df.rename(columns=col_map["column_names_to_json_keys"])
        gear_data_df = gear_data_df.dropna(subset=["gearCode"])

        if len(gear_data_df) > 0:
            gear_data_series = gear_data_df.apply(
                lambda row: _build_gear_control(
                    row["gearCode"],
                    row["gearWasControlled"],
                    row["declaredMeshMillimeters"],
                    row["controlledMeshMillimeters"],
                    gear_control_types,
                ),
                axis=1,
            )
        else:
            gear_data_series = pd.Series(dtype="object")
        gear_data_series.name = col_map["result_col"]

        controls = controls.join(gear_data_series)
        controls = controls.drop(columns=col_map["column_names_to_json_keys"].keys())

    # 2. Then group the 3 dictionnaries containing the data of the 3 gear controls into
    # a numpy array of dictionnaries
    controls["gear_onboard"] = controls[["gear_1", "gear_2", "gear_3"]].apply(
        lambda row: list(row.dropna()), axis=1
    )

    # 3. Finally drop the unneeded temporary columns with the 3 dictionnaries
    controls = controls.drop(columns=["gear_1", "gear_2", "gear_3"])

    # ---------------------------------------------------------------------------------
    # Transform the list of infraction ids from string to list

    logger.info("Transforming infraction natinfs from string to list")

    controls["infraction_natinfs"] = controls.infraction_natinfs.map(
        lambda s: set(map(int, s.split(", "))), na_action="ignore"
    )

    logger.info("Transformation `infraction` field to InfractionType objects.")
    controls["infraction_type"] = controls.infraction.map(
        InfractionType.from_poseidon_infraction_field
    )

    logger.info("Creating infractions")
    if len(controls) > 0:
        controls["infractions"] = controls.apply(
            lambda row: (
                make_infractions(row["infraction_natinfs"], row["infraction_type"])
                or None
            ),
            axis=1,
        )
    else:
        controls["infractions"] = None

    controls = controls.drop(
        columns=["infraction_natinfs", "infraction", "infraction_type"]
    )

    controls["action_type"] = controls.control_type.map(
        MissionActionType.from_poseidon_control_type
    )
    controls = controls.drop(columns=["control_type"])

    controls["mission_types"] = controls.action_type.map(
        MissionType.from_mission_action_type
    ).map(lambda mission_type: [mission_type.value])

    controls["seizure_and_diversion"] = controls["diversion"].fillna(False)

    # In historical data, there is only one field "seizure" which does not specify what
    # was seized (gears and/or species). This information is not available and
    # upon import is considered both species and gears are seized when "seized" was
    # true in historical data.
    controls["has_some_gears_seized"] = controls["seizure"].fillna(False)
    controls["has_some_species_seized"] = controls["seizure"].fillna(False)
    controls = controls.drop(columns=["seizure", "diversion"])

    # Mapping controls on outdated ports to new ports

    old_to_new_ports_mapping = {
        "FRGN2": "FRGN3",
        "FRSNF": "FRS22",
        "FRBFS": "FRBH4",
        "FRBPV": "FRALM",
        "FRJMN": "FR2GO",
        "FRFBX": "FRSC9",
        "FRJLR": "FRCJH",
        "FRGDC": "FRGCP",
        "FRDCC": "FRLZF",
        "FRFAY": "FRHOT",
        "FRMCC": "FRHCN",
        "FRERQ": "FRQUY",
        "FRNBR": "FRCQ2",
        "FRPLJ": "FRPU4",
        "FRJPL": "FRPB2",
        "FRXSP": "PMFSP",
        "FRASM": "FRVM6",
    }

    controls["port_locode"] = controls.port_locode.where(
        ~controls.port_locode.isin(old_to_new_ports_mapping),
        controls.port_locode.map(old_to_new_ports_mapping),
    )

    return controls


@task
def compute_controls_fao_areas(
    controls: pd.DataFrame, fao_areas: gpd.GeoDataFrame, ports: pd.DataFrame
) -> pd.DataFrame:
    """
    Compute the FAO area(s) of controls.

    For controls with a location (latitude and longitude), the FAO area of the location
    of the control is returned.

    For controls with a port (locode), the FAO area(s) of the port are taken.

    NB : controls that have no fao_area (because they lack location or port information
    or because their location / ports does not belong to an FAO area) will not be
    included in the result.

    Args:
        controls (pd.DataFrame): controls with at least `id`, `latitude`, `longitude`
          and `port_locode` columns
        fao_areas (gpd.GeoDataFrame): FAO areas with `f_code` column (and geometry)
        ports (pd.DataFrame): ports with `locode` and `fao_areas` columns

    Returns:
        pd.DataFrame: controls with FAO areas added
    """

    # For controls with a latitudide and longitude (air and sea controls), assign the
    # corresponding FAO area

    localized_controls = controls.loc[
        (controls.longitude.notnull()) & (controls.latitude.notnull()),
        ["id", "latitude", "longitude"],
    ]

    localized_controls = gpd.GeoDataFrame(
        localized_controls,
        geometry=gpd.points_from_xy(
            localized_controls.longitude, localized_controls.latitude
        ),
        crs=4326,
    )

    localized_controls = (
        gpd.sjoin(
            localized_controls,
            fao_areas,
        )[["id", "f_code"]]
        .groupby("id")["f_code"]
        .agg(list)
        .map(lambda li: remove_redundant_fao_area_codes(li))
        .rename("fao_areas")
        .reset_index()
    )

    # For controls with a port (land controls), assign the corresponding FAO area

    controls_at_port = controls.loc[
        (controls.longitude.isna() | controls.latitude.isna())
        & (controls.port_locode.notnull()),
        ["id", "port_locode"],
    ]

    controls_at_port = pd.merge(
        controls_at_port,
        ports.rename(columns={"locode": "port_locode"}),
        on="port_locode",
    )[["id", "fao_areas"]]

    # Concatenate controls

    controls_fao_areas = pd.concat([localized_controls, controls_at_port])

    return controls_fao_areas


@task
def compute_controls_facade(
    controls: pd.DataFrame, facade_areas: gpd.GeoDataFrame, ports: pd.DataFrame
) -> pd.DataFrame:
    """
    Compute the facade of controls.

    For controls with a location (latitude and longitude), the facade of the
    location of the control is returned.

    For controls with a port (locode), the facade of the port is taken.

    NB : controls that have no facade (because they lack location or port information
    or because their location / ports does not belong to a facade area) will not be
    included in the result.

    Args:
        controls (pd.DataFrame): controls with at least `id`, `latitude`, `longitude`
          and `port_locode` columns
        facade_areas (gpd.GeoDataFrame): facades with `facade` column (and
          geometry)
        ports (pd.DataFrame): ports with `locode` and `facade` columns

    Returns:
        pd.DataFrame: DataFrame with columns `id` and `facade`
    """
    # For controls with a latitude and longitude (air and sea controls), assign the
    # corresponding facade

    localized_controls = controls.loc[
        (controls.longitude.notnull()) & (controls.latitude.notnull()),
        ["id", "latitude", "longitude"],
    ]

    localized_controls = gpd.GeoDataFrame(
        localized_controls,
        geometry=gpd.points_from_xy(
            localized_controls.longitude, localized_controls.latitude
        ),
        crs=4326,
    )

    localized_controls = gpd.sjoin(localized_controls, facade_areas)[["id", "facade"]]

    # For controls with a port (land controls), assign the corresponding facade

    controls_at_port = controls.loc[
        (controls.longitude.isna() | controls.latitude.isna())
        & (controls.port_locode.notnull()),
        ["id", "port_locode"],
    ]

    controls_at_port = pd.merge(
        controls_at_port,
        ports.rename(columns={"locode": "port_locode"}),
        on="port_locode",
    )[["id", "facade"]]

    # Concatenate controls

    controls_facade = pd.concat([localized_controls, controls_at_port])

    return controls_facade


@task
def merge_controls_data(
    controls: pd.DataFrame,
    catch_controls: pd.DataFrame,
    controls_fao_areas: pd.DataFrame,
    controls_facade: pd.DataFrame,
) -> pd.DataFrame:
    controls = pd.merge(
        pd.merge(
            pd.merge(controls, catch_controls, how="left", on="id"),
            controls_fao_areas,
            how="left",
            on="id",
        ),
        controls_facade,
        how="left",
        on="id",
    )

    # Fill null values in jsonb array volumns with []
    controls["species_onboard"] = controls.species_onboard.map(
        lambda li: li if isinstance(li, list) else []
    )

    controls["fao_areas"] = controls.fao_areas.map(
        lambda li: li if isinstance(li, list) else []
    )

    # Segment allocation is no longer done in this flow
    # If legacy controls data were to be re-imported one day, segments would have to be
    # allocated after import using the `recompute_controls_segments` flow
    controls["segments"] = [[]] * len(controls)

    return controls


@task
def make_missions_actions_and_missions_control_units(
    controls: pd.DataFrame,
) -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    # Poseidon control ids are shifted to avoid any overlap the the ids of missions
    # created in Monitorenv.
    # The resulting shifted index is used both as the mission_action id in Monitorfish
    # and as mission id in Monitorenv.
    controls["id"] = controls["id"] + POSEIDON_CONTROL_ID_TO_MONITORENV_MISSION_ID_SHIFT

    # Create missions
    missions_columns = [
        "id",
        "action_datetime_utc",
        "open_by",
        "facade",
        "mission_order",
        "mission_types",
        "closed_by",
    ]

    missions = controls[missions_columns].copy(deep=True)
    missions["deleted"] = False
    missions["mission_source"] = MissionOrigin.POSEIDON_CNSP
    missions["closed"] = missions.closed_by.notnull()
    missions["start_datetime_utc"] = missions["action_datetime_utc"]
    missions["end_datetime_utc"] = missions["action_datetime_utc"]
    missions = missions.drop(columns=["action_datetime_utc"])

    # Create mission_actions
    mission_actions_columns = [
        "id",
        "action_type",
        "action_datetime_utc",
        "vessel_id",
        "cfr",
        "ircs",
        "external_immatriculation",
        "vessel_name",
        "latitude",
        "longitude",
        "port_locode",
        "flag_state",
        "facade",
        "district_code",
        "fao_areas",
        "segments",
        "gear_onboard",
        "infractions",
        "species_onboard",
        "has_some_gears_seized",
        "has_some_species_seized",
        "seizure_and_diversion",
        "seizure_and_diversion_comments",
        "other_comments",
        "vessel_targeted",
        "open_by",
        "closed_by",
    ]

    mission_actions = controls[mission_actions_columns].copy(deep=True)
    mission_actions["mission_id"] = mission_actions["id"]
    mission_actions["is_from_poseidon"] = True
    mission_actions = mission_actions.rename(columns={"open_by": "user_trigram"})
    mission_actions = mission_actions.rename(columns={"closed_by": "completed_by"})

    # Create missions_control_units
    missions_control_units_columns = ["id", "control_unit_id"]
    missions_control_units = (
        controls[missions_control_units_columns]
        .rename(columns={"id": "mission_id"})
        .copy(deep=True)
    )

    return missions, mission_actions, missions_control_units


@task
def load_missions_and_missions_control_units(
    missions: pd.DataFrame, missions_control_units: pd.DataFrame, loading_mode: str
):
    # In "replace" loading mode, we want to replace all `missions` whose
    # `mission_souce` is `POSEIDON_CNSP`. So we use `mission_source` as the identifier.

    # In "upsert" loading mode, we want to replace only the missions whose `id` is
    # present in the DataFrame. So we use `id` as the identifier.

    assert loading_mode in ("replace", "upsert")
    id_column = "mission_source" if loading_mode == "replace" else "id"

    e = create_engine("monitorenv_remote")
    with e.begin() as connection:
        load(
            missions,
            table_name="missions",
            schema="public",
            connection=connection,
            logger=get_run_logger(),
            pg_array_columns=["mission_types"],
            how="upsert",
            table_id_column=id_column,
            df_id_column=id_column,
            enum_columns=["mission_source"],
            init_ddls=[
                DDL(
                    "ALTER TABLE public.missions_control_units "
                    "DROP CONSTRAINT missions_control_units_mission_id_fkey;"
                ),
                DDL(
                    "ALTER TABLE public.missions_control_units "
                    "ADD CONSTRAINT missions_control_units_mission_id_cascade_fkey "
                    "FOREIGN KEY (mission_id) "
                    "REFERENCES public.missions (id) "
                    "ON DELETE CASCADE;"
                ),
                DDL(
                    "ALTER TABLE public.missions_control_resources "
                    "DROP CONSTRAINT missions_control_resources_mission_id_fkey;"
                ),
                DDL(
                    "ALTER TABLE public.missions_control_resources "
                    "ADD CONSTRAINT missions_control_resources_mission_id_cascade_fkey "
                    "FOREIGN KEY (mission_id) "
                    "REFERENCES public.missions (id) "
                    "ON DELETE CASCADE;"
                ),
            ],
            end_ddls=[
                DDL(
                    "ALTER TABLE public.missions_control_resources "
                    "DROP CONSTRAINT missions_control_resources_mission_id_cascade_fkey;"
                ),
                DDL(
                    "ALTER TABLE public.missions_control_resources "
                    "ADD CONSTRAINT missions_control_resources_mission_id_fkey "
                    "FOREIGN KEY (mission_id) "
                    "REFERENCES public.missions (id);"
                ),
                DDL(
                    "ALTER TABLE public.missions_control_units "
                    "DROP CONSTRAINT missions_control_units_mission_id_cascade_fkey;"
                ),
                DDL(
                    "ALTER TABLE public.missions_control_units "
                    "ADD CONSTRAINT missions_control_units_mission_id_fkey "
                    "FOREIGN KEY (mission_id) "
                    "REFERENCES public.missions (id);"
                ),
            ],
        )

        load(
            missions_control_units,
            table_name="missions_control_units",
            schema="public",
            connection=connection,
            logger=get_run_logger(),
            how="append",
        )


@task
def load_mission_actions(mission_actions: pd.DataFrame, loading_mode: str):
    # In "replace" loading mode, we want to replace all `mission_actions` for which
    # `is_from_poseidon` is True. So we use `is_from_poseidon` as the identifier.

    # In "upsert" loading mode, we want to replace only the `mission_actions` whose id
    # is present in the DataFrame. So we use `id` as the identifier.

    assert loading_mode in ("replace", "upsert")
    id_column = "is_from_poseidon" if loading_mode == "replace" else "id"

    load(
        mission_actions,
        table_name="mission_actions",
        schema="public",
        db_name="monitorfish_remote",
        logger=get_run_logger(),
        pg_array_columns=["fao_areas"],
        jsonb_columns=[
            "segments",
            "gear_onboard",
            "species_onboard",
            "infractions",
        ],
        how="upsert",
        table_id_column=id_column,
        df_id_column=id_column,
        enum_columns=["action_type"],
    )


@flow(
    name="Monitorfish - Controls",
    on_failure=[report_flow_failure_to_sentry],
    on_crashed=[report_flow_failure_to_sentry],
)
def controls_flow(
    loading_mode: str,
    number_of_months: int,
):
    """
    Controls flow - extracts and processes control data from FMC database

    Args:
        loading_mode: Either "replace" or "upsert" mode for loading data
        number_of_months: Number of months of data to extract
    """
    # Extract
    controls = extract_controls(number_of_months=number_of_months)
    gear_control_types = extract_gear_control_types()
    fao_areas = extract_fao_areas()
    facade_areas = extract_facade_areas()
    ports = extract_ports()
    catch_controls = extract_catch_controls()

    # Transform
    controls = transform_controls(controls, gear_control_types)
    catch_controls = transform_catch_controls(catch_controls)
    controls_fao_areas = compute_controls_fao_areas(controls, fao_areas, ports)
    controls_facade = compute_controls_facade(controls, facade_areas, ports)
    controls = merge_controls_data(
        controls, catch_controls, controls_fao_areas, controls_facade
    )
    (
        missions,
        mission_actions,
        missions_control_units,
    ) = make_missions_actions_and_missions_control_units(controls)

    # Load
    load_mission_actions(
        mission_actions,
        loading_mode=loading_mode,
    )

    return load_missions_and_missions_control_units(
        missions, missions_control_units, loading_mode=loading_mode
    )
