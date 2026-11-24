/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

export const businessPartnerPortalBusinessPartnerLegalEntityTable = pgTable(
  'business_partner_portal_business_partner_legal_entity',
  {
    businessPartnerId: uuid('business_partner_id').notNull(),
    legalEntityId: uuid('legal_entity_id').notNull(),
  },
  (table) => [primaryKey({ columns: [table.businessPartnerId, table.legalEntityId] })],
);
