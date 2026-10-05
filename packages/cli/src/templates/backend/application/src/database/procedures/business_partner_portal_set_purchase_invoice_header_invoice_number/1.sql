-- @up
CREATE OR REPLACE FUNCTION set_purchase_invoice_header_invoice_number()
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

    -- Get the year from the most recent generated number (format YYYY/NNNNNN). The regex keeps
    -- numbers in any other format (legacy or typed by hand) out of the ::SMALLINT cast: Postgres
    -- may evaluate the cast on rows the ORDER BY / LIMIT would have discarded.
    SELECT LEFT(invoice_number, 4)::SMALLINT INTO v_last_year
    FROM public.business_partner_portal_purchase_invoice_header
    WHERE deleted_at IS NULL
      AND invoice_number ~ '^[0-9]{4}/[0-9]+$'
    ORDER BY row_id DESC
    LIMIT 1;

    -- If it's a new year (or first record), reset the sequence
    IF v_last_year IS NULL OR v_last_year < v_current_year THEN
        PERFORM setval('public.purchase_invoice_header_counter_seq', 1, false);
    END IF;

    -- Get the next sequence value
    v_next_val := nextval('public.purchase_invoice_header_counter_seq');

    -- Set the invoice_number field with format YYYY/NNNNNN
    NEW.invoice_number := v_current_year::TEXT || '/' || LPAD(v_next_val::TEXT, 6, '0');

    RETURN NEW;
END;
$$;

-- @down
DROP FUNCTION IF EXISTS set_purchase_invoice_header_invoice_number();
