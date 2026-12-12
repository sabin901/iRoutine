BEGIN;
CREATE OR REPLACE FUNCTION public.get_week_start(input_date DATE)
RETURNS DATE LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT input_date - (EXTRACT(ISODOW FROM input_date)::INTEGER - 1);
$$;
ALTER FUNCTION public.handle_new_user() SET search_path = public;
COMMIT;
