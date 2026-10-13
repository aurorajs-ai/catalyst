-- A document with a purchase invoice belongs to the purchase-invoice module, whatever its status:
-- supplier-document is only the stage before the link. The extraction now writes LINKED + linked_at
-- together with the link (BR-BPP-SUPPLIER-DOCUMENT-018); this moves the documents linked before.
-- linked_at: the extraction wrote the link and processed_at in the same transaction, so
-- processed_at is the exact link moment; the COALESCE only covers rows where it is missing.
UPDATE "business_partner_portal_supplier_document"
SET "status" = 'LINKED',
    "linked_at" = COALESCE("linked_at", "processed_at", "updated_at", "created_at")
WHERE "purchase_invoice_header_id" IS NOT NULL;
