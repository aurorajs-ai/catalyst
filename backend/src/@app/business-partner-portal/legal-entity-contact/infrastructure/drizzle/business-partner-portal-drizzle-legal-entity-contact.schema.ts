/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import {
  bigint,
  boolean,
  index,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const businessPartnerPortalLegalEntityContactTable = pgTable(
  'business_partner_portal_legal_entity_contact',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    legalEntityId: uuid('legal_entity_id').notNull(),
    name: varchar('name', { length: 128 }).notNull(),
    email: varchar('email', { length: 128 }).notNull(),
    langId: uuid('lang_id'),
    notificationTypes: varchar('notification_types').array(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('bpp_legal_entity_contact_row_id').on(table.rowId),
    index('bpp_legal_entity_contact_legal_entity_id').on(table.legalEntityId),
    index('bpp_legal_entity_contact_email').on(table.email),
  ],
);
