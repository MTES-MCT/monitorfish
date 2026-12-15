-- Logbook of COURANT MAIN PROFESSEUR (ABC000042310) with a FAR declaring catches of several `catchType`
-- (ONBOARD, omitted = ONBOARD, DISCARDED, DEMINIMIS, RELEASED) and a DIS, to check:
-- - the detailed view: catches are displayed in a separated group of rows for each `catchType`,
-- - the summary view: the discards are the DIS catches + the FAR catches of type DISCARDED.

INSERT INTO trips_snapshot (cfr, trip_number, start_datetime_utc, end_datetime_utc, first_operation_datetime_utc, last_operation_datetime_utc)
VALUES ('ABC000042310', '20261210', NOW() AT TIME ZONE 'UTC' - INTERVAL '30 hours', NOW() AT TIME ZONE 'UTC' - INTERVAL '2 hours',
        NOW() AT TIME ZONE 'UTC' - INTERVAL '30 hours', NOW() AT TIME ZONE 'UTC' - INTERVAL '2 hours');

INSERT INTO logbook_raw_messages (operation_number, xml_message)
VALUES ('CATCHTYPEFAR1', '<ers:OPS/>'),
       ('CATCHTYPEDIS1', '<ers:OPS/>'),
       ('CATCHTYPERET1', '<ers:OPS/>'),
       ('CATCHTYPERET2', '<ers:OPS/>');

INSERT INTO logbook_reports (operation_number, trip_number, operation_country, operation_datetime_utc, operation_type,
                             report_id, referenced_report_id, report_datetime_utc, cfr, ircs, external_identification,
                             vessel_name, flag_state, imo, log_type, value, integration_datetime_utc,
                             activity_datetime_utc, transmission_format, software)
VALUES ('CATCHTYPEFAR1', '20261210', 'OOF', NOW() AT TIME ZONE 'UTC' - INTERVAL '5 hours', 'DAT',
        'CATCHTYPEFAR1', null, NOW() AT TIME ZONE 'UTC' - INTERVAL '5 hours', 'ABC000042310', 'QD0506', 'IW783219',
        'COURANT MAIN PROFESSEUR', 'FRA', null, 'FAR',
        jsonb_build_object(
            'hauls', jsonb_build_array(jsonb_build_object(
                'gear', 'GNS',
                'mesh', 130.0,
                'dimensions', '400;5',
                'latitude', 48.738,
                'longitude', -3.951,
                'farDatetimeUtc', to_char(NOW() AT TIME ZONE 'UTC' - INTERVAL '6 hours', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
                'catches', jsonb_build_array(
                    -- `catchType` omitted: assumed to be ONBOARD
                    jsonb_build_object('species', 'ANF', 'weight', 862.0, 'faoZone', '27.7.e', 'presentation', 'GUT', 'conversionFactor', 1.0),
                    jsonb_build_object('species', 'RJU', 'weight', 411.0, 'faoZone', '27.7.e', 'presentation', 'WHL', 'conversionFactor', 1.0, 'catchType', 'ONBOARD'),
                    jsonb_build_object('species', 'SYC', 'weight', 260.0, 'faoZone', '27.7.e', 'presentation', 'WHL', 'conversionFactor', 1.0, 'catchType', 'ONBOARD'),
                    jsonb_build_object('species', 'HOM', 'weight', 175.0, 'faoZone', '27.7.e', 'presentation', 'WHL', 'conversionFactor', 1.0, 'catchType', 'DISCARDED'),
                    jsonb_build_object('species', 'SCL', 'weight', 35.0, 'faoZone', '27.7.e', 'presentation', 'WHL', 'conversionFactor', 1.0, 'catchType', 'DEMINIMIS'),
                    jsonb_build_object('species', 'SOL', 'weight', 20.0, 'faoZone', '27.7.e', 'presentation', 'WHL', 'conversionFactor', 1.0, 'catchType', 'RELEASED')
                )
            ))
        ),
        NOW() AT TIME ZONE 'UTC' - INTERVAL '5 hours', NOW() AT TIME ZONE 'UTC' - INTERVAL '6 hours', 'ERS', 'TurboCatch (3.7-1)'),
       ('CATCHTYPEDIS1', '20261210', 'OOF', NOW() AT TIME ZONE 'UTC' - INTERVAL '4 hours', 'DAT',
        'CATCHTYPEDIS1', null, NOW() AT TIME ZONE 'UTC' - INTERVAL '4 hours', 'ABC000042310', 'QD0506', 'IW783219',
        'COURANT MAIN PROFESSEUR', 'FRA', null, 'DIS',
        jsonb_build_object(
            'discardDatetimeUtc', to_char(NOW() AT TIME ZONE 'UTC' - INTERVAL '4 hours', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
            'catches', jsonb_build_array(
                jsonb_build_object('species', 'BIB', 'weight', 40.0, 'faoZone', '27.7.e', 'presentation', 'WHL', 'conversionFactor', 1.0)
            )
        ),
        NOW() AT TIME ZONE 'UTC' - INTERVAL '4 hours', NOW() AT TIME ZONE 'UTC' - INTERVAL '4 hours', 'ERS', 'TurboCatch (3.7-1)'),
       ('CATCHTYPERET1', null, 'OOF', NOW() AT TIME ZONE 'UTC' - INTERVAL '5 hours', 'RET',
        null, 'CATCHTYPEFAR1', NOW() AT TIME ZONE 'UTC' - INTERVAL '5 hours', null, null, null,
        null, null, null, '', jsonb_build_object('returnStatus', '000'),
        NOW() AT TIME ZONE 'UTC' - INTERVAL '5 hours', null, 'ERS', 'TurboCatch (3.7-1)'),
       ('CATCHTYPERET2', null, 'OOF', NOW() AT TIME ZONE 'UTC' - INTERVAL '4 hours', 'RET',
        null, 'CATCHTYPEDIS1', NOW() AT TIME ZONE 'UTC' - INTERVAL '4 hours', null, null, null,
        null, null, null, '', jsonb_build_object('returnStatus', '000'),
        NOW() AT TIME ZONE 'UTC' - INTERVAL '4 hours', null, 'ERS', 'TurboCatch (3.7-1)');
