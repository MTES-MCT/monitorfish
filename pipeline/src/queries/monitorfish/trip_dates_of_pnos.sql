WITH pnos AS (
    SELECT
        operation_datetime_utc,
        (r.value->>'tripStartDate')::TIMESTAMPTZ AS trip_start_date,
        (r.value->>'predictedArrivalDatetimeUtc')::TIMESTAMPTZ AS predicted_arrival_datetime_utc
    FROM logbook_reports r
    WHERE
        operation_datetime_utc >= :pno_emission_start_datetime_utc
        AND operation_datetime_utc <= :pno_emission_end_datetime_utc
        AND log_type = 'PNO'
        AND (NOT enriched OR :recompute_all)
)

-- Dates too far from the PNO emission date are aberrant (typos in the declaration) and
-- are ignored. This also keeps the dates within the range pandas can represent as
-- datetime64[ns] (years 1678 to 2262).
SELECT
    MIN(trip_start_date) FILTER (
        WHERE trip_start_date BETWEEN operation_datetime_utc - INTERVAL '6 months' AND operation_datetime_utc
    ) AS min_trip_start_date,
    MAX(predicted_arrival_datetime_utc) FILTER (
        WHERE predicted_arrival_datetime_utc BETWEEN operation_datetime_utc AND operation_datetime_utc + INTERVAL '1 month'
    ) AS max_predicted_arrival_datetime_utc
FROM pnos
