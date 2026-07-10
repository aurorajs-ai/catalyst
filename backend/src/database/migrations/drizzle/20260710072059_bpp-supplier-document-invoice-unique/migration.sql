DROP INDEX "bpp_sup_doc_pur_inv_hdr_id";--> statement-breakpoint
DO $$
BEGIN
  -- Fail loud (do NOT auto-delete) if pre-existing data would make the unique
  -- index abort: this converts an opaque "duplicate key" error into an
  -- actionable message. Non-partial index covers ALL rows (incl. soft-deleted),
  -- so the check is not filtered by deleted_at.
  IF EXISTS (
    SELECT 1
    FROM "business_partner_portal_supplier_document"
    WHERE "purchase_invoice_header_id" IS NOT NULL
    GROUP BY "purchase_invoice_header_id"
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Cannot create unique index bpp_sup_doc_pur_inv_hdr_id: two or more supplier documents reference the same purchase_invoice_header_id. Deduplicate to at most one supplier-document per purchase invoice before applying this migration.';
  END IF;
END $$;--> statement-breakpoint
CREATE UNIQUE INDEX "bpp_sup_doc_pur_inv_hdr_id" ON "business_partner_portal_supplier_document" ("purchase_invoice_header_id");