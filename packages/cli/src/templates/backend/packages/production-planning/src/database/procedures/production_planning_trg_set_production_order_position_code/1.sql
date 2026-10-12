-- @up
CREATE OR REPLACE TRIGGER trg_set_production_order_position_code
    BEFORE INSERT ON public.production_planning_production_order_position
    FOR EACH ROW
    EXECUTE FUNCTION set_production_order_position_code();

-- @down
DROP TRIGGER IF EXISTS trg_set_production_order_position_code ON public.production_planning_production_order_position;
