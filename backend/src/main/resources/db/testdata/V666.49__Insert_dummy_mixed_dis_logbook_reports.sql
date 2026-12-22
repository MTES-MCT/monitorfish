-- Logbook of ATLANTIQUE HÉRÉSIE HUIT (ABC000022972) with 3 DIS messages, to check how DIM catches are displayed.
-- All of them are labelled "DIS", and their catches are split into a "Rejets (DIS)" and a "Rejets de minimis (DIM)" group:
-- - ERSMIXEDDIS1 (ERS): DIM and OTH presentations mixed in the same DIS => both groups,
-- - FLUXMIXEDDIS1 (FLUX): `DEMINIMIS`, `DISCARDED` and untyped catches mixed in the same DIS => both groups,
-- - FLUXDIMDIS1 (FLUX): only a `DEMINIMIS` catch => only the "Rejets de minimis (DIM)" group.

INSERT INTO trips_snapshot (cfr, trip_number, start_datetime_utc, end_datetime_utc, first_operation_datetime_utc, last_operation_datetime_utc)
VALUES ('ABC000022972', '20261211', NOW() AT TIME ZONE 'UTC' - INTERVAL '30 hours', NOW() AT TIME ZONE 'UTC' - INTERVAL '2 hours',
        NOW() AT TIME ZONE 'UTC' - INTERVAL '30 hours', NOW() AT TIME ZONE 'UTC' - INTERVAL '2 hours');

INSERT INTO logbook_raw_messages (operation_number, xml_message)
VALUES ('ERSMIXEDDIS1', '<ers:OPS/>'),
       ('ERSMIXEDRET1', '<ers:OPS/>'),
       ('FLUXMIXEDDIS1', '<ers:OPS/>'),
       ('FLUXMIXEDRET1', '<ers:OPS/>'),
       ('FLUXDIMDIS1', '<ers:OPS/>'),
       ('FLUXDIMRET1', '<ers:OPS/>');

INSERT INTO logbook_reports (operation_number, trip_number, operation_country, operation_datetime_utc, operation_type,
                             report_id, referenced_report_id, report_datetime_utc, cfr, ircs, external_identification,
                             vessel_name, flag_state, imo, log_type, value, integration_datetime_utc,
                             activity_datetime_utc, transmission_format, software)
VALUES ('ERSMIXEDDIS1', '20261211', 'OOF', NOW() AT TIME ZONE 'UTC' - INTERVAL '6 hours', 'DAT',
        'ERSMIXEDDIS1', null, NOW() AT TIME ZONE 'UTC' - INTERVAL '6 hours', 'ABC000022972', 'IRCS173', 'EXTIMM173',
        'ATLANTIQUE HÉRÉSIE HUIT', 'FRA', null, 'DIS',
        jsonb_build_object(
            'discardDatetimeUtc', to_char(NOW() AT TIME ZONE 'UTC' - INTERVAL '6 hours', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
            'catches', jsonb_build_array(
                jsonb_build_object('species', 'HKE', 'weight', 20.0, 'faoZone', '27.7.e', 'presentation', 'DIM', 'conversionFactor', 1.0),
                jsonb_build_object('species', 'HKE', 'weight', 10.0, 'faoZone', '27.7.e', 'presentation', 'OTH', 'conversionFactor', 1.0),
                jsonb_build_object('species', 'SOL', 'weight', 5.0, 'faoZone', '27.7.e', 'presentation', 'OTH', 'conversionFactor', 1.0)
            )
        ),
        NOW() AT TIME ZONE 'UTC' - INTERVAL '6 hours', NOW() AT TIME ZONE 'UTC' - INTERVAL '6 hours', 'ERS', 'TurboCatch (3.7-1)'),
       ('ERSMIXEDRET1', null, 'OOF', NOW() AT TIME ZONE 'UTC' - INTERVAL '6 hours', 'RET',
        null, 'ERSMIXEDDIS1', NOW() AT TIME ZONE 'UTC' - INTERVAL '6 hours', null, null, null,
        null, null, null, '', jsonb_build_object('returnStatus', '000'),
        NOW() AT TIME ZONE 'UTC' - INTERVAL '6 hours', null, 'ERS', 'TurboCatch (3.7-1)'),
       ('FLUXMIXEDDIS1', '20261211', 'OOF', NOW() AT TIME ZONE 'UTC' - INTERVAL '5 hours', 'DAT',
        'FLUXMIXEDDIS1', null, NOW() AT TIME ZONE 'UTC' - INTERVAL '5 hours', 'ABC000022972', 'IRCS173', 'EXTIMM173',
        'ATLANTIQUE HÉRÉSIE HUIT', 'FRA', null, 'DIS',
        jsonb_build_object(
            'discardDatetimeUtc', to_char(NOW() AT TIME ZONE 'UTC' - INTERVAL '5 hours', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
            'catches', jsonb_build_array(
                jsonb_build_object('species', 'COD', 'weight', 10.0, 'faoZone', '27.7.e', 'catchType', 'DEMINIMIS'),
                jsonb_build_object('species', 'HAD', 'weight', 20.0, 'faoZone', '27.7.e', 'catchType', 'DISCARDED'),
                jsonb_build_object('species', 'SOL', 'weight', 30.0, 'faoZone', '27.7.e')
            )
        ),
        NOW() AT TIME ZONE 'UTC' - INTERVAL '5 hours', NOW() AT TIME ZONE 'UTC' - INTERVAL '5 hours', 'FLUX', 'e-Sacapt'),
       ('FLUXMIXEDRET1', null, 'OOF', NOW() AT TIME ZONE 'UTC' - INTERVAL '5 hours', 'RET',
        null, 'FLUXMIXEDDIS1', NOW() AT TIME ZONE 'UTC' - INTERVAL '5 hours', null, null, null,
        null, null, null, '', jsonb_build_object('returnStatus', '000'),
        NOW() AT TIME ZONE 'UTC' - INTERVAL '5 hours', null, 'FLUX', 'e-Sacapt'),
       ('FLUXDIMDIS1', '20261211', 'OOF', NOW() AT TIME ZONE 'UTC' - INTERVAL '4 hours', 'DAT',
        'FLUXDIMDIS1', null, NOW() AT TIME ZONE 'UTC' - INTERVAL '4 hours', 'ABC000022972', 'IRCS173', 'EXTIMM173',
        'ATLANTIQUE HÉRÉSIE HUIT', 'FRA', null, 'DIS',
        jsonb_build_object(
            'discardDatetimeUtc', to_char(NOW() AT TIME ZONE 'UTC' - INTERVAL '4 hours', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
            'catches', jsonb_build_array(
                jsonb_build_object('species', 'BIB', 'weight', 8.0, 'faoZone', '27.7.e', 'catchType', 'DEMINIMIS')
            )
        ),
        NOW() AT TIME ZONE 'UTC' - INTERVAL '4 hours', NOW() AT TIME ZONE 'UTC' - INTERVAL '4 hours', 'FLUX', 'e-Sacapt'),
       ('FLUXDIMRET1', null, 'OOF', NOW() AT TIME ZONE 'UTC' - INTERVAL '4 hours', 'RET',
        null, 'FLUXDIMDIS1', NOW() AT TIME ZONE 'UTC' - INTERVAL '4 hours', null, null, null,
        null, null, null, '', jsonb_build_object('returnStatus', '000'),
        NOW() AT TIME ZONE 'UTC' - INTERVAL '4 hours', null, 'FLUX', 'e-Sacapt');
