-- @up
CREATE OR REPLACE TRIGGER trg_set_purchase_invoice_header_invoice_number
    BEFORE INSERT ON public.business_partner_portal_purchase_invoice_header
    FOR EACH ROW
    EXECUTE FUNCTION set_purchase_invoice_header_invoice_number();

-- @down
DROP TRIGGER IF EXISTS trg_set_purchase_invoice_header_invoice_number ON public.business_partner_portal_purchase_invoice_header;
