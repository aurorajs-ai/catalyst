ALTER TABLE "business_partner_portal_purchase_invoice_header" ADD COLUMN "doubt_accepted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "business_partner_portal_purchase_invoice_header" DROP COLUMN "discount_amount";--> statement-breakpoint
ALTER TABLE "business_partner_portal_supplier_document" DROP COLUMN "ocr_confidence_score";