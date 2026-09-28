/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

export const businessPartnerPortalTaxFiscalPositionTable = pgTable(
  'business_partner_portal_tax_fiscal_position',
  {
    taxId: uuid('tax_id').notNull(),
    fiscalPositionId: uuid('fiscal_position_id').notNull(),
  },
  (table) => [primaryKey({ columns: [table.taxId, table.fiscalPositionId] })],
);
