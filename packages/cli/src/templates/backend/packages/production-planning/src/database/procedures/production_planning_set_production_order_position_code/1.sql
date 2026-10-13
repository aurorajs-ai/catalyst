-- @up
CREATE OR REPLACE FUNCTION set_production_order_position_code()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_header_code VARCHAR(36);
    v_position_count INT;
BEGIN
    -- Get the parent header's code
    SELECT code INTO v_header_code
    FROM public.production_planning_production_order_header
    WHERE id = NEW.production_order_header_id;

    IF v_header_code IS NULL THEN
        RAISE EXCEPTION 'Production order header not found or has no code for id %', NEW.production_order_header_id;
    END IF;

    -- Count existing active positions for this header
    SELECT COUNT(*) INTO v_position_count
    FROM public.production_planning_production_order_position
    WHERE production_order_header_id = NEW.production_order_header_id
      AND deleted_at IS NULL;

    -- Set the code field with format [header_code]/[position_number]
    NEW.code := v_header_code || '/' || (v_position_count + 1)::TEXT;

    RETURN NEW;
END;
$$;

-- @down
DROP FUNCTION IF EXISTS set_production_order_position_code();
