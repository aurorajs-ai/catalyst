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
import { billerRelations, billerSchema } from '@app/biller/biller.relations';
import {
  businessPartnerPortalRelations,
  businessPartnerPortalSchema,
} from '@app/business-partner-portal/business-partner-portal.relations';
import { commonRelations, commonSchema } from '@app/common/common.relations';
import { dashboardRelations, dashboardSchema } from '@app/dashboard/dashboard.relations';
import { hubRelations, hubSchema } from '@app/hub/hub.relations';
import { iamRelations, iamSchema } from '@app/iam/iam.relations';
import { northwindRelations, northwindSchema } from '@app/northwind/northwind.relations';
import { oAuthRelations, oAuthSchema } from '@app/o-auth/o-auth.relations';
import { partnerRelations, partnerSchema } from '@app/partner/partner.relations';
import {
  productionPlanningRelations,
  productionPlanningSchema,
} from '@app/production-planning/production-planning.relations';
import { reportingRelations, reportingSchema } from '@app/reporting/reporting.relations';
import {
  sapIntegrationRelations,
  sapIntegrationSchema,
} from '@app/sap-integration/sap-integration.relations';
import { toolsRelations, toolsSchema } from '@app/tools/tools.relations';
import { defineRelationsPart } from 'drizzle-orm';

export const auroraDrizzleSchema = {
  ...commonSchema,
  ...toolsSchema,
  ...iamSchema,
  ...oAuthSchema,
  ...hubSchema,
  ...dashboardSchema,
  ...reportingSchema,
  ...northwindSchema,
  ...sapIntegrationSchema,
  ...partnerSchema,
  ...businessPartnerPortalSchema,
  ...productionPlanningSchema,
  ...billerSchema,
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
 * Current inventory (task 13 sweep, + F3 fix-up, + 2026-07-05 full-YAML sweep
 * of every deployed BC's cross-BC `relationship:` declarations that the
 * generated GraphQL type also exposes — the criterion for "requestable at
 * runtime" via `relations: { <field>: true }`):
 *  - `hubApp.application` — HubCreateAppHandler's hydration read,
 *    `relations: { application: true }`.
 *  - `reportingReportFavorite.account` — the GraphQL type exposes
 *    `account: IamAccount` (reporting-report-favorite.graphql, mirroring the
 *    `account` field the FieldSchema declares from
 *    `cliter/reporting/report.aurora.yaml`'s `favorites` many-to-many pivot).
 *    Any GraphQL selection of that field builds `constraint.include: [{
 *    association: 'account' }]`; without this entry it crashes the same way
 *    `hubApp.application` would.
 *  - `iamAccount.client` — iam-account.graphql exposes `client: OAuthClient`;
 *    the frontend Account detail requests `relations: { client: true }`.
 *  - `dashboardLayout.account` / `dashboardLayout.role` — dashboard-layout.graphql
 *    exposes both.
 *  - `oAuthCredential.account` — o-auth-credential.graphql exposes it.
 *  - `oAuthCredential.impersonatorAccount` — o-auth-credential.graphql exposes it (add-account-
 *    impersonation, D6): the real actor behind an IMPERSONATION row, distinct from `account`
 *    (the target). Null for every other grant type.
 *  - `hubAppAccount.account` — hub-app-account.graphql exposes it (pivot side
 *    of hub/app's `accounts` many-to-many; the m2m itself is NOT in the
 *    GraphQL type, so no through-relation is declared for hubApp).
 *  - `reportingReport.favorites` — reporting-report.graphql exposes
 *    `favorites: [IamAccount]`, the cross-BC many-to-many through the
 *    reportingReportFavorite pivot.
 *  - `businessPartnerPortalBusinessPartner.tenant` /
 *    `businessPartnerPortalPartnerContact.tenant` /
 *    `businessPartnerPortalSupplierDocument.tenant` — the three BPP GraphQL
 *    types expose `tenant: IamTenant` (1:1/N:1 declared in their YAML with
 *    `modulePath: iam/tenant`).
 *  - `businessPartnerPortalPartnerContact.account` — partner-contact.graphql
 *    exposes `account: IamAccount` (portal-access credentials link; the IAM
 *    provisioning logic itself arrives in the add-bpp-iam-provisioning
 *    follow-up).
 *  - `productionPlanningProductionOrderPositionEvent.account` — the restored
 *    `accountId` field (add-production-planning-bc D1) exposes
 *    `account: IamAccount` in production-order-position-event.graphql (the
 *    event's operator).
 *  - `productionPlanningAccountProductionOrderPosition.account` — the pivot
 *    side of production-order-position's `accounts` many-to-many to
 *    `IamAccount` (mirrors the `hubAppAccount.account` pattern above).
 *  - `productionPlanningProductionOrderPosition.accounts` —
 *    production-order-position.graphql exposes `accounts: [IamAccount]`, the
 *    cross-BC many-to-many through the
 *    `productionPlanningAccountProductionOrderPosition` pivot (mirrors the
 *    `reportingReport.favorites` pattern above).
 */
const crossBcRelations = defineRelationsPart(auroraDrizzleSchema, (r) => ({
  hubApp: {
    application: r.one.oAuthApplication({
      from: r.hubApp.applicationId,
      to: r.oAuthApplication.id,
    }),
  },
  hubAppAccount: {
    account: r.one.iamAccount({
      from: r.hubAppAccount.accountId,
      to: r.iamAccount.id,
    }),
  },
  iamAccount: {
    client: r.one.oAuthClient({
      from: r.iamAccount.clientId,
      to: r.oAuthClient.id,
    }),
  },
  dashboardLayout: {
    account: r.one.iamAccount({
      from: r.dashboardLayout.accountId,
      to: r.iamAccount.id,
    }),
    role: r.one.iamRole({
      from: r.dashboardLayout.roleId,
      to: r.iamRole.id,
    }),
  },
  oAuthCredential: {
    account: r.one.iamAccount({
      from: r.oAuthCredential.accountId,
      to: r.iamAccount.id,
    }),
    impersonatorAccount: r.one.iamAccount({
      from: r.oAuthCredential.impersonatorAccountId,
      to: r.iamAccount.id,
    }),
  },
  reportingReport: {
    favorites: r.many.iamAccount({
      from: r.reportingReport.id.through(r.reportingReportFavorite.reportId),
      to: r.iamAccount.id.through(r.reportingReportFavorite.accountId),
    }),
  },
  reportingReportFavorite: {
    account: r.one.iamAccount({
      from: r.reportingReportFavorite.accountId,
      to: r.iamAccount.id,
    }),
  },
  businessPartnerPortalBusinessPartner: {
    tenant: r.one.iamTenant({
      from: r.businessPartnerPortalBusinessPartner.tenantId,
      to: r.iamTenant.id,
    }),
  },
  businessPartnerPortalPartnerContact: {
    tenant: r.one.iamTenant({
      from: r.businessPartnerPortalPartnerContact.tenantId,
      to: r.iamTenant.id,
    }),
    account: r.one.iamAccount({
      from: r.businessPartnerPortalPartnerContact.accountId,
      to: r.iamAccount.id,
    }),
  },
  businessPartnerPortalSupplierDocument: {
    tenant: r.one.iamTenant({
      from: r.businessPartnerPortalSupplierDocument.tenantId,
      to: r.iamTenant.id,
    }),
  },
  productionPlanningProductionOrderPositionEvent: {
    account: r.one.iamAccount({
      from: r.productionPlanningProductionOrderPositionEvent.accountId,
      to: r.iamAccount.id,
    }),
  },
  productionPlanningAccountProductionOrderPosition: {
    account: r.one.iamAccount({
      from: r.productionPlanningAccountProductionOrderPosition.accountId,
      to: r.iamAccount.id,
    }),
  },
  productionPlanningProductionOrderPosition: {
    accounts: r.many.iamAccount({
      from: r.productionPlanningProductionOrderPosition.id.through(
        r.productionPlanningAccountProductionOrderPosition.productionOrderPositionId,
      ),
      to: r.iamAccount.id.through(r.productionPlanningAccountProductionOrderPosition.accountId),
    }),
  },
}));

export const auroraDrizzleRelations = {
  ...commonRelations,
  ...toolsRelations,
  ...iamRelations,
  ...oAuthRelations,
  ...hubRelations,
  ...dashboardRelations,
  ...reportingRelations,
  ...northwindRelations,
  ...sapIntegrationRelations,
  ...partnerRelations,
  ...businessPartnerPortalRelations,
  ...productionPlanningRelations,
  ...billerRelations,
  // Deep-merge the cross-BC entries: EXTEND the per-BC relations map, never
  // replace the whole tablesConfig entry (hubApp keeps its per-BC relations).
  hubApp: {
    ...hubRelations.hubApp,
    relations: {
      ...hubRelations.hubApp.relations,
      ...crossBcRelations.hubApp.relations,
    },
  },
  hubAppAccount: {
    ...hubRelations.hubAppAccount,
    relations: {
      ...hubRelations.hubAppAccount.relations,
      ...crossBcRelations.hubAppAccount.relations,
    },
  },
  iamAccount: {
    ...iamRelations.iamAccount,
    relations: {
      ...iamRelations.iamAccount.relations,
      ...crossBcRelations.iamAccount.relations,
    },
  },
  dashboardLayout: {
    ...dashboardRelations.dashboardLayout,
    relations: {
      ...dashboardRelations.dashboardLayout.relations,
      ...crossBcRelations.dashboardLayout.relations,
    },
  },
  oAuthCredential: {
    ...oAuthRelations.oAuthCredential,
    relations: {
      ...oAuthRelations.oAuthCredential.relations,
      ...crossBcRelations.oAuthCredential.relations,
    },
  },
  reportingReport: {
    ...reportingRelations.reportingReport,
    relations: {
      ...reportingRelations.reportingReport.relations,
      ...crossBcRelations.reportingReport.relations,
    },
  },
  reportingReportFavorite: {
    ...reportingRelations.reportingReportFavorite,
    relations: {
      ...reportingRelations.reportingReportFavorite.relations,
      ...crossBcRelations.reportingReportFavorite.relations,
    },
  },
  businessPartnerPortalBusinessPartner: {
    ...businessPartnerPortalRelations.businessPartnerPortalBusinessPartner,
    relations: {
      ...businessPartnerPortalRelations.businessPartnerPortalBusinessPartner.relations,
      ...crossBcRelations.businessPartnerPortalBusinessPartner.relations,
    },
  },
  businessPartnerPortalPartnerContact: {
    ...businessPartnerPortalRelations.businessPartnerPortalPartnerContact,
    relations: {
      ...businessPartnerPortalRelations.businessPartnerPortalPartnerContact.relations,
      ...crossBcRelations.businessPartnerPortalPartnerContact.relations,
    },
  },
  businessPartnerPortalSupplierDocument: {
    ...businessPartnerPortalRelations.businessPartnerPortalSupplierDocument,
    relations: {
      ...businessPartnerPortalRelations.businessPartnerPortalSupplierDocument.relations,
      ...crossBcRelations.businessPartnerPortalSupplierDocument.relations,
    },
  },
  productionPlanningProductionOrderPositionEvent: {
    ...productionPlanningRelations.productionPlanningProductionOrderPositionEvent,
    relations: {
      ...productionPlanningRelations.productionPlanningProductionOrderPositionEvent.relations,
      ...crossBcRelations.productionPlanningProductionOrderPositionEvent.relations,
    },
  },
  productionPlanningAccountProductionOrderPosition: {
    ...productionPlanningRelations.productionPlanningAccountProductionOrderPosition,
    relations: {
      ...productionPlanningRelations.productionPlanningAccountProductionOrderPosition.relations,
      ...crossBcRelations.productionPlanningAccountProductionOrderPosition.relations,
    },
  },
  productionPlanningProductionOrderPosition: {
    ...productionPlanningRelations.productionPlanningProductionOrderPosition,
    relations: {
      ...productionPlanningRelations.productionPlanningProductionOrderPosition.relations,
      ...crossBcRelations.productionPlanningProductionOrderPosition.relations,
    },
  },
};
