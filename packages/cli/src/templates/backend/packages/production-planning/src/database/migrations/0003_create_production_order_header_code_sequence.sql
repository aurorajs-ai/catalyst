-- @up
-- Counter consumed by the set_production_order_header_code() trigger function to
-- build the YYYY/NNNN code. It lives in a migration, not in the procedure that reads
-- it: the sequence holds STATE, so reinstalling or replacing the function must never
-- reset the counter.
CREATE SEQUENCE IF NOT EXISTS public.production_order_header_counter_seq;

-- Align the counter with the codes already stored for the current year. A fresh
-- sequence starts at 1, so on a database that already holds YYYY/NNNN codes the first
-- generated code would repeat an existing one and the unique index on `code` would
-- reject the insert. Rows whose code is NULL are ignored: LIKE yields NULL for them.
SELECT setval(
    'public.production_order_header_counter_seq',
    COALESCE(MAX(SUBSTRING(code FROM 6)::BIGINT), 0) + 1,
    false
)
FROM public.production_planning_production_order_header
WHERE deleted_at IS NULL
  AND code LIKE ((EXTRACT(YEAR FROM CURRENT_DATE)::TEXT) || '/%');

-- @down
DROP SEQUENCE IF EXISTS public.production_order_header_counter_seq;
