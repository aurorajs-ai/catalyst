ALTER TABLE "business_partner_portal_purchase_invoice_header" ADD COLUMN "is_doubt_resolved" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "business_partner_portal_purchase_invoice_header" DROP COLUMN "discount_amount";--> statement-breakpoint
ALTER TABLE "business_partner_portal_supplier_document" DROP COLUMN "ocr_confidence_score";