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

-- Dates too far from the PNO emission date are aberrant (typos in the declaration).
-- Rather than ignoring them, which could leave no date at all and make the caller skip
-- PNOs that need enriching, they are clamped to a window around the PNO emission date
-- (trip start: 6 months before to the emission date, predicted arrival: emission date to
-- 1 month after). Missing dates default to the emission date. This also keeps the dates
-- within the range pandas can represent as datetime64[ns] (years 1678 to 2262).
SELECT
    MIN(
        LEAST(
            GREATEST(
                COALESCE(trip_start_date, operation_datetime_utc),
                operation_datetime_utc - INTERVAL '6 months'
            ),
            operation_datetime_utc
        )
    ) AS min_trip_start_date,
    MAX(
        LEAST(
            GREATEST(
                COALESCE(predicted_arrival_datetime_utc, operation_datetime_utc),
                operation_datetime_utc
            ),
            operation_datetime_utc + INTERVAL '1 month'
        )
    ) AS max_predicted_arrival_datetime_utc
FROM pnos
