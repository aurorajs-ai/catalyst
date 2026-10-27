ALTER TABLE "business_partner_portal_legal_entity" ADD COLUMN "mailbox_id" uuid;--> statement-breakpoint
ALTER TABLE "business_partner_portal_legal_entity" DROP COLUMN "mailbox_provider";--> statement-breakpoint
ALTER TABLE "business_partner_portal_legal_entity" DROP COLUMN "mailbox_address";--> statement-breakpoint
ALTER TABLE "business_partner_portal_legal_entity" DROP COLUMN "mailbox_credentials";--> statement-breakpoint
ALTER TABLE "business_partner_portal_legal_entity" DROP COLUMN "is_configuration_complete";--> statement-breakpoint
CREATE UNIQUE INDEX "bpp_legal_entity_mailbox_id" ON "business_partner_portal_legal_entity" ("mailbox_id");--> statement-breakpoint
ALTER TABLE "business_partner_portal_legal_entity" ADD CONSTRAINT "business_partner_portal_legal_entity_fWjMHSpQaoyY_fkey" FOREIGN KEY ("mailbox_id") REFERENCES "tools_mailbox"("id") ON DELETE RESTRICT;