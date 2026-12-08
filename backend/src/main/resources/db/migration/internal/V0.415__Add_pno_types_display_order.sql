ALTER TABLE public.pno_types
    ADD COLUMN IF NOT EXISTS display_order INTEGER;

COMMENT ON COLUMN public.pno_types.display_order IS 'Position of the type in the prior notification "Critères réglementaires" filter (ascending, NULLs last)';
