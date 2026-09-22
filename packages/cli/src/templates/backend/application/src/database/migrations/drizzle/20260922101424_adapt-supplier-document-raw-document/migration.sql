ALTER TABLE "business_partner_portal_supplier_document" ADD COLUMN "legal_entity_id" uuid;--> statement-breakpoint
ALTER TABLE "business_partner_portal_supplier_document" ADD COLUMN "reception_channel" varchar NOT NULL;--> statement-breakpoint
ALTER TABLE "business_partner_portal_supplier_document" ALTER COLUMN "tenant_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "business_partner_portal_supplier_document" ALTER COLUMN "business_partner_id" DROP NOT NULL;--> statement-breakpoint
CREATE INDEX "bpp_sup_doc_legal_entity_id" ON "business_partner_portal_supplier_document" ("legal_entity_id");--> statement-breakpoint
CREATE INDEX "bpp_sup_doc_reception_channel" ON "business_partner_portal_supplier_document" ("reception_channel");