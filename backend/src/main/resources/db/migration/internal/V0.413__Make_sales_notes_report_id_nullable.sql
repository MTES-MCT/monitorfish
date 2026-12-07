-- DEL (and RET) messages do not have a report_id, as in `logbook_reports`
ALTER TABLE public.sales_notes ALTER COLUMN report_id DROP NOT NULL;
