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
 * `queue-manager` has a single aggregate, `queue-load-snapshot`; the rest of the BC reads Redis live.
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
import { automationRelations, automationSchema } from '@app/automation/automation.relations.js';
import {
  businessPartnerPortalRelations,
  businessPartnerPortalSchema,
} from '@app/business-partner-portal/business-partner-portal.relations.js';
import { commonRelations, commonSchema } from '@app/common/common.relations.js';
import { dashboardRelations, dashboardSchema } from '@app/dashboard/dashboard.relations.js';
import { fiscalRelations, fiscalSchema } from '@app/fiscal/fiscal.relations.js';
import { fixtureRelations, fixtureSchema } from '@app/fixture/fixture.relations.js';
import { hubRelations, hubSchema } from '@app/hub/hub.relations.js';
import { iamRelations, iamSchema } from '@app/iam/iam.relations.js';
import { northwindRelations, northwindSchema } from '@app/northwind/northwind.relations.js';
import { oAuthRelations, oAuthSchema } from '@app/o-auth/o-auth.relations.js';
import {
  productionPlanningRelations,
  productionPlanningSchema,
} from '@app/production-planning/production-planning.relations.js';
import {
  queueManagerRelations,
  queueManagerSchema,
} from '@app/queue-manager/queue-manager.relations.js';
import { reportingRelations, reportingSchema } from '@app/reporting/reporting.relations.js';
import {
  sapIntegrationRelations,
  sapIntegrationSchema,
} from '@app/sap-integration/sap-integration.relations.js';
import { toolsRelations, toolsSchema } from '@app/tools/tools.relations.js';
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
  ...businessPartnerPortalSchema,
  ...productionPlanningSchema,
  ...fixtureSchema,
  ...fiscalSchema,
  ...automationSchema,
  ...queueManagerSchema,
};

/**
 * CROSS-BC relations (`generate-cross-bc-drizzle-relations`) — GENERATED,
 * upserted per entry by `packages/cli`'s `upsertCrossBcRelationEntry`
 * (`src/generator/utils/relations-file.ts`), triggered whenever a module on
 * either end of a declared relation is (re)generated
 * (`selectRelevantCrossBcCandidates` + `CodeWriter.declareBackSchemaInBcRelations`,
 * design.md D1–D3). It was hand-written before this change; every entry
 * below is still editable by hand and reconciled through `.origin` like any
 * other generated artifact (HR-CODEGEN-001) — the generator is a source of
 * upserts, not the only writer.
 *
 * UPDATED, not deleted — the measured constraint this comment has always
 * recorded is still exactly why these entries live here and nowhere else:
 * the CLI-generated per-BC `<bc>.relations.ts` files each call
 * `defineRelations` over their OWN schema, so a relation whose target table
 * belongs to another BC is inexpressible there. Under Sequelize these were
 * covered by the kept-alive cross-BC model associations; the Drizzle engine
 * needs them declared against the MERGED schema instead. Missing entries
 * crash every eager-load of that relation in `PgDialect.buildRelationalQuery`
 * with "Cannot read properties of undefined (reading 'targetTable')".
 *
 * WHY A SINGLE ASSEMBLY POINT IS STILL IRREDUCIBLE, even now that the
 * entries are generator-owned: RQB v2's `relations` object is resolved ONCE,
 * as a complete per-table union, at the SAME call site that declares the
 * schema it resolves against (`defineRelations`/`defineRelationsPart`
 * against `auroraDrizzleSchema`). There is no per-model side-channel the way
 * `sequelize-typescript`'s decorators gave one — a Sequelize model declared
 * its own associations independently, anywhere, and `sequelize-typescript`
 * collected them globally at bootstrap. Drizzle has no equivalent: nothing
 * short of editing this file's `crossBcRelations` object can add a relation
 * to the merged config, so generating either endpoint of a cross-BC pair
 * upserts INTO this file rather than emitting a self-sufficient fragment
 * elsewhere. Removing this assembly point is therefore not on the table for
 * any future change unless Drizzle's RQB itself grows that side-channel.
 *
 * THE SINGLE-DATABASE ASSUMPTION, stated openly rather than buried: this
 * entire mechanism — and the hand-written block it replaced — is possible
 * only because every bounded context's tables live in ONE Postgres database
 * behind ONE Drizzle engine (`ICriteria` bound `@Global`). A database-level
 * join across contexts cannot survive a context being split into its own
 * datastore: every cross-BC relation declared here would break at once, with
 * no incremental migration path — this file's imports from all BCs (`@app/**`)
 * are exactly the coupling a context split would have to unwind first. This
 * change does not create that coupling; generating the entries mechanically,
 * instead of by hand, makes it CHEAPER to add more of it. Treat any future
 * context extraction as a change that must revisit every entry below.
 *
 * The exhaustive per-entry bullet list this comment used to carry (naming
 * each relation and the GraphQL read driving it, task 13 sweep + F3 fix-up +
 * 2026-07-05 full-YAML sweep) has been REMOVED rather than kept stale: a
 * hand-maintained index of a generator-owned block drifts the moment a new
 * cross-BC relation is added via YAML + regen without a human also updating
 * this comment, which is precisely the kind of silent, unmeasured claim this
 * project's conventions forbid. The canonical, always-current inventory is
 * `cliter/**\/*.aurora.yaml`'s `relationship:` declarations whose `modulePath`
 * names a different bounded context — cross-referenced against
 * `backend/src/@config/drizzle/aurora-drizzle-schema.spec.ts`'s
 * `CROSS_BC_INVENTORY`, which pins the count and shape measured at the time
 * of this change (15 tables, 23 entries, of which `hubApp.accounts` is the one
 * the generator adds rather than a human — the runtime failure T-4.1 measured)
 * and is expected to grow as new cross-BC relations are declared and generated.
 */
const crossBcRelations = defineRelationsPart(auroraDrizzleSchema, (r) => ({
  automationStateMachineHistory: {
    account: r.one.iamAccount({
      from: r.automationStateMachineHistory.accountId,
      to: r.iamAccount.id,
    }),
  },
  automationStateMachineTransition: {
    roles: r.many.iamRole({
      from: r.automationStateMachineTransition.id.through(
        r.automationStateMachineTransitionRole.stateMachineTransitionId,
      ),
      to: r.iamRole.id.through(r.automationStateMachineTransitionRole.roleId),
    }),
  },
  automationStateMachineTransitionRole: {
    role: r.one.iamRole({
      from: r.automationStateMachineTransitionRole.roleId,
      to: r.iamRole.id,
    }),
  },
  businessPartnerPortalLegalEntity: {
    administrativeAreaLevel1: r.one.commonAdministrativeAreaLevel1({
      from: r.businessPartnerPortalLegalEntity.administrativeAreaLevel1Id,
      to: r.commonAdministrativeAreaLevel1.id,
    }),
    administrativeAreaLevel2: r.one.commonAdministrativeAreaLevel2({
      from: r.businessPartnerPortalLegalEntity.administrativeAreaLevel2Id,
      to: r.commonAdministrativeAreaLevel2.id,
    }),
    administrativeAreaLevel3: r.one.commonAdministrativeAreaLevel3({
      from: r.businessPartnerPortalLegalEntity.administrativeAreaLevel3Id,
      to: r.commonAdministrativeAreaLevel3.id,
    }),
    country: r.one.commonCountry({
      from: r.businessPartnerPortalLegalEntity.countryId,
      to: r.commonCountry.id,
    }),
    mailbox: r.one.toolsMailbox({
      from: r.businessPartnerPortalLegalEntity.mailboxId,
      to: r.toolsMailbox.id,
    }),
  },
  businessPartnerPortalLegalEntityContact: {
    lang: r.one.commonLang({
      from: r.businessPartnerPortalLegalEntityContact.langId,
      to: r.commonLang.id,
    }),
  },
  businessPartnerPortalPartnerAddress: {
    administrativeAreaLevel1: r.one.commonAdministrativeAreaLevel1({
      from: r.businessPartnerPortalPartnerAddress.administrativeAreaLevel1Id,
      to: r.commonAdministrativeAreaLevel1.id,
    }),
    administrativeAreaLevel2: r.one.commonAdministrativeAreaLevel2({
      from: r.businessPartnerPortalPartnerAddress.administrativeAreaLevel2Id,
      to: r.commonAdministrativeAreaLevel2.id,
    }),
    administrativeAreaLevel3: r.one.commonAdministrativeAreaLevel3({
      from: r.businessPartnerPortalPartnerAddress.administrativeAreaLevel3Id,
      to: r.commonAdministrativeAreaLevel3.id,
    }),
    country: r.one.commonCountry({
      from: r.businessPartnerPortalPartnerAddress.countryId,
      to: r.commonCountry.id,
    }),
    tenant: r.one.iamTenant({
      from: r.businessPartnerPortalPartnerAddress.tenantId,
      to: r.iamTenant.id,
    }),
  },
  businessPartnerPortalPurchaseInvoiceHeader: {
    fiscalPosition: r.one.fiscalPosition({
      from: r.businessPartnerPortalPurchaseInvoiceHeader.fiscalPositionId,
      to: r.fiscalPosition.id,
    }),
    state: r.one.automationStateMachineState({
      from: r.businessPartnerPortalPurchaseInvoiceHeader.stateId,
      to: r.automationStateMachineState.id,
    }),
    stateHistories: r.many.automationStateMachineHistory({
      from: r.businessPartnerPortalPurchaseInvoiceHeader.id,
      to: r.automationStateMachineHistory.itemId,
    }),
  },
  businessPartnerPortalPurchaseInvoicePositionTax: {
    tax: r.one.fiscalTax({
      from: r.businessPartnerPortalPurchaseInvoicePositionTax.taxId,
      to: r.fiscalTax.id,
    }),
  },
  businessPartnerPortalPurchaseInvoiceTaxBreakdown: {
    tax: r.one.fiscalTax({
      from: r.businessPartnerPortalPurchaseInvoiceTaxBreakdown.taxId,
      to: r.fiscalTax.id,
    }),
  },
  businessPartnerPortalPurchaseInvoiceTrace: {
    account: r.one.iamAccount({
      from: r.businessPartnerPortalPurchaseInvoiceTrace.accountId,
      to: r.iamAccount.id,
    }),
  },
  fiscalTax: {
    administrativeAreaLevel1: r.one.commonAdministrativeAreaLevel1({
      from: r.fiscalTax.administrativeAreaLevel1Id,
      to: r.commonAdministrativeAreaLevel1.id,
    }),
    country: r.one.commonCountry({
      from: r.fiscalTax.countryId,
      to: r.commonCountry.id,
    }),
  },
  fixtureStatefulItem: {
    state: r.one.automationStateMachineState({
      from: r.fixtureStatefulItem.stateId,
      to: r.automationStateMachineState.id,
    }),
  },
  hubApp: {
    accounts: r.many.iamAccount({
      from: r.hubApp.id.through(r.hubAppAccount.appId),
      to: r.iamAccount.id.through(r.hubAppAccount.accountId),
    }),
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
    purchasesFiscalPosition: r.one.fiscalPosition({
      from: r.businessPartnerPortalBusinessPartner.purchasesFiscalPositionId,
      to: r.fiscalPosition.id,
    }),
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
  toolsAssistantUsagePolicy: {
    role: r.one.iamRole({
      from: r.toolsAssistantUsagePolicy.roleId,
      to: r.iamRole.id,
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
  ...businessPartnerPortalRelations,
  ...productionPlanningRelations,
  ...fixtureRelations,
  ...fiscalRelations,
  ...automationRelations,
  ...queueManagerRelations,
  automationStateMachineHistory: {
    ...automationRelations.automationStateMachineHistory,
    relations: {
      ...automationRelations.automationStateMachineHistory.relations,
      ...crossBcRelations.automationStateMachineHistory.relations,
    },
  },
  automationStateMachineTransition: {
    ...automationRelations.automationStateMachineTransition,
    relations: {
      ...automationRelations.automationStateMachineTransition.relations,
      ...crossBcRelations.automationStateMachineTransition.relations,
    },
  },
  automationStateMachineTransitionRole: {
    ...automationRelations.automationStateMachineTransitionRole,
    relations: {
      ...automationRelations.automationStateMachineTransitionRole.relations,
      ...crossBcRelations.automationStateMachineTransitionRole.relations,
    },
  },
  businessPartnerPortalLegalEntityContact: {
    ...businessPartnerPortalRelations.businessPartnerPortalLegalEntityContact,
    relations: {
      ...businessPartnerPortalRelations.businessPartnerPortalLegalEntityContact.relations,
      ...crossBcRelations.businessPartnerPortalLegalEntityContact.relations,
    },
  },
  businessPartnerPortalPartnerAddress: {
    ...businessPartnerPortalRelations.businessPartnerPortalPartnerAddress,
    relations: {
      ...businessPartnerPortalRelations.businessPartnerPortalPartnerAddress.relations,
      ...crossBcRelations.businessPartnerPortalPartnerAddress.relations,
    },
  },
  businessPartnerPortalPurchaseInvoiceHeader: {
    ...businessPartnerPortalRelations.businessPartnerPortalPurchaseInvoiceHeader,
    relations: {
      ...businessPartnerPortalRelations.businessPartnerPortalPurchaseInvoiceHeader.relations,
      ...crossBcRelations.businessPartnerPortalPurchaseInvoiceHeader.relations,
    },
  },
  businessPartnerPortalPurchaseInvoicePositionTax: {
    ...businessPartnerPortalRelations.businessPartnerPortalPurchaseInvoicePositionTax,
    relations: {
      ...businessPartnerPortalRelations.businessPartnerPortalPurchaseInvoicePositionTax.relations,
      ...crossBcRelations.businessPartnerPortalPurchaseInvoicePositionTax.relations,
    },
  },
  businessPartnerPortalPurchaseInvoiceTaxBreakdown: {
    ...businessPartnerPortalRelations.businessPartnerPortalPurchaseInvoiceTaxBreakdown,
    relations: {
      ...businessPartnerPortalRelations.businessPartnerPortalPurchaseInvoiceTaxBreakdown.relations,
      ...crossBcRelations.businessPartnerPortalPurchaseInvoiceTaxBreakdown.relations,
    },
  },
  businessPartnerPortalPurchaseInvoiceTrace: {
    ...businessPartnerPortalRelations.businessPartnerPortalPurchaseInvoiceTrace,
    relations: {
      ...businessPartnerPortalRelations.businessPartnerPortalPurchaseInvoiceTrace.relations,
      ...crossBcRelations.businessPartnerPortalPurchaseInvoiceTrace.relations,
    },
  },
  fiscalTax: {
    ...fiscalRelations.fiscalTax,
    relations: {
      ...fiscalRelations.fiscalTax.relations,
      ...crossBcRelations.fiscalTax.relations,
    },
  },
  fixtureStatefulItem: {
    ...fixtureRelations.fixtureStatefulItem,
    relations: {
      ...fixtureRelations.fixtureStatefulItem.relations,
      ...crossBcRelations.fixtureStatefulItem.relations,
    },
  },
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
  businessPartnerPortalLegalEntity: {
    ...businessPartnerPortalRelations.businessPartnerPortalLegalEntity,
    relations: {
      ...businessPartnerPortalRelations.businessPartnerPortalLegalEntity.relations,
      ...crossBcRelations.businessPartnerPortalLegalEntity.relations,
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
  toolsAssistantUsagePolicy: {
    ...toolsRelations.toolsAssistantUsagePolicy,
    relations: {
      ...toolsRelations.toolsAssistantUsagePolicy.relations,
      ...crossBcRelations.toolsAssistantUsagePolicy.relations,
    },
  },
};
