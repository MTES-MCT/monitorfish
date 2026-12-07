-- Fishing licences ("licences globales") published on Légipêche and loaded by the pipeline flow `fishing_licences`.
-- Values that cannot be parsed (dates, registration numbers) are stored as NULL and reported by email by the flow.
CREATE TABLE public.fishing_licences (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    facade public.facade NOT NULL,
    vessel_name VARCHAR,
    maritime_district VARCHAR,
    registration_number VARCHAR(6),
    licence_type VARCHAR,
    zone VARCHAR,
    additional_information VARCHAR,
    start_date DATE,
    end_date DATE,
    issue_date DATE,
    authority VARCHAR
);

CREATE INDEX fishing_licences_registration_number_idx ON public.fishing_licences (registration_number);
CREATE INDEX fishing_licences_facade_idx ON public.fishing_licences (facade);

COMMENT ON TABLE public.fishing_licences IS 'Fishing licences published on Légipêche (one row per line of the GL_* tabs)';
COMMENT ON COLUMN public.fishing_licences.facade IS 'Facade, from the name of the source tab without its `GL_` prefix (MEMN, NAMO, SA, MED)';
COMMENT ON COLUMN public.fishing_licences.maritime_district IS 'Quartier maritime (`QM` column)';
COMMENT ON COLUMN public.fishing_licences.start_date IS 'Bare years are parsed as 1st January, campaigns (`2026/2027`) start on 1st January of their first year';
COMMENT ON COLUMN public.fishing_licences.end_date IS 'Bare years are parsed as 31st December, campaigns (`2026/2027`) end on 31st December of their last year';
COMMENT ON COLUMN public.fishing_licences.registration_number IS 'Vessel registration number (`IMMAT` column), 6 digits';
