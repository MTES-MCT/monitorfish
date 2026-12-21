CREATE TABLE public.layers_metabase_analytics (
    id integer PRIMARY KEY,
    topic VARCHAR,
    zone VARCHAR,
    geometry public.geometry(MultiPolygon, 4326)
);

CREATE INDEX ON public.layers_metabase_analytics USING GIST (geometry);
