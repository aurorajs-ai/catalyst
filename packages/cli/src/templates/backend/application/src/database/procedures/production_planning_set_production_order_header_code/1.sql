-- @up
CREATE OR REPLACE FUNCTION set_production_order_header_code()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_current_year SMALLINT;
    v_last_year SMALLINT;
    v_next_val BIGINT;
BEGIN
    -- Get current year
    v_current_year := EXTRACT(YEAR FROM CURRENT_DATE)::SMALLINT;

    -- Get the year from the most recent record's code (format YYYY/NNNN)
    SELECT LEFT(code, 4)::SMALLINT INTO v_last_year
    FROM public.production_planning_production_order_header
    WHERE deleted_at IS NULL
      AND code IS NOT NULL
    ORDER BY row_id DESC
    LIMIT 1;

    -- If it's a new year (or first record), reset the sequence
    IF v_last_year IS NULL OR v_last_year < v_current_year THEN
        PERFORM setval('public.production_order_header_counter_seq', 1, false);
    END IF;

    -- Get the next sequence value
    v_next_val := nextval('public.production_order_header_counter_seq');

    -- Set the code field with format YYYY/NNNN
    NEW.code := v_current_year::TEXT || '/' || LPAD(v_next_val::TEXT, 4, '0');

    RETURN NEW;
END;
$$;

-- @down?
DROP FUNCTION IF EXISTS set_production_order_header_code();
