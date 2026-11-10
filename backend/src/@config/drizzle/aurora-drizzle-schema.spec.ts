// F3 cutover (group 12.1) — the schema/relations assembly point that
// `DrizzleConfigModule.forRoot()` needs. Every per-BC `<bc>.relations.ts` is
// `@aurora-catalyst-generated`; this file is the ONE hand-written junction
// that merges them for the single @Global Drizzle connection.
//
// LOCATION (group 12.2): moved out of `@aurora/persistence/` into
// `@config/drizzle/` — see the co-located `aurora-drizzle-schema.ts` header
// for the HR-PORTS-001 rationale.
//
// CROSS-BC PIN (`generate-cross-bc-drizzle-relations`, tasks.md 7.1): the
// `CROSS_BC_INVENTORY` table below and its two data-driven suites pin the
// cross-BC shape — entry count per table AND the union invariant — BEFORE
// the `crossBcRelations` block becomes generator-owned (task 7.3/7.4). They
// are written to hold UNCHANGED once that regeneration lands: the generator
// is expected to reproduce this exact same declared content from the same
// YAML inputs, not a different one. If a regen ever changes what these pin,
// that is a signal to look, not to update the pin to match.
//
// ONE deliberate exception, added after looking: regenerating `hub/app`
// (task 7.3) added `hubApp.accounts`, taking the inventory from 16 entries to
// 17 across the same 13 tables. It is not drift — it is the silent-column
// runtime failure T-4.1 measured. It was declared in `cliter/**` with no entry
// here, no human ever hand-wrote it, and the generator does. The pin was
// updated because the CORRECT content changed, and the union invariant is what
// caught it — exactly as intended.
import { automationRelations, automationSchema } from '@app/automation/automation.relations.js';
import {
  businessPartnerPortalRelations,
  businessPartnerPortalSchema,
} from '@app/business-partner-portal/business-partner-portal.relations.js';
import { commonSchema } from '@app/common/common.relations.js';
import { dashboardRelations, dashboardSchema } from '@app/dashboard/dashboard.relations.js';
import { fiscalRelations, fiscalSchema } from '@app/fiscal/fiscal.relations.js';
import { fixtureRelations, fixtureSchema } from '@app/fixture/fixture.relations.js';
import { hubRelations, hubSchema } from '@app/hub/hub.relations.js';
import { iamRelations, iamSchema } from '@app/iam/iam.relations.js';
import { northwindSchema } from '@app/northwind/northwind.relations.js';
import { oAuthRelations, oAuthSchema } from '@app/o-auth/o-auth.relations.js';
import {
  productionPlanningRelations,
  productionPlanningSchema,
} from '@app/production-planning/production-planning.relations.js';
import { queueManagerSchema } from '@app/queue-manager/queue-manager.relations.js';
import { reportingRelations, reportingSchema } from '@app/reporting/reporting.relations.js';
import { sapIntegrationSchema } from '@app/sap-integration/sap-integration.relations.js';
import { toolsSchema } from '@app/tools/tools.relations.js';

import { auroraDrizzleRelations, auroraDrizzleSchema } from './aurora-drizzle-schema.js';

/**
 * Canonical inventory of every declared cross-BC relation, measured against
 * `backend/src/@config/drizzle/aurora-drizzle-schema.ts`: **24 tables, 35
 * entries**.
 *
 * It started at 13 tables / 16 entries — the hand-written block before that
 * regeneration, matching the "16 resolve because someone remembered" figure
 * `proposal.md` measured in T-4.1. Both measurements are kept: the delta
 * between them IS the defect this change closes.
 *
 * `ownRelations` is the per-BC relations object (e.g. `hubRelations.hubApp`)
 * the cross-BC entries are merged INTO — used below to assert the union, not
 * just the cross-BC half.
 */
const CROSS_BC_INVENTORY: {
  crossBc: readonly { label: string; targetKey: keyof typeof auroraDrizzleSchema }[];
  ownRelations: { relations: Record<string, unknown> };
  tableKey: keyof typeof auroraDrizzleRelations;
}[] = [
  {
    crossBc: [
      { label: 'accounts', targetKey: 'iamAccount' },
      { label: 'application', targetKey: 'oAuthApplication' },
    ],
    ownRelations: hubRelations.hubApp,
    tableKey: 'hubApp',
  },
  {
    crossBc: [{ label: 'account', targetKey: 'iamAccount' }],
    ownRelations: hubRelations.hubAppAccount,
    tableKey: 'hubAppAccount',
  },
  {
    crossBc: [{ label: 'client', targetKey: 'oAuthClient' }],
    ownRelations: iamRelations.iamAccount,
    tableKey: 'iamAccount',
  },
  {
    crossBc: [
      { label: 'account', targetKey: 'iamAccount' },
      { label: 'role', targetKey: 'iamRole' },
    ],
    ownRelations: dashboardRelations.dashboardLayout,
    tableKey: 'dashboardLayout',
  },
  {
    crossBc: [
      { label: 'account', targetKey: 'iamAccount' },
      { label: 'impersonatorAccount', targetKey: 'iamAccount' },
    ],
    ownRelations: oAuthRelations.oAuthCredential,
    tableKey: 'oAuthCredential',
  },
  {
    crossBc: [{ label: 'favorites', targetKey: 'iamAccount' }],
    ownRelations: reportingRelations.reportingReport,
    tableKey: 'reportingReport',
  },
  {
    crossBc: [{ label: 'account', targetKey: 'iamAccount' }],
    ownRelations: reportingRelations.reportingReportFavorite,
    tableKey: 'reportingReportFavorite',
  },
  {
    crossBc: [
      { label: 'tenant', targetKey: 'iamTenant' },
      { label: 'purchasesFiscalPosition', targetKey: 'fiscalPosition' },
    ],
    ownRelations: businessPartnerPortalRelations.businessPartnerPortalBusinessPartner,
    tableKey: 'businessPartnerPortalBusinessPartner',
  },
  {
    crossBc: [
      { label: 'tenant', targetKey: 'iamTenant' },
      { label: 'account', targetKey: 'iamAccount' },
    ],
    ownRelations: businessPartnerPortalRelations.businessPartnerPortalPartnerContact,
    tableKey: 'businessPartnerPortalPartnerContact',
  },
  {
    crossBc: [
      { label: 'fiscalPosition', targetKey: 'fiscalPosition' },
      { label: 'state', targetKey: 'automationStateMachineState' },
      { label: 'erpStatus', targetKey: 'automationStateMachineState' },
      { label: 'stateHistories', targetKey: 'automationStateMachineHistory' },
    ],
    ownRelations: businessPartnerPortalRelations.businessPartnerPortalPurchaseInvoiceHeader,
    tableKey: 'businessPartnerPortalPurchaseInvoiceHeader',
  },
  {
    crossBc: [{ label: 'tenant', targetKey: 'iamTenant' }],
    ownRelations: businessPartnerPortalRelations.businessPartnerPortalSupplierDocument,
    tableKey: 'businessPartnerPortalSupplierDocument',
  },
  {
    crossBc: [{ label: 'account', targetKey: 'iamAccount' }],
    ownRelations: productionPlanningRelations.productionPlanningProductionOrderPositionEvent,
    tableKey: 'productionPlanningProductionOrderPositionEvent',
  },
  {
    crossBc: [{ label: 'account', targetKey: 'iamAccount' }],
    ownRelations: productionPlanningRelations.productionPlanningAccountProductionOrderPosition,
    tableKey: 'productionPlanningAccountProductionOrderPosition',
  },
  {
    crossBc: [{ label: 'accounts', targetKey: 'iamAccount' }],
    ownRelations: productionPlanningRelations.productionPlanningProductionOrderPosition,
    tableKey: 'productionPlanningProductionOrderPosition',
  },
  {
    crossBc: [
      { label: 'administrativeAreaLevel1', targetKey: 'commonAdministrativeAreaLevel1' },
      { label: 'administrativeAreaLevel2', targetKey: 'commonAdministrativeAreaLevel2' },
      { label: 'administrativeAreaLevel3', targetKey: 'commonAdministrativeAreaLevel3' },
      { label: 'country', targetKey: 'commonCountry' },
      { label: 'mailbox', targetKey: 'toolsMailbox' },
      { label: 'archiveFileStorage', targetKey: 'toolsFileStorage' },
    ],
    ownRelations: businessPartnerPortalRelations.businessPartnerPortalLegalEntity,
    tableKey: 'businessPartnerPortalLegalEntity',
  },
  {
    crossBc: [{ label: 'lang', targetKey: 'commonLang' }],
    ownRelations: businessPartnerPortalRelations.businessPartnerPortalLegalEntityContact,
    tableKey: 'businessPartnerPortalLegalEntityContact',
  },
  {
    crossBc: [
      { label: 'administrativeAreaLevel1', targetKey: 'commonAdministrativeAreaLevel1' },
      { label: 'country', targetKey: 'commonCountry' },
    ],
    ownRelations: fiscalRelations.fiscalTax,
    tableKey: 'fiscalTax',
  },
  {
    crossBc: [{ label: 'account', targetKey: 'iamAccount' }],
    ownRelations: automationRelations.automationStateMachineHistory,
    tableKey: 'automationStateMachineHistory',
  },
  {
    crossBc: [{ label: 'account', targetKey: 'iamAccount' }],
    ownRelations: businessPartnerPortalRelations.businessPartnerPortalPurchaseInvoiceTrace,
    tableKey: 'businessPartnerPortalPurchaseInvoiceTrace',
  },
  {
    crossBc: [{ label: 'roles', targetKey: 'iamRole' }],
    ownRelations: automationRelations.automationStateMachineTransition,
    tableKey: 'automationStateMachineTransition',
  },
  {
    crossBc: [{ label: 'role', targetKey: 'iamRole' }],
    ownRelations: automationRelations.automationStateMachineTransitionRole,
    tableKey: 'automationStateMachineTransitionRole',
  },
  {
    crossBc: [{ label: 'state', targetKey: 'automationStateMachineState' }],
    ownRelations: fixtureRelations.fixtureStatefulItem,
    tableKey: 'fixtureStatefulItem',
  },
  {
    crossBc: [{ label: 'tax', targetKey: 'fiscalTax' }],
    ownRelations: businessPartnerPortalRelations.businessPartnerPortalPurchaseInvoicePositionTax,
    tableKey: 'businessPartnerPortalPurchaseInvoicePositionTax',
  },
  {
    crossBc: [{ label: 'tax', targetKey: 'fiscalTax' }],
    ownRelations: businessPartnerPortalRelations.businessPartnerPortalPurchaseInvoiceTaxBreakdown,
    tableKey: 'businessPartnerPortalPurchaseInvoiceTaxBreakdown',
  },
];

describe('auroraDrizzleSchema / auroraDrizzleRelations', () => {
  const perBcSchemas: Record<string, unknown>[] = [
    commonSchema,
    toolsSchema,
    iamSchema,
    oAuthSchema,
    hubSchema,
    dashboardSchema,
    reportingSchema,
    northwindSchema,
    sapIntegrationSchema,
    businessPartnerPortalSchema,
    productionPlanningSchema,
    fixtureSchema,
    fiscalSchema,
    automationSchema,
    queueManagerSchema,
  ];

  it('merges every BC schema without key collisions', () => {
    const expectedKeyCount = perBcSchemas.reduce(
      (sum, schema) => sum + Object.keys(schema).length,
      0,
    );

    expect(Object.keys(auroraDrizzleSchema)).toHaveLength(expectedKeyCount);
  });

  it('preserves table object identity per BC (spread never clones/overwrites)', () => {
    for (const schema of perBcSchemas) {
      for (const [tableKey, table] of Object.entries(schema)) {
        expect(auroraDrizzleSchema[tableKey as keyof typeof auroraDrizzleSchema]).toBe(table);
      }
    }
  });

  it('merges relations across BCs, preserving each declared relation', () => {
    // iam: iamAccount -> roles/tenants/user (iam.relations.ts)
    expect(auroraDrizzleRelations.iamAccount.relations.roles).toBeDefined();
    expect(auroraDrizzleRelations.iamAccount.relations.user).toBeDefined();
    // hub: hubAppAccount -> app (hub.relations.ts)
    expect(auroraDrizzleRelations.hubAppAccount.relations.app).toBeDefined();
    // o-auth: oAuthApplicationClient carries relations too
    expect(auroraDrizzleRelations.oAuthApplicationClient.relations).toBeDefined();
  });

  it('does not silently drop a BC on relations merge (same key-count invariant)', () => {
    const relationsKeyCount = Object.keys(auroraDrizzleRelations).length;
    const schemaKeyCount = Object.keys(auroraDrizzleSchema).length;

    expect(relationsKeyCount).toBe(schemaKeyCount);
  });

  // Cross-BC relations the task-13 sweep missed, plus hubApp.application and
  // reportingReportFavorite.account (previously pinned by two separate,
  // ad-hoc tests — folded in here so there is ONE canonical inventory,
  // `CROSS_BC_INVENTORY` above, instead of two sources of truth that could
  // drift apart). Each one is declared in its aggregate's `*.module.yaml`
  // AND exposed by the generated GraphQL type, so any `relations: { <field>:
  // true }` read (e.g. the frontend detail views) crashes
  // `assertKnownRelations` with "Unknown relation" without its entry.
  it.each(
    CROSS_BC_INVENTORY.flatMap(({ crossBc, tableKey }) =>
      crossBc.map((entry) => [tableKey, entry.label, entry.targetKey] as const),
    ),
  )('declares the CROSS-BC %s.%s relation targeting %s', (tableKey, label, targetKey) => {
    const tableConfig = auroraDrizzleRelations[tableKey] as unknown as {
      relations: Record<string, { sourceTable: unknown; targetTable: unknown }>;
    };
    const relation = tableConfig.relations[label];

    expect(relation).toBeDefined();
    expect(relation.targetTable).toBe(auroraDrizzleSchema[targetKey]);
    expect(relation.sourceTable).toBe(auroraDrizzleSchema[tableKey]);
  });

  // 16 was T-4.1's measured figure — the entries that resolved because a
  // human had remembered to hand-write them. The other one, `hubApp.accounts`,
  // is the one nobody wrote and the generator now does; it closes the
  // silent-column failure T-4.1 measured. 17 -> 18 across 13 -> 14 tables adds
  // `businessPartnerPortalLegalEntity.country -> commonCountry`, generated
  // when legal-entity was first generated. 18 -> 21 adds
  // `administrativeAreaLevel1/2/3 -> commonAdministrativeAreaLevel1/2/3`, wired
  // once common/administrative-area-level-1/2/3 were generated (T-180) and
  // legal-entity's bare id columns were turned into real relationships. 21 ->
  // 22 across 14 -> 15 tables adds `fiscalTax.country -> commonCountry`
  // (add-fiscal-bounded-context). 22 -> 23, same 15 tables, adds
  // `fiscalTax.administrativeAreaLevel1 -> commonAdministrativeAreaLevel1`
  // (add-fiscal-bounded-context, owner-approved scope addition, design.md D10):
  // the optional tax territory for IGIC/IPSI/regional-VAT taxes that share
  // their country's code with the mainland. Both are declarative cross-BC
  // relations (HR-BRIDGES-002 exceptions E1/E2). 23 -> 25 across 15 -> 16
  // tables adds `businessPartnerPortalBusinessPartner.purchasesFiscalPosition
  // -> fiscalPosition` (T-210, declared in the YAML but never inventoried
  // here) and `businessPartnerPortalPurchaseInvoiceHeader.fiscalPosition ->
  // fiscalPosition` (T-125). 25 -> 27 across 16 -> 18 tables adds the state-machine
  // transition's `roles` many-to-many and its pivot's `role` (automation -> iam role,
  // add-configurable-state-machine). 27 -> 28 across 18 -> 19 tables adds
  // `fixtureStatefulItem.state -> automationStateMachineState`, the fixture consumer of the state
  // machine. 28 -> 29 across 19 -> 20 tables adds
  // `businessPartnerPortalPurchaseInvoicePositionTax.tax -> fiscalTax` (T-126, the optional
  // catalog match of a tax read on an invoice line). 29 -> 30 across 20 -> 21 tables adds
  // `businessPartnerPortalPurchaseInvoiceTaxBreakdown.tax -> fiscalTax` (T-127, the optional
  // catalog match of a row of the invoice tax table). 30 -> 31 across 21 -> 22 tables adds
  // `businessPartnerPortalLegalEntityContact.lang -> commonLang` (T-132, the language of a
  // notice recipient). 31 -> 32 across the same 22 tables adds
  // `businessPartnerPortalPurchaseInvoiceHeader.state -> automationStateMachineState`, the
  // header's adoption of the automation state machine. 32 -> 33 across the same 22 tables adds
  // `businessPartnerPortalPurchaseInvoiceHeader.stateHistories -> automationStateMachineHistory`
  // (T-144, the timeline of the invoice). 33 -> 35 across 22 -> 24 tables adds
  // `automationStateMachineHistory.account` and `businessPartnerPortalPurchaseInvoiceTrace.account`
  // -> `iamAccount` (T-242, the author of a timeline row; no foreign key). 35 -> 36 across the same
  // 24 tables adds `businessPartnerPortalLegalEntity.mailbox -> toolsMailbox` (the catalog mailbox
  // the legal entity reads, with a real foreign key). 36 -> 37 across the same 24 tables adds
  // `businessPartnerPortalLegalEntity.archiveFileStorage -> toolsFileStorage` (the file storage the
  // invoice archive writes to, with a real foreign key). 37 -> 38 across the same 24 tables adds
  // `businessPartnerPortalPurchaseInvoiceHeader.erpStatus -> automationStateMachineState` (T-369,
  // the accounting state reported by the ERP). The count is pinned so a
  // FURTHER change has to be deliberate, not so it can never move.
  it('pins the TOTAL cross-BC entry count at 38 across 24 tables', () => {
    expect(CROSS_BC_INVENTORY).toHaveLength(24);
    const totalEntries = CROSS_BC_INVENTORY.reduce((sum, { crossBc }) => sum + crossBc.length, 0);
    expect(totalEntries).toBe(38);
  });

  // The union invariant (design.md D2, spec.md "a module's own-BC entries
  // and its cross-BC entries do not overwrite each other"): for EVERY table
  // carrying a cross-BC entry, the merged relations object must contain the
  // COMPLETE union of its own-BC relations (by reference — never cloned or
  // replaced) AND its cross-BC ones, with NO extra or missing key. A "some
  // own relations survived" smoke check would miss a silently dropped own
  // relation or an accidental extra cross-BC entry; comparing the exact key
  // COUNT catches both.
  it.each(
    CROSS_BC_INVENTORY.map(
      ({ crossBc, ownRelations, tableKey }) => [tableKey, ownRelations, crossBc] as const,
    ),
  )(
    "keeps %s's own-BC relations intact (by reference) when its cross-BC entries are merged in",
    (tableKey, ownRelations, crossBc) => {
      const merged = (
        auroraDrizzleRelations[tableKey] as unknown as { relations: Record<string, unknown> }
      ).relations;

      for (const [ownLabel, ownRelation] of Object.entries(ownRelations.relations)) {
        expect(merged[ownLabel]).toBe(ownRelation);
      }

      expect(Object.keys(merged)).toHaveLength(
        Object.keys(ownRelations.relations).length + crossBc.length,
      );
    },
  );
});
