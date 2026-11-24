/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

export const fiscalTaxPositionTable = pgTable(
  'fiscal_tax_position',
  {
    taxId: uuid('tax_id').notNull(),
    positionId: uuid('position_id').notNull(),
  },
  (table) => [primaryKey({ columns: [table.taxId, table.positionId] })],
);
