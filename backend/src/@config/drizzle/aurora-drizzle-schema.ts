/**
 * @aurora-catalyst-generated
 * @source cliter/packages
 *
 * Composed from the installed package manifests on every render. Register project entries in
 * project.composition.ts instead of editing this file.
 */
import { automationRelations, automationSchema } from '@app/automation/automation.relations.js';
import {
  businessPartnerPortalRelations,
  businessPartnerPortalSchema,
} from '@app/business-partner-portal/business-partner-portal.relations.js';
import { commonRelations, commonSchema } from '@app/common/common.relations.js';
import { dashboardRelations, dashboardSchema } from '@app/dashboard/dashboard.relations.js';
import { fiscalRelations, fiscalSchema } from '@app/fiscal/fiscal.relations.js';
import { hubRelations, hubSchema } from '@app/hub/hub.relations.js';
import { iamRelations, iamSchema } from '@app/iam/iam.relations.js';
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
import { projectDrizzleRelations, projectDrizzleSchema } from '../../project.composition.js';

export const auroraDrizzleSchema = {
  ...queueManagerSchema,
  ...toolsSchema,
  ...iamSchema,
  ...oAuthSchema,
  ...automationSchema,
  ...commonSchema,
  ...dashboardSchema,
  ...fiscalSchema,
  ...hubSchema,
  ...productionPlanningSchema,
  ...reportingSchema,
  ...sapIntegrationSchema,
  ...businessPartnerPortalSchema,
  ...projectDrizzleSchema,
};

/**
 * Cross-BC relations of the package-owned bounded contexts (HR-BRIDGES-004, E2), generated from the
 * `relations` of the package manifests. The relations of a project-owned bounded context live in
 * `projectCrossBcRelations` of `project.composition.ts`, which `catalyst generate` maintains.
 * Neither goes in a `<bc>.relations.ts`: it resolves `defineRelations` over its own schema, so a
 * relation to another BC's table is inexpressible there, and RQB v2 resolves the relations object
 * once, at the call site that declares the merged schema. Every bounded context's tables live in ONE
 * Postgres database behind ONE Drizzle engine; a context split would have to unwind every entry.
 */
const crossBcRelations = defineRelationsPart(auroraDrizzleSchema, (r) => ({
  toolsAssistantUsagePolicy: {
    role: r.one.iamRole({
      from: r.toolsAssistantUsagePolicy.roleId,
      to: r.iamRole.id,
    }),
  },
  iamAccount: {
    client: r.one.oAuthClient({
      from: r.iamAccount.clientId,
      to: r.oAuthClient.id,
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
    archiveFileStorage: r.one.toolsFileStorage({
      from: r.businessPartnerPortalLegalEntity.archiveFileStorageId,
      to: r.toolsFileStorage.id,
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
  businessPartnerPortalPartnerContact: {
    account: r.one.iamAccount({
      from: r.businessPartnerPortalPartnerContact.accountId,
      to: r.iamAccount.id,
    }),
    tenant: r.one.iamTenant({
      from: r.businessPartnerPortalPartnerContact.tenantId,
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
    erpStatus: r.one.automationStateMachineState({
      from: r.businessPartnerPortalPurchaseInvoiceHeader.erpStatusId,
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
  businessPartnerPortalSupplierDocument: {
    tenant: r.one.iamTenant({
      from: r.businessPartnerPortalSupplierDocument.tenantId,
      to: r.iamTenant.id,
    }),
  },
}));

export const auroraDrizzleRelations = {
  ...queueManagerRelations,
  ...toolsRelations,
  ...iamRelations,
  ...oAuthRelations,
  ...automationRelations,
  ...commonRelations,
  ...dashboardRelations,
  ...fiscalRelations,
  ...hubRelations,
  ...productionPlanningRelations,
  ...reportingRelations,
  ...sapIntegrationRelations,
  ...businessPartnerPortalRelations,
  toolsAssistantUsagePolicy: {
    ...toolsRelations.toolsAssistantUsagePolicy,
    relations: {
      ...toolsRelations.toolsAssistantUsagePolicy.relations,
      ...crossBcRelations.toolsAssistantUsagePolicy.relations,
    },
  },
  iamAccount: {
    ...iamRelations.iamAccount,
    relations: {
      ...iamRelations.iamAccount.relations,
      ...crossBcRelations.iamAccount.relations,
    },
  },
  oAuthCredential: {
    ...oAuthRelations.oAuthCredential,
    relations: {
      ...oAuthRelations.oAuthCredential.relations,
      ...crossBcRelations.oAuthCredential.relations,
    },
  },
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
  dashboardLayout: {
    ...dashboardRelations.dashboardLayout,
    relations: {
      ...dashboardRelations.dashboardLayout.relations,
      ...crossBcRelations.dashboardLayout.relations,
    },
  },
  fiscalTax: {
    ...fiscalRelations.fiscalTax,
    relations: {
      ...fiscalRelations.fiscalTax.relations,
      ...crossBcRelations.fiscalTax.relations,
    },
  },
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
  businessPartnerPortalLegalEntity: {
    ...businessPartnerPortalRelations.businessPartnerPortalLegalEntity,
    relations: {
      ...businessPartnerPortalRelations.businessPartnerPortalLegalEntity.relations,
      ...crossBcRelations.businessPartnerPortalLegalEntity.relations,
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
  businessPartnerPortalPartnerContact: {
    ...businessPartnerPortalRelations.businessPartnerPortalPartnerContact,
    relations: {
      ...businessPartnerPortalRelations.businessPartnerPortalPartnerContact.relations,
      ...crossBcRelations.businessPartnerPortalPartnerContact.relations,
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
  businessPartnerPortalSupplierDocument: {
    ...businessPartnerPortalRelations.businessPartnerPortalSupplierDocument,
    relations: {
      ...businessPartnerPortalRelations.businessPartnerPortalSupplierDocument.relations,
      ...crossBcRelations.businessPartnerPortalSupplierDocument.relations,
    },
  },
  ...projectDrizzleRelations,
};
