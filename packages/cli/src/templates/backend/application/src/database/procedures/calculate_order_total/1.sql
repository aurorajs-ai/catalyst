-- @up
CREATE OR REPLACE FUNCTION calculate_order_total(p_order_id UUID)
RETURNS numeric AS $$
DECLARE
    v_total numeric := 0;
BEGIN
    SELECT COALESCE(SUM(unit_price * quantity), 0)
    INTO v_total
    FROM order_lines
    WHERE order_id = p_order_id
      AND deleted_at IS NULL;

    RETURN v_total;
END;
$$ LANGUAGE plpgsql;

-- @down
DROP FUNCTION IF EXISTS calculate_order_total(UUID);
