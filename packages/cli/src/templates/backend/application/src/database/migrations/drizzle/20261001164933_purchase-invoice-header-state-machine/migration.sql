DROP INDEX "bpp_pur_inv_hdr_status";--> statement-breakpoint
ALTER TABLE "business_partner_portal_purchase_invoice_header" ADD COLUMN "state_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "business_partner_portal_purchase_invoice_header" DROP COLUMN "status";