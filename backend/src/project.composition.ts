/**
 * The developer-owned composition file of the backend: the ONE place where this project registers
 * its own wiring. Generated composition files (`app.module.ts`, `bridges.module.ts`,
 * `aurora-drizzle-schema.ts`, `aurora-field-schemas.ts`) import these exports and spread them after
 * the entries of the installed packages, so an install never rewrites what you put here.
 *
 * Belongs here: the modules of your bounded contexts, their Drizzle schema and relations (their
 * cross-bounded-context relations included), their aggregate field schemas and the bridge
 * providers they need. `catalyst generate` registers your modules here.
 * Does NOT belong here: anything owned by a package (`catalyst add` registers it for you).
 */
import { AuditingModule } from '@api/auditing/auditing.module.js';
import { FixtureModule } from '@api/fixture/fixture.module.js';
import { NorthwindModule } from '@api/northwind/northwind.module.js';
import { auditingRelations, auditingSchema } from '@app/auditing/auditing.relations.js';
import { AuditingDataChangeFieldSchema } from '@app/auditing/data-change/domain/index.js';
import { automationSchema } from '@app/automation/automation.relations.js';
import {
  FixtureCustomFieldChildCustomFieldValueFieldSchema,
  FixtureCustomFieldChildFieldSchema,
} from '@app/fixture/custom-field-child/domain/index.js';
import {
  FixtureCustomFieldParentCustomFieldValueFieldSchema,
  FixtureCustomFieldParentFieldSchema,
} from '@app/fixture/custom-field-parent/domain/index.js';
import { fixtureRelations, fixtureSchema } from '@app/fixture/fixture.relations.js';
import { FixtureLargeCatalogItemFieldSchema } from '@app/fixture/large-catalog-item/domain/index.js';
import { FixtureRelationHostDialogAsyncMultipleItemFieldSchema } from '@app/fixture/relation-host-dialog-async-multiple-item/domain/index.js';
import { FixtureRelationHostDialogMultipleSearchItemFieldSchema } from '@app/fixture/relation-host-dialog-multiple-search-item/domain/index.js';
import { FixtureRelationHostDialogMultipleSelectItemFieldSchema } from '@app/fixture/relation-host-dialog-multiple-select-item/domain/index.js';
import { FixtureRelationHostDialogFieldSchema } from '@app/fixture/relation-host-dialog/domain/index.js';
import { FixtureRelationHostViewAsyncMultipleItemFieldSchema } from '@app/fixture/relation-host-view-async-multiple-item/domain/index.js';
import { FixtureRelationHostViewGridMultipleItemFieldSchema } from '@app/fixture/relation-host-view-grid-multiple-item/domain/index.js';
import { FixtureRelationHostViewMultipleSearchItemFieldSchema } from '@app/fixture/relation-host-view-multiple-search-item/domain/index.js';
import { FixtureRelationHostViewMultipleSelectItemFieldSchema } from '@app/fixture/relation-host-view-multiple-select-item/domain/index.js';
import { FixtureRelationHostViewFieldSchema } from '@app/fixture/relation-host-view/domain/index.js';
import { FixtureSmallCatalogItemFieldSchema } from '@app/fixture/small-catalog-item/domain/index.js';
import {
  FixtureStatefulItemFieldSchema,
  FixtureStatefulItemMcpModule,
} from '@app/fixture/stateful-item/domain/index.js';
import { northwindRelations, northwindSchema } from '@app/northwind/northwind.relations.js';
import { NorthwindShipmentFieldSchema } from '@app/northwind/shipment/domain/index.js';
import { AuditingWriter, type FieldSchema } from '@aurorajs.dev/core-back';
import { auditingDataChangeWriterBridge } from '@bridges/providers/auditing-data-change-writer.bridge.js';
import type { ModuleMetadata } from '@nestjs/common';
import { defineRelationsPart } from 'drizzle-orm';

/** Modules spread last into `AppModule.imports`. */
export const projectModules: NonNullable<ModuleMetadata['imports']> = [
  FixtureModule,
  NorthwindModule,
  AuditingModule,
];

/** Drizzle tables of your bounded contexts, spread last into `auroraDrizzleSchema`. */
export const projectDrizzleSchema = {
  ...fixtureSchema,
  ...northwindSchema,
  ...auditingSchema,
};

/**
 * Cross-bounded-context relations of your modules, merged into `projectDrizzleRelations` below. The
 * schema holds your tables plus those of every bounded context they point to (HR-BRIDGES-004).
 */
const projectCrossBcRelations = defineRelationsPart(
  { ...projectDrizzleSchema, ...automationSchema },
  (r) => ({
    fixtureStatefulItem: {
      state: r.one.automationStateMachineState({
        from: r.fixtureStatefulItem.stateId,
        to: r.automationStateMachineState.id,
      }),
    },
  }),
);

/** Drizzle relations of your bounded contexts, spread last into `auroraDrizzleRelations`. */
export const projectDrizzleRelations = {
  ...fixtureRelations,
  ...northwindRelations,
  fixtureStatefulItem: {
    ...fixtureRelations.fixtureStatefulItem,
    relations: {
      ...fixtureRelations.fixtureStatefulItem.relations,
      ...projectCrossBcRelations.fixtureStatefulItem.relations,
    },
  },
  ...auditingRelations,
};

/** Field schemas by aggregate name, spread last into `auroraFieldSchemas`. */
export const projectFieldSchemas: Record<string, FieldSchema[]> = {
  FixtureCustomFieldChild: FixtureCustomFieldChildFieldSchema,
  FixtureCustomFieldChildCustomFieldValue: FixtureCustomFieldChildCustomFieldValueFieldSchema,
  FixtureCustomFieldParent: FixtureCustomFieldParentFieldSchema,
  FixtureCustomFieldParentCustomFieldValue: FixtureCustomFieldParentCustomFieldValueFieldSchema,
  FixtureStatefulItem: FixtureStatefulItemFieldSchema,
  NorthwindShipment: NorthwindShipmentFieldSchema,
  FixtureSmallCatalogItem: FixtureSmallCatalogItemFieldSchema,
  FixtureLargeCatalogItem: FixtureLargeCatalogItemFieldSchema,
  FixtureRelationHostView: FixtureRelationHostViewFieldSchema,
  FixtureRelationHostViewMultipleSelectItem: FixtureRelationHostViewMultipleSelectItemFieldSchema,
  FixtureRelationHostViewMultipleSearchItem: FixtureRelationHostViewMultipleSearchItemFieldSchema,
  FixtureRelationHostViewAsyncMultipleItem: FixtureRelationHostViewAsyncMultipleItemFieldSchema,
  FixtureRelationHostViewGridMultipleItem: FixtureRelationHostViewGridMultipleItemFieldSchema,
  FixtureRelationHostDialog: FixtureRelationHostDialogFieldSchema,
  FixtureRelationHostDialogMultipleSelectItem:
    FixtureRelationHostDialogMultipleSelectItemFieldSchema,
  FixtureRelationHostDialogMultipleSearchItem:
    FixtureRelationHostDialogMultipleSearchItemFieldSchema,
  FixtureRelationHostDialogAsyncMultipleItem: FixtureRelationHostDialogAsyncMultipleItemFieldSchema,
  AuditingDataChange: AuditingDataChangeFieldSchema,
};

/**
 * MCP module entries (`hasMcp: true`) of your modules, spread last into `auroraMcpModules`.
 * `catalyst generate` registers and removes them.
 */
export const projectMcpModules: Array<
  Record<'aggregateName' | 'description' | 'id' | 'paginateOperation' | 'permission', string>
> = [FixtureStatefulItemMcpModule];

/** Entries spread last into the matching array of `BridgesModule`. */
export const projectBridges: Required<Pick<ModuleMetadata, 'imports' | 'providers' | 'exports'>> = {
  imports: [AuditingModule],
  providers: [auditingDataChangeWriterBridge],
  exports: [AuditingWriter],
};
