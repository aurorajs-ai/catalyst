-- @up
CREATE OR REPLACE TRIGGER trg_set_production_order_header_code
    BEFORE INSERT ON public.production_planning_production_order_header
    FOR EACH ROW
    EXECUTE FUNCTION set_production_order_header_code();

-- @down
DROP TRIGGER IF EXISTS trg_set_production_order_header_code ON public.production_planning_production_order_header;
