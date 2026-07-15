// F3 cutover (group 12.1) — the schema/relations assembly point that
// `DrizzleConfigModule.forRoot()` needs. Every per-BC `<bc>.relations.ts` is
// `@aurora-catalyst-generated`; this file is the ONE hand-written junction
// that merges them for the single @Global Drizzle connection.
//
// LOCATION (group 12.2): moved out of `@aurora/persistence/` into
// `@config/drizzle/` — see the co-located `aurora-drizzle-schema.ts` header
// for the HR-PORTS-001 rationale.
import { businessPartnerPortalSchema } from '@app/business-partner-portal/business-partner-portal.relations';
import { commonSchema } from '@app/common/common.relations';
import { dashboardSchema } from '@app/dashboard/dashboard.relations';
import { gapFinderSchema } from '@app/gap-finder/gap-finder.relations';
import { hubSchema } from '@app/hub/hub.relations';
import { iamSchema } from '@app/iam/iam.relations';
import { northwindSchema } from '@app/northwind/northwind.relations';
import { oAuthSchema } from '@app/o-auth/o-auth.relations';
import { partnerSchema } from '@app/partner/partner.relations';
import { productionPlanningSchema } from '@app/production-planning/production-planning.relations';
import { reportingSchema } from '@app/reporting/reporting.relations';
import { sapIntegrationSchema } from '@app/sap-integration/sap-integration.relations';
import { toolsSchema } from '@app/tools/tools.relations';

import { auroraDrizzleRelations, auroraDrizzleSchema } from './aurora-drizzle-schema';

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
    partnerSchema,
    gapFinderSchema,
    businessPartnerPortalSchema,
    productionPlanningSchema,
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

  // add-custom-fields (task 5.3 smoke) — iamTag opted into `hasCustomFields: true`
  // (cliter/iam/tag.aurora.yaml) and now carries a first-class `customFieldValues`
  // to-many relation, consumable by the Query DSL (`where: { customFieldValues: {...} }`,
  // `relations: { customFieldValues: true }`) exactly like any other generated relation.
  it('declares the customFieldValues relation on iamTag (add-custom-fields opt-in)', () => {
    const customFieldValuesRelation = auroraDrizzleRelations.iamTag.relations[
      'customFieldValues'
    ] as unknown as {
      targetTable: unknown;
      sourceTable: unknown;
    };

    expect(customFieldValuesRelation).toBeDefined();
    expect(customFieldValuesRelation.targetTable).toBe(auroraDrizzleSchema.iamTagCustomFieldValue);
    expect(customFieldValuesRelation.sourceTable).toBe(auroraDrizzleSchema.iamTag);
  });

  it('declares the inverse iamTagCustomFieldValue.tag relation', () => {
    const tagRelation = auroraDrizzleRelations.iamTagCustomFieldValue.relations[
      'tag'
    ] as unknown as {
      targetTable: unknown;
      sourceTable: unknown;
    };

    expect(tagRelation).toBeDefined();
    expect(tagRelation.targetTable).toBe(auroraDrizzleSchema.iamTag);
    expect(tagRelation.sourceTable).toBe(auroraDrizzleSchema.iamTagCustomFieldValue);
  });

  // Sibling aggregate that did NOT opt in (hasCustomFields absent) shows zero diff —
  // locks the spec's "no flag -> no change" contract.
  it('leaves a sibling non-opted-in iam aggregate (iamTenant) with no customFieldValues relation', () => {
    expect(
      (auroraDrizzleRelations.iamTenant.relations as Record<string, unknown>)['customFieldValues'],
    ).toBeUndefined();
  });

  it('does not silently drop a BC on relations merge (same key-count invariant)', () => {
    const relationsKeyCount = Object.keys(auroraDrizzleRelations).length;
    const schemaKeyCount = Object.keys(auroraDrizzleSchema).length;

    expect(relationsKeyCount).toBe(schemaKeyCount);
  });

  it('declares the CROSS-BC hubApp.application relation (hub -> o-auth) the per-BC files cannot express', () => {
    // `HubCreateAppHandler` hydrates with `relations: { application: true }`
    // (HubApp.applicationId -> OAuthApplication.id). The CLI-generated per-BC
    // `hub.relations.ts` declares `hubApp: {}` because the o-auth table is not
    // in the hub schema — cross-BC relations can ONLY live here, in the merged
    // assembly point. Under Sequelize this was covered by the kept-alive
    // cross-BC model associations; without this entry every eager-load of
    // `application` crashes in PgDialect.buildRelationalQuery with
    // "Cannot read properties of undefined (reading 'targetTable')".
    const applicationRelation = auroraDrizzleRelations.hubApp.relations[
      'application'
    ] as unknown as {
      targetTable: unknown;
      sourceTable: unknown;
    };

    expect(applicationRelation).toBeDefined();
    expect(applicationRelation.targetTable).toBe(auroraDrizzleSchema.oAuthApplication);
    expect(applicationRelation.sourceTable).toBe(auroraDrizzleSchema.hubApp);
  });

  it('keeps the per-BC hub relations intact when the cross-BC entry is merged in', () => {
    // The cross-BC merge must EXTEND hubApp's relations, never replace the
    // whole tablesConfig entry (hubAppAccount.app comes from hub.relations.ts).
    expect(auroraDrizzleRelations.hubApp.table).toBe(auroraDrizzleSchema.hubApp);
    expect(auroraDrizzleRelations.hubAppAccount.relations.app).toBeDefined();
  });

  it('declares the CROSS-BC reportingReportFavorite.account relation (reporting -> iam) the per-BC files cannot express', () => {
    // `cliter/reporting/report.aurora.yaml`'s `favorites` many-to-many declares the
    // pivot's `accountId` field with `relationship.aggregateName: IamAccount` and the
    // GraphQL type exposes `account: IamAccount` (reporting-report-favorite.graphql) —
    // any GraphQL selection of that field builds `constraint.include: [{ association:
    // 'account' }]`, which Drizzle resolves via `with: { account: true }`. Without this
    // entry that crashes in PgDialect.buildRelationalQuery with "Cannot read properties
    // of undefined (reading 'targetTable')", the same failure mode `hubApp.application`
    // guards against above.
    const accountRelation = auroraDrizzleRelations.reportingReportFavorite.relations[
      'account'
    ] as unknown as {
      targetTable: unknown;
      sourceTable: unknown;
    };

    expect(accountRelation).toBeDefined();
    expect(accountRelation.targetTable).toBe(auroraDrizzleSchema.iamAccount);
    expect(accountRelation.sourceTable).toBe(auroraDrizzleSchema.reportingReportFavorite);
  });

  it('keeps the per-BC reporting relations intact when the cross-BC entry is merged in', () => {
    // The cross-BC merge must EXTEND reportingReportFavorite's relations, never replace
    // the whole tablesConfig entry (the intra-BC `report` relation comes from
    // reporting.relations.ts).
    expect(auroraDrizzleRelations.reportingReportFavorite.table).toBe(
      auroraDrizzleSchema.reportingReportFavorite,
    );
    expect(auroraDrizzleRelations.reportingReportFavorite.relations.report).toBeDefined();
  });

  // Cross-BC relations the task-13 sweep missed. Each one is declared in its
  // aggregate's `*.aurora.yaml` AND exposed by the generated GraphQL type, so
  // any `relations: { <field>: true }` read (e.g. the frontend detail views)
  // crashes `assertKnownRelations` with "Unknown relation" without its entry.
  it.each([
    ['iamAccount', 'client', 'oAuthClient'],
    ['dashboardLayout', 'account', 'iamAccount'],
    ['dashboardLayout', 'role', 'iamRole'],
    ['oAuthCredential', 'account', 'iamAccount'],
    ['hubAppAccount', 'account', 'iamAccount'],
    ['reportingReport', 'favorites', 'iamAccount'],
    ['businessPartnerPortalBusinessPartner', 'tenant', 'iamTenant'],
    ['businessPartnerPortalPartnerContact', 'tenant', 'iamTenant'],
    ['businessPartnerPortalPartnerContact', 'account', 'iamAccount'],
    ['businessPartnerPortalSupplierDocument', 'tenant', 'iamTenant'],
    ['productionPlanningProductionOrderPositionEvent', 'account', 'iamAccount'],
    ['productionPlanningAccountProductionOrderPosition', 'account', 'iamAccount'],
    ['productionPlanningProductionOrderPosition', 'accounts', 'iamAccount'],
  ] as const)(
    'declares the CROSS-BC %s.%s relation targeting %s',
    (sourceKey, relationName, targetKey) => {
      const tableConfig = auroraDrizzleRelations[sourceKey] as unknown as {
        relations: Record<string, { targetTable: unknown; sourceTable: unknown }>;
      };
      const relation = tableConfig.relations[relationName];

      expect(relation).toBeDefined();
      expect(relation.targetTable).toBe(auroraDrizzleSchema[targetKey]);
      expect(relation.sourceTable).toBe(auroraDrizzleSchema[sourceKey]);
    },
  );

  it('keeps the per-BC relations intact on every newly deep-merged table', () => {
    // Same EXTEND-never-replace invariant as hubApp/reportingReportFavorite above.
    expect(auroraDrizzleRelations.iamAccount.table).toBe(auroraDrizzleSchema.iamAccount);
    expect(auroraDrizzleRelations.iamAccount.relations.roles).toBeDefined();
    expect(auroraDrizzleRelations.iamAccount.relations.tenants).toBeDefined();
    expect(auroraDrizzleRelations.iamAccount.relations.user).toBeDefined();
    expect(auroraDrizzleRelations.dashboardLayout.table).toBe(auroraDrizzleSchema.dashboardLayout);
    expect(auroraDrizzleRelations.dashboardLayout.relations.items).toBeDefined();
    expect(auroraDrizzleRelations.oAuthCredential.table).toBe(auroraDrizzleSchema.oAuthCredential);
    expect(auroraDrizzleRelations.hubAppAccount.table).toBe(auroraDrizzleSchema.hubAppAccount);
    expect(auroraDrizzleRelations.hubAppAccount.relations.app).toBeDefined();
    expect(auroraDrizzleRelations.reportingReport.table).toBe(auroraDrizzleSchema.reportingReport);
    expect(auroraDrizzleRelations.reportingReport.relations.category).toBeDefined();
  });
});
