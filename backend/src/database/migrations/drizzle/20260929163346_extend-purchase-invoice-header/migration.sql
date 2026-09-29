ALTER TABLE "business_partner_portal_purchase_invoice_header" ADD COLUMN "legal_entity_id" uuid;--> statement-breakpoint
ALTER TABLE "business_partner_portal_purchase_invoice_header" ADD COLUMN "fiscal_position_id" uuid;--> statement-breakpoint
ALTER TABLE "business_partner_portal_purchase_invoice_header" ADD COLUMN "supplier_legal_name" varchar(255);--> statement-breakpoint
ALTER TABLE "business_partner_portal_purchase_invoice_header" ADD COLUMN "supplier_tin" varchar(64);--> statement-breakpoint
ALTER TABLE "business_partner_portal_purchase_invoice_header" ADD COLUMN "supplier_address_line_1" varchar(255);--> statement-breakpoint
ALTER TABLE "business_partner_portal_purchase_invoice_header" ADD COLUMN "supplier_address_line_2" varchar(255);--> statement-breakpoint
ALTER TABLE "business_partner_portal_purchase_invoice_header" ADD COLUMN "supplier_city" varchar(128);--> statement-breakpoint
ALTER TABLE "business_partner_portal_purchase_invoice_header" ADD COLUMN "supplier_postal_code" varchar(64);--> statement-breakpoint
ALTER TABLE "business_partner_portal_purchase_invoice_header" ADD COLUMN "supplier_province" varchar(128);--> statement-breakpoint
ALTER TABLE "business_partner_portal_purchase_invoice_header" ADD COLUMN "supplier_country_code" char(2);--> statement-breakpoint
ALTER TABLE "business_partner_portal_purchase_invoice_header" ADD COLUMN "legal_entity_legal_name" varchar(255);--> statement-breakpoint
ALTER TABLE "business_partner_portal_purchase_invoice_header" ADD COLUMN "legal_entity_tin" varchar(64);--> statement-breakpoint
ALTER TABLE "business_partner_portal_purchase_invoice_header" ADD COLUMN "registration_date" date;--> statement-breakpoint
ALTER TABLE "business_partner_portal_purchase_invoice_header" ADD COLUMN "payment_method_label" varchar(128) NOT NULL;--> statement-breakpoint
ALTER TABLE "business_partner_portal_purchase_invoice_header" ADD COLUMN "payment_method_id" uuid;--> statement-breakpoint
ALTER TABLE "business_partner_portal_purchase_invoice_header" ADD COLUMN "meta" jsonb;--> statement-breakpoint
ALTER TABLE "business_partner_portal_purchase_invoice_header" DROP COLUMN "external_system_code";--> statement-breakpoint
ALTER TABLE "business_partner_portal_purchase_invoice_header" ALTER COLUMN "currency_code" DROP DEFAULT;--> statement-breakpoint
CREATE INDEX "bpp_pur_inv_hdr_legal_entity_id" ON "business_partner_portal_purchase_invoice_header" ("legal_entity_id");--> statement-breakpoint
CREATE INDEX "bpp_pur_inv_hdr_fiscal_position_id" ON "business_partner_portal_purchase_invoice_header" ("fiscal_position_id");--> statement-breakpoint
CREATE INDEX "bpp_pur_inv_hdr_payment_method_id" ON "business_partner_portal_purchase_invoice_header" ("payment_method_id");