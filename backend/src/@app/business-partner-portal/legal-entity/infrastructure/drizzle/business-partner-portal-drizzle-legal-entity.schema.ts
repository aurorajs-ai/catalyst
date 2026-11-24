/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import { toolsFileStorageTable } from '@app/tools/file-storage/infrastructure/drizzle/tools-drizzle-file-storage.schema.js';
import { toolsMailboxTable } from '@app/tools/mailbox/infrastructure/drizzle/tools-drizzle-mailbox.schema.js';
import {
  bigint,
  boolean,
  index,
  jsonb,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const businessPartnerPortalLegalEntityTable = pgTable(
  'business_partner_portal_legal_entity',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    code: varchar('code', { length: 64 }).notNull(),
    externalId: varchar('external_id', { length: 64 }),
    name: varchar('name', { length: 128 }).notNull(),
    legalName: varchar('legal_name', { length: 255 }),
    tin: varchar('tin', { length: 64 }).notNull(),
    registrationNumber: varchar('registration_number', { length: 64 }),
    addressLine1: varchar('address_line_1', { length: 255 }),
    addressLine2: varchar('address_line_2', { length: 255 }),
    city: varchar('city', { length: 128 }),
    postalCode: varchar('postal_code', { length: 64 }),
    countryId: uuid('country_id').notNull(),
    administrativeAreaLevel1Id: uuid('administrative_area_level_1_id'),
    administrativeAreaLevel2Id: uuid('administrative_area_level_2_id'),
    administrativeAreaLevel3Id: uuid('administrative_area_level_3_id'),
    mailboxId: uuid('mailbox_id').references(() => toolsMailboxTable.id, { onDelete: 'restrict' }),
    archiveFileStorageId: uuid('archive_file_storage_id').references(
      () => toolsFileStorageTable.id,
      { onDelete: 'restrict' },
    ),
    sendWithUnmatchedTaxes: boolean('send_with_unmatched_taxes').notNull().default(false),
    sendWithAmbiguousTaxes: boolean('send_with_ambiguous_taxes').notNull().default(false),
    rowAmountTolerance: numeric('row_amount_tolerance', { precision: 12, scale: 2 })
      .notNull()
      .default('0.02'),
    totalAmountTolerance: numeric('total_amount_tolerance', { precision: 12, scale: 2 })
      .notNull()
      .default('0.1'),
    isActive: boolean('is_active').notNull().default(true),
    meta: jsonb('meta'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('bpp_legal_entity_row_id').on(table.rowId),
    uniqueIndex('bpp_legal_entity_code').on(table.code),
    index('bpp_legal_entity_external_id').on(table.externalId),
    index('bpp_legal_entity_name').on(table.name),
    index('bpp_legal_entity_tin').on(table.tin),
    index('bpp_legal_entity_country_id').on(table.countryId),
    index('bpp_legal_entity_admin_area_lvl_1_id').on(table.administrativeAreaLevel1Id),
    index('bpp_legal_entity_admin_area_lvl_2_id').on(table.administrativeAreaLevel2Id),
    index('bpp_legal_entity_admin_area_lvl_3_id').on(table.administrativeAreaLevel3Id),
    uniqueIndex('bpp_legal_entity_mailbox_id').on(table.mailboxId),
  ],
);
