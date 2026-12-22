-- Restructure the `gear_onboard` JSONB array from its flat shape into a discriminated union: each gear
-- gets a `type` discriminator and a nested `control` object holding only the measurement fields
-- relevant to that gear's category.
--
-- Only the measurement fields that actually exist on master are migrated: `declaredMesh`, `controlledMesh`,
-- `averageWireThickness` and `wireType`. The category-specific fields introduced in this branch (SquareMeshPanel mesh,
-- length, drop height, hooks, traps, rings, teeth and the OTT starboard side) do not exist in existing data
-- and are therefore not migrated.
--
-- Dredge mesh: on master, "Dragues" stored their ring diameter in the generic `declaredMesh`/
-- `controlledMesh` fields. These are migrated to `declaredRingsDiameterMillimeters`/`controlledRingsDiameterMillimeters`.
--
-- Legacy flat fields (`declaredMesh`, `controlledMesh`, `hasUncontrolledMesh`, `averageWireThickness`,
-- `wireType`) are deliberately KEPT alongside the new `control` object: a service consuming the old
-- JSONB shape has not been upgraded yet. Existing flat values are left untouched; new writes duplicate
-- the typed measurements into them until that consumer can migrate.
--
-- ⚠️ FROZEN SNAPSHOT: the `control_type` CASE backfill below mirrors
-- `pipeline/src/data/fishing_gear_control_types.csv` at the time this migration was written.
-- Existing migrations are immutable once released: do NOT update this CASE when the CSV mapping
-- changes later. Any mapping change must ship with a new migration and the updated CSV (whose
-- generated testdata is kept in sync by `npm run check:testdata` / `make generate-test-data`).

ALTER TABLE fishing_gear_codes ADD COLUMN IF NOT EXISTS control_type VARCHAR;

UPDATE fishing_gear_codes
SET control_type =
    CASE
        WHEN fishing_gear_code = 'OTT' THEN 'OTT'
        WHEN fishing_gear_code IN ('FCN', 'MDR') THEN 'NET'
        WHEN fishing_gear_category IN ('Filets tournants', 'Filets maillants et filets emmêlants', 'Filets soulevés', 'Gangui') THEN 'NET'
        WHEN fishing_gear_category IN ('Lignes et hameçons', 'Palangres') THEN 'LINE'
        WHEN fishing_gear_category IN ('Pièges et casiers') THEN 'TRAP'
        WHEN fishing_gear_category IN ('Dragues') THEN 'DREDGE'
        WHEN fishing_gear_category IN ('Chaluts', 'Sennes traînantes') THEN 'TRAWL'
        ELSE 'EMPTY'
    END
WHERE fishing_gear_code IS NOT NULL;

-- Ensure future manual gear referential deployments provide a control_type for every gear code.
ALTER TABLE fishing_gear_codes
    ALTER COLUMN control_type SET NOT NULL;

UPDATE mission_actions AS ma
SET gear_onboard =
    (
        SELECT COALESCE(jsonb_agg(shaped.new_gear ORDER BY shaped.ord), '[]'::jsonb)
        FROM (
            SELECT
                with_control.ord,
                with_control.gear
                    || jsonb_build_object(
                        'control',
                        with_control.control || jsonb_build_object('type', with_control.control_type)
                    ) AS new_gear
            FROM (
                SELECT
                    with_trawl_control.ord,
                    with_trawl_control.gear,
                    with_trawl_control.control_type,
                    CASE with_trawl_control.control_type
                        WHEN 'OTT' THEN jsonb_build_object(
                            'port', with_trawl_control.trawl_control,
                            'starboard', '{}'::jsonb
                        )
                        WHEN 'TRAWL' THEN with_trawl_control.trawl_control
                        WHEN 'NET' THEN
                            with_trawl_control.trawl_control
                                - 'declaredAverageWireThicknessMillimeters'
                                - 'declaredWireType'
                        WHEN 'DREDGE' THEN jsonb_strip_nulls(jsonb_build_object(
                            'declaredRingsDiameterMillimeters', with_trawl_control.gear->'declaredMesh',
                            'controlledRingsDiameterMillimeters', with_trawl_control.gear->'controlledMesh'
                        ))
                        ELSE '{}'::jsonb
                    END AS control
                FROM (
                    SELECT
                        with_type.ord,
                        with_type.gear,
                        with_type.control_type,
                        jsonb_strip_nulls(jsonb_build_object(
                            'declaredMeshMillimeters', with_type.gear->'declaredMesh',
                            'controlledMeshMillimeters', with_type.gear->'controlledMesh',
                            'declaredAverageWireThicknessMillimeters', with_type.gear->'averageWireThickness',
                            'declaredWireType', with_type.gear->'wireType'
                        )) AS trawl_control
                    FROM (
                        SELECT
                            g.ord,
                            g.gear,
                            COALESCE(fgc.control_type, 'EMPTY') AS control_type
                        FROM jsonb_array_elements(ma.gear_onboard) WITH ORDINALITY AS g(gear, ord)
                        LEFT JOIN fishing_gear_codes fgc ON fgc.fishing_gear_code = g.gear->>'gearCode'
                    ) with_type
                ) with_trawl_control
            ) with_control
        ) shaped
    )
WHERE ma.gear_onboard IS NOT NULL
  AND jsonb_typeof(ma.gear_onboard) = 'array';

-- Update `analytics_controls_full_data` to read the nested `control` mesh fields introduced above.
-- Only the `controls_gears` CTE changes; the rest of the view is unchanged.

DROP MATERIALIZED VIEW IF EXISTS analytics_controls_full_data;

CREATE MATERIALIZED VIEW public.analytics_controls_full_data AS

WITH
constants AS (
    SELECT
        'array' AS json_array_type,
        'SEA_CONTROL' AS sea_control,
        'LAND_CONTROL' AS land_control,
        'AIR_CONTROL' AS air_control
),

controls_gears AS (
    SELECT
        id,
        array_agg(COALESCE(gear_code, 'Aucun engin')) AS gears,
        array_agg(declared_mesh) FILTER (WHERE declared_mesh IS NOT NULL) AS declared_meshes,
        array_agg(controlled_mesh) FILTER (WHERE controlled_mesh IS NOT NULL) AS controlled_meshes
    FROM (
        SELECT
            id,
            gear_code,
            mesh_control->>'declaredMeshMillimeters' AS declared_mesh,
            mesh_control->>'controlledMeshMillimeters' AS controlled_mesh
        FROM (
            SELECT
                id,
                gear->>'gearCode' AS gear_code,
                CASE
                    WHEN gear_control->>'type' = 'OTT' THEN jsonb_strip_nulls(jsonb_build_object(
                        'declaredMeshMillimeters', LEAST(
                            (gear_control->'port'->>'declaredMeshMillimeters')::DOUBLE PRECISION,
                            (gear_control->'starboard'->>'declaredMeshMillimeters')::DOUBLE PRECISION
                        ),
                        'controlledMeshMillimeters', LEAST(
                            (gear_control->'port'->>'controlledMeshMillimeters')::DOUBLE PRECISION,
                            (gear_control->'starboard'->>'controlledMeshMillimeters')::DOUBLE PRECISION
                        )
                    ))
                    WHEN gear_control->>'type' = 'DREDGE' THEN jsonb_strip_nulls(jsonb_build_object(
                        'declaredMeshMillimeters', gear_control->'declaredRingsDiameterMillimeters',
                        'controlledMeshMillimeters', gear_control->'controlledRingsDiameterMillimeters'
                    ))
                    ELSE gear_control
                END AS mesh_control
            FROM mission_actions
            CROSS JOIN constants
            LEFT JOIN LATERAL jsonb_array_elements(
                CASE WHEN jsonb_typeof(gear_onboard) = constants.json_array_type
                THEN gear_onboard ELSE '[]'
                END
            ) AS gear
            ON true
            CROSS JOIN LATERAL (
                SELECT gear->'control' AS gear_control
            ) AS gear_control_lateral
            WHERE action_type IN (constants.sea_control, constants.land_control, constants.air_control)
        ) controls_gears_with_control
    ) controls_gears_mesh
    GROUP BY id
),

controls_species AS (
    SELECT
        id,
        array_agg(COALESCE(species->>'speciesCode', 'Aucune capture')) AS species
    FROM mission_actions
    CROSS JOIN constants
    LEFT JOIN LATERAL jsonb_array_elements(
        CASE WHEN jsonb_typeof(species_onboard) = constants.json_array_type
        THEN species_onboard ELSE '[]'
        END
    ) AS species
    ON true
    WHERE action_type IN (constants.sea_control, constants.land_control, constants.air_control) GROUP BY id
),

action_infractions AS (
    SELECT
        id,
        jsonb_array_elements(
            CASE WHEN jsonb_typeof(infractions) = constants.json_array_type THEN infractions ELSE '[]' END
        ) AS mission_infraction
    FROM mission_actions
    CROSS JOIN constants
    WHERE
        action_type IN (constants.sea_control, constants.land_control, constants.air_control) AND
        jsonb_array_length(
            CASE WHEN jsonb_typeof(infractions) = constants.json_array_type THEN infractions ELSE '[]' END
        ) > 0
),

controls_infractions_details AS (
    SELECT
        id,
        mission_infraction->>'natinf' AS infraction_natinf,
        mission_infraction->>'infractionType' AS infraction_type,
        mission_infraction->>'comments' AS infraction_comments
    FROM action_infractions
),

controls_infraction_natinf_category AS (
    SELECT
        controls_infractions_details.*,
        infractions.infraction_category
    FROM controls_infractions_details
    LEFT JOIN infractions
    ON infractions.natinf_code::VARCHAR = controls_infractions_details.infraction_natinf
),

controls_infraction_natinfs_array AS (
    SELECT
        id,
        true AS infraction,
        'Pêche' = ANY(ARRAY_AGG(infraction_category)) AS fishing_infraction,
        ARRAY_AGG(DISTINCT infraction_category) FILTER (WHERE infraction_category IS NOT NULL) AS infraction_categories,
        ARRAY_AGG(DISTINCT infraction_natinf) FILTER (WHERE infraction_natinf IS NOT NULL) AS infraction_natinfs,
        ARRAY_AGG(DISTINCT infraction_type) FILTER (WHERE infraction_type IS NOT NULL) AS infraction_types,
        STRING_AGG(NULLIF(infraction_comments, ''), ' - ') AS infraction_comments
    FROM controls_infraction_natinf_category
    GROUP BY id
)

SELECT
    a.id,
    a.vessel_id,
    a.mission_id,
    cu.id AS control_unit_id,
    action_type AS control_type,
    action_datetime_utc AS control_datetime_utc,
    EXTRACT(year FROM action_datetime_utc) AS control_year,
    cu.name AS control_unit,
    adm.name AS administration,
    a.cfr,
    a.ircs,
    a.external_immatriculation,
    a.vessel_name,
    a.flag_state,
    a.district_code,
    COALESCE(a.facade, 'Hors façade') AS facade,
    COALESCE(a.longitude, ports.longitude) AS longitude,
    COALESCE(a.latitude, ports.latitude) AS latitude,
    port_locode,
    ports.region AS port_department,
    ports.port_name,
    vessel_targeted,
    COALESCE(inf.infraction, false) AS infraction,
    COALESCE(inf.fishing_infraction, false) AS fishing_infraction,
    COALESCE('WITH_RECORD' = ANY(inf.infraction_types), false) AS infraction_report,
    COALESCE(infraction_categories, '{Aucune infraction}'::VARCHAR[]) AS infraction_categories,
    COALESCE(infraction_natinfs, '{Aucune infraction}'::VARCHAR[]) AS infraction_natinfs,
    COALESCE(seizure_and_diversion, false) AS seizure_and_diversion,
    species,
    gears,
    declared_meshes,
    controlled_meshes,
    CASE WHEN a.fao_areas = '{}' THEN '{Aucune zone FAO}' ELSE a.fao_areas END AS fao_areas,
    COALESCE(segment->>'segment', 'Hors segment') AS segment,
    NULLIF(
        (
            CASE WHEN inf.infraction_comments IS NOT NULL THEN inf.infraction_comments || ' - ' ELSE '' END ||
            CASE WHEN licences_and_logbook_observations IS NOT NULL THEN licences_and_logbook_observations || ' - ' ELSE '' END ||
            CASE WHEN species_observations IS NOT NULL THEN species_observations || ' - ' ELSE '' END ||
            CASE WHEN other_comments IS NOT NULL THEN other_comments ELSE '' END
        ),
        ''
    ) as comments,
    a.number_of_vessels_flown_over,
    COALESCE(a.flight_goals, '{}'::VARCHAR[]) AS flight_goals
FROM mission_actions a
CROSS JOIN constants
LEFT JOIN LATERAL jsonb_array_elements(
    CASE WHEN jsonb_typeof(segments) = constants.json_array_type THEN segments ELSE '[]' END
) AS segment on true
LEFT JOIN controls_infraction_natinfs_array inf ON inf.id = a.id
LEFT JOIN controls_gears ON controls_gears.id=a.id
LEFT JOIN controls_species ON controls_species.id=a.id
LEFT JOIN ports ON ports.locode = a.port_locode
JOIN analytics_missions m ON a.mission_id = m.id
LEFT JOIN analytics_missions_control_units mcu ON m.id = mcu.mission_id
LEFT JOIN analytics_control_units cu ON mcu.control_unit_id = cu.id
LEFT JOIN analytics_administrations adm ON cu.administration_id = adm.id
WHERE
    NOT a.is_deleted AND
    NOT m.deleted AND
    action_type != 'OBSERVATION'
ORDER BY action_datetime_utc;

CREATE INDEX ON analytics_controls_full_data USING BRIN(control_datetime_utc);
