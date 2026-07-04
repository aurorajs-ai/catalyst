/**
 * F3 cutover (group 12.1) — the schema/relations assembly point that feeds
 * `DrizzleConfigModule.forRoot({ schema, relations })`, forwarded by
 * `CoreModule.forRoot()` (`@aurora/core.module.ts`).
 *
 * `ICriteria` is bound `@Global` (see `criteria-config.module.ts`): ONE
 * Drizzle engine serves the whole app, so it needs ONE merged schema and ONE
 * merged relations config, assembled from every BC's `@aurora-catalyst-generated`
 * `<bc>.relations.ts` (regenerated per-BC in groups 2-10).
 *
 * Merge strategy: a plain object spread. Every per-BC schema/relations key is
 * BC-prefixed by the CLI (`iamAccount`, `oAuthCredential`, `hubApp`, ...), so
 * collisions across BCs are not expected — `aurora-drizzle-schema.spec.ts`
 * pins the key-count invariant so a future collision fails loudly (silently
 * dropped table) instead of silently.
 *
 * `queue-manager` has no aggregate modules (task 10.3) — nothing to merge.
 *
 * LOCATION (group 12.2, HR-PORTS-001 fix — decisión del usuario 2026-07-04):
 * lives in `@config/`, NOT `@aurora/`. This file imports from all 9 BCs
 * (`@app/**`) — inside `@aurora/**` that would be exactly the upward
 * inversion HR-PORTS-001 forbids (`@aurora → @app`), and would break the
 * doctrine that `@aurora` must be wholesale-replaceable (delete & paste) with
 * ZERO app-specific knowledge. `@config/` is app territory — same tier as
 * `app.module.ts` — and already hosts other cross-cutting DI wiring
 * (`@config/mailer`, `@config/bullmq`). `app.module.ts` imports this file and
 * passes `{ schema, relations }` into `CoreModule.forRoot()`; `@aurora/`
 * itself only ever sees the opaque `DrizzleConfigModuleOptions` shape.
 */
import { dashboardRelations, dashboardSchema } from '@app/dashboard/dashboard.relations';
import { hubRelations, hubSchema } from '@app/hub/hub.relations';
import { iamRelations, iamSchema } from '@app/iam/iam.relations';
import { northwindRelations, northwindSchema } from '@app/northwind/northwind.relations';
import { oAuthRelations, oAuthSchema } from '@app/o-auth/o-auth.relations';
import { partnerRelations, partnerSchema } from '@app/partner/partner.relations';
import { reportingRelations, reportingSchema } from '@app/reporting/reporting.relations';
import {
  sapIntegrationRelations,
  sapIntegrationSchema,
} from '@app/sap-integration/sap-integration.relations';
import { toolsRelations, toolsSchema } from '@app/tools/tools.relations';
import { defineRelationsPart } from 'drizzle-orm';

export const auroraDrizzleSchema = {
  ...toolsSchema,
  ...iamSchema,
  ...oAuthSchema,
  ...hubSchema,
  ...dashboardSchema,
  ...reportingSchema,
  ...northwindSchema,
  ...sapIntegrationSchema,
  ...partnerSchema,
};

/**
 * CROSS-BC relations — hand-written, and they can ONLY live here: the
 * CLI-generated per-BC `<bc>.relations.ts` files each call `defineRelations`
 * over their OWN schema, so a relation whose target table belongs to another
 * BC is inexpressible there. Under Sequelize these were covered by the
 * kept-alive cross-BC model associations; the Drizzle engine needs them
 * declared against the MERGED schema instead. Missing entries crash every
 * eager-load of that relation in `PgDialect.buildRelationalQuery` with
 * "Cannot read properties of undefined (reading 'targetTable')".
 *
 * Current inventory (task 13 sweep, + F3 fix-up):
 *  - `hubApp.application` — HubCreateAppHandler's hydration read,
 *    `relations: { application: true }`.
 *  - `reportingReportFavorite.account` — the GraphQL type exposes
 *    `account: IamAccount` (reporting-report-favorite.graphql, mirroring the
 *    `account` field the FieldSchema declares from
 *    `cliter/reporting/report.aurora.yaml`'s `favorites` many-to-many pivot).
 *    Any GraphQL selection of that field builds `constraint.include: [{
 *    association: 'account' }]`; without this entry it crashes the same way
 *    `hubApp.application` would.
 */
const crossBcRelations = defineRelationsPart(auroraDrizzleSchema, (r) => ({
  hubApp: {
    application: r.one.oAuthApplication({
      from: r.hubApp.applicationId,
      to: r.oAuthApplication.id,
    }),
  },
  reportingReportFavorite: {
    account: r.one.iamAccount({
      from: r.reportingReportFavorite.accountId,
      to: r.iamAccount.id,
    }),
  },
}));

export const auroraDrizzleRelations = {
  ...toolsRelations,
  ...iamRelations,
  ...oAuthRelations,
  ...hubRelations,
  ...dashboardRelations,
  ...reportingRelations,
  ...northwindRelations,
  ...sapIntegrationRelations,
  ...partnerRelations,
  // Deep-merge the cross-BC entries: EXTEND the per-BC relations map, never
  // replace the whole tablesConfig entry (hubApp keeps its per-BC relations).
  hubApp: {
    ...hubRelations.hubApp,
    relations: {
      ...hubRelations.hubApp.relations,
      ...crossBcRelations.hubApp.relations,
    },
  },
  reportingReportFavorite: {
    ...reportingRelations.reportingReportFavorite,
    relations: {
      ...reportingRelations.reportingReportFavorite.relations,
      ...crossBcRelations.reportingReportFavorite.relations,
    },
  },
};
