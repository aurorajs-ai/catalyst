-- @up
-- Counter consumed by the set_purchase_invoice_header_invoice_number() trigger function to
-- build the YYYY/NNNNNN invoice number. It lives in a migration, not in the procedure that reads
-- it: the sequence holds STATE, so reinstalling or replacing the function must never
-- reset the counter.
CREATE SEQUENCE IF NOT EXISTS public.purchase_invoice_header_counter_seq;

-- Align the counter with the numbers already stored for the current year. A fresh
-- sequence starts at 1, so on a database that already holds YYYY/NNNNNN numbers the first
-- generated number would repeat an existing one and the unique index on `invoice_number` would
-- reject the insert. Numbers in any other format (legacy or typed by hand) are ignored by the regex.
SELECT setval(
    'public.purchase_invoice_header_counter_seq',
    COALESCE(MAX(SUBSTRING(invoice_number FROM 6)::BIGINT), 0) + 1,
    false
)
FROM public.business_partner_portal_purchase_invoice_header
WHERE deleted_at IS NULL
  AND invoice_number ~ ('^' || EXTRACT(YEAR FROM CURRENT_DATE)::TEXT || '/[0-9]+$');

-- @down
DROP SEQUENCE IF EXISTS public.purchase_invoice_header_counter_seq;
