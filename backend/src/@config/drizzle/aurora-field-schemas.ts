/**
 * The app-territory assembly point for `aggregateName` -> `FieldSchema[]`, forwarded through
 * `CoreModule.forRoot()` -> `DrizzleConfigModule.forRoot({ maskedPropertySchemas })` and consumed
 * by the masked-property query guard (`guard-masked-properties-in-query-dsl`, design D2). Direct
 * sibling of `aurora-drizzle-schema.ts` and it follows that file's shape and its placement
 * rationale verbatim: it imports from `@app/**`, so it MUST live in `@config/` (app tier, same as
 * `app.module.ts`) and never in `@aurora/`, which stays wholesale-replaceable with zero
 * app-specific knowledge (HR-PORTS-001).
 *
 * EVERY aggregate is registered, not only the 4 that declare a `secret`/`password` property
 * themselves. A masked property is REACHABLE BY RELATION from a parent that declares none, and the
 * guard walks a relation edge through the PARENT's schema (`FieldSchemaRelation.target()`), so an
 * unregistered parent is not walked at all and every masked child behind it becomes queryable
 * again. Five such parents existed and were exploited end to end (`OAuthCredential`,
 * `IamAccount`, `OAuthClient`, `HubApp`, `OAuthApplicationClient`): a caller holding only a read
 * permission recovered a live bearer token and a bcrypt hash verbatim. Registering only the
 * declaring aggregates was therefore not a saving of dead lines — it was the hole.
 *
 * Each entry is keyed by the exact `this.aggregateName` its generated repository assigns, because
 * that is the key the guard resolves. Imports go through each module's public `domain` sub-barrel
 * (`@app/<bc>/<module>/domain` — HR-BARRELS-004 case 2), which is also what the generated
 * `*.field-schema.ts` files use for their own relation targets: this file is loaded from
 * `app.module.ts` at boot and names EVERY aggregate in the application, so a root-barrel
 * specifier here would reach every module's services, handlers and repository from a single
 * `@config` file before any NestJS module is constructed — the bounded surface is what
 * `HR-MODGRAPH-001` exists to protect.
 *
 * A missing or stale entry fails `pnpm test:contracts`
 * (`scripts/contracts/masked-property-guard.test.ts`), which reads every repository's
 * `aggregateName` and every `*.field-schema.ts` from disk and demands set equality.
 */
import { BillerBillingCycleFieldSchema } from '@app/biller/billing-cycle/domain';
import { BillerBillingPeriodFieldSchema } from '@app/biller/billing-period/domain';
import { BillerBillingRunErrorFieldSchema } from '@app/biller/billing-run-error/domain';
import { BillerBillingRunStageFieldSchema } from '@app/biller/billing-run-stage/domain';
import { BillerBillingRunFieldSchema } from '@app/biller/billing-run/domain';
import { BillerChargeFieldSchema } from '@app/biller/charge/domain';
import { BillerCustomerFieldSchema } from '@app/biller/customer/domain';
import { BillerDeviceFieldSchema } from '@app/biller/device/domain';
import { BillerInvoiceLineFieldSchema } from '@app/biller/invoice-line/domain';
import { BillerInvoiceFieldSchema } from '@app/biller/invoice/domain';
import { BillerRemittanceFieldSchema } from '@app/biller/remittance/domain';
import { BillerServiceFieldSchema } from '@app/biller/service/domain';
import { BillerTariffFieldSchema } from '@app/biller/tariff/domain';
import { BillerTransitFieldSchema } from '@app/biller/transit/domain';
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner/domain';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain';
import { BusinessPartnerPortalPaymentCollectionModeFieldSchema } from '@app/business-partner-portal/payment-collection-mode/domain';
import { BusinessPartnerPortalPaymentModeFieldSchema } from '@app/business-partner-portal/payment-mode/domain';
import { BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema } from '@app/business-partner-portal/purchase-invoice-header/domain';
import { BusinessPartnerPortalPurchaseInvoicePositionFieldSchema } from '@app/business-partner-portal/purchase-invoice-position/domain';
import { BusinessPartnerPortalSalesInvoiceHeaderFieldSchema } from '@app/business-partner-portal/sales-invoice-header/domain';
import { BusinessPartnerPortalSalesInvoicePositionFieldSchema } from '@app/business-partner-portal/sales-invoice-position/domain';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain';
import { CommonCountryFieldSchema } from '@app/common/country/domain';
import { CommonLangFieldSchema } from '@app/common/lang/domain';
import { DashboardLayoutItemFieldSchema } from '@app/dashboard/layout-item/domain';
import { DashboardLayoutFieldSchema } from '@app/dashboard/layout/domain';
import { HubAppAccountFieldSchema } from '@app/hub/app-account/domain';
import { HubAppFieldSchema } from '@app/hub/app/domain';
import { IamAccountFieldSchema } from '@app/iam/account/domain';
import { IamBoundedContextFieldSchema } from '@app/iam/bounded-context/domain';
import { IamPermissionRoleFieldSchema } from '@app/iam/permission-role/domain';
import { IamPermissionFieldSchema } from '@app/iam/permission/domain';
import { IamRoleAccountFieldSchema } from '@app/iam/role-account/domain';
import { IamRoleFieldSchema } from '@app/iam/role/domain';
import { IamTagFieldSchema } from '@app/iam/tag/domain';
import { IamTenantAccountFieldSchema } from '@app/iam/tenant-account/domain';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain';
import { IamUserFieldSchema } from '@app/iam/user/domain';
import { NorthwindShipmentFieldSchema } from '@app/northwind/shipment/domain';
import { OAuthAccessTokenFieldSchema } from '@app/o-auth/access-token/domain';
import { OAuthApplicationClientFieldSchema } from '@app/o-auth/application-client/domain';
import { OAuthApplicationFieldSchema } from '@app/o-auth/application/domain';
import { OAuthAuthorizationCodeFieldSchema } from '@app/o-auth/authorization-code/domain';
import { OAuthClientFieldSchema } from '@app/o-auth/client/domain';
import { OAuthCredentialFieldSchema } from '@app/o-auth/credential/domain';
import { OAuthRefreshTokenFieldSchema } from '@app/o-auth/refresh-token/domain';
import { OAuthScopeFieldSchema } from '@app/o-auth/scope/domain';
import { PartnerPartnerReplicaFieldSchema } from '@app/partner/partner-replica/domain';
import { ProductionPlanningAccountProductionOrderPositionFieldSchema } from '@app/production-planning/account-production-order-position/domain';
import { ProductionPlanningEquipmentFormatFieldSchema } from '@app/production-planning/equipment-format/domain';
import { ProductionPlanningEquipmentProcessFieldSchema } from '@app/production-planning/equipment-process/domain';
import { ProductionPlanningEquipmentFieldSchema } from '@app/production-planning/equipment/domain';
import { ProductionPlanningIssueTypeFieldSchema } from '@app/production-planning/issue-type/domain';
import { ProductionPlanningProcessFieldSchema } from '@app/production-planning/process/domain';
import { ProductionPlanningProductFieldSchema } from '@app/production-planning/product/domain';
import { ProductionPlanningProductionCenterFieldSchema } from '@app/production-planning/production-center/domain';
import { ProductionPlanningProductionOrderHeaderFieldSchema } from '@app/production-planning/production-order-header/domain';
import { ProductionPlanningProductionOrderPositionEventFieldSchema } from '@app/production-planning/production-order-position-event/domain';
import { ProductionPlanningProductionOrderPositionFieldSchema } from '@app/production-planning/production-order-position/domain';
import { ProductionPlanningRoomFieldSchema } from '@app/production-planning/room/domain';
import { ReportingReportCategoryFieldSchema } from '@app/reporting/report-category/domain';
import { ReportingReportFavoriteFieldSchema } from '@app/reporting/report-favorite/domain';
import { ReportingReportFieldSchema } from '@app/reporting/report/domain';
import { SapIntegrationSapEventLogFieldSchema } from '@app/sap-integration/sap-event-log/domain';
import { SapIntegrationSapSyncErrorFieldSchema } from '@app/sap-integration/sap-sync-error/domain';
import { SapIntegrationSapSyncStateFieldSchema } from '@app/sap-integration/sap-sync-state/domain';
import { ToolsCustomFieldDefinitionFieldSchema } from '@app/tools/custom-field-definition/domain';
import { ToolsCustomFieldEntityFieldSchema } from '@app/tools/custom-field-entity/domain';
import { ToolsCustomFieldGroupFieldSchema } from '@app/tools/custom-field-group/domain';
import { ToolsCustomFieldOptionFieldSchema } from '@app/tools/custom-field-option/domain';
import { ToolsKeyValueFieldSchema } from '@app/tools/key-value/domain';
import { ToolsMigrationFieldSchema } from '@app/tools/migration/domain';
import { ToolsProcedureFieldSchema } from '@app/tools/procedure/domain';
import { FieldSchema } from '@aurorajs.dev/core-back';

export const auroraFieldSchemas: Record<string, FieldSchema[]> = {
  BusinessPartnerPortalBusinessPartner: BusinessPartnerPortalBusinessPartnerFieldSchema,
  BusinessPartnerPortalPartnerContact: BusinessPartnerPortalPartnerContactFieldSchema,
  BusinessPartnerPortalPaymentCollectionMode: BusinessPartnerPortalPaymentCollectionModeFieldSchema,
  BusinessPartnerPortalPaymentMode: BusinessPartnerPortalPaymentModeFieldSchema,
  BusinessPartnerPortalPurchaseInvoiceHeader: BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema,
  BusinessPartnerPortalPurchaseInvoicePosition:
    BusinessPartnerPortalPurchaseInvoicePositionFieldSchema,
  BusinessPartnerPortalSalesInvoiceHeader: BusinessPartnerPortalSalesInvoiceHeaderFieldSchema,
  BusinessPartnerPortalSalesInvoicePosition: BusinessPartnerPortalSalesInvoicePositionFieldSchema,
  BusinessPartnerPortalSupplierDocument: BusinessPartnerPortalSupplierDocumentFieldSchema,
  CommonCountry: CommonCountryFieldSchema,
  CommonLang: CommonLangFieldSchema,
  DashboardLayout: DashboardLayoutFieldSchema,
  DashboardLayoutItem: DashboardLayoutItemFieldSchema,
  HubApp: HubAppFieldSchema,
  HubAppAccount: HubAppAccountFieldSchema,
  IamAccount: IamAccountFieldSchema,
  IamBoundedContext: IamBoundedContextFieldSchema,
  IamPermission: IamPermissionFieldSchema,
  IamPermissionRole: IamPermissionRoleFieldSchema,
  IamRole: IamRoleFieldSchema,
  IamRoleAccount: IamRoleAccountFieldSchema,
  IamTag: IamTagFieldSchema,
  IamTenant: IamTenantFieldSchema,
  IamTenantAccount: IamTenantAccountFieldSchema,
  IamUser: IamUserFieldSchema,
  NorthwindShipment: NorthwindShipmentFieldSchema,
  OAuthAccessToken: OAuthAccessTokenFieldSchema,
  OAuthApplication: OAuthApplicationFieldSchema,
  OAuthApplicationClient: OAuthApplicationClientFieldSchema,
  OAuthAuthorizationCode: OAuthAuthorizationCodeFieldSchema,
  OAuthClient: OAuthClientFieldSchema,
  OAuthCredential: OAuthCredentialFieldSchema,
  OAuthRefreshToken: OAuthRefreshTokenFieldSchema,
  OAuthScope: OAuthScopeFieldSchema,
  PartnerPartnerReplica: PartnerPartnerReplicaFieldSchema,
  ProductionPlanningAccountProductionOrderPosition:
    ProductionPlanningAccountProductionOrderPositionFieldSchema,
  ProductionPlanningEquipment: ProductionPlanningEquipmentFieldSchema,
  ProductionPlanningEquipmentFormat: ProductionPlanningEquipmentFormatFieldSchema,
  ProductionPlanningEquipmentProcess: ProductionPlanningEquipmentProcessFieldSchema,
  ProductionPlanningIssueType: ProductionPlanningIssueTypeFieldSchema,
  ProductionPlanningProcess: ProductionPlanningProcessFieldSchema,
  ProductionPlanningProduct: ProductionPlanningProductFieldSchema,
  ProductionPlanningProductionCenter: ProductionPlanningProductionCenterFieldSchema,
  ProductionPlanningProductionOrderHeader: ProductionPlanningProductionOrderHeaderFieldSchema,
  ProductionPlanningProductionOrderPosition: ProductionPlanningProductionOrderPositionFieldSchema,
  ProductionPlanningProductionOrderPositionEvent:
    ProductionPlanningProductionOrderPositionEventFieldSchema,
  ProductionPlanningRoom: ProductionPlanningRoomFieldSchema,
  ReportingReport: ReportingReportFieldSchema,
  ReportingReportCategory: ReportingReportCategoryFieldSchema,
  ReportingReportFavorite: ReportingReportFavoriteFieldSchema,
  SapIntegrationSapEventLog: SapIntegrationSapEventLogFieldSchema,
  SapIntegrationSapSyncError: SapIntegrationSapSyncErrorFieldSchema,
  SapIntegrationSapSyncState: SapIntegrationSapSyncStateFieldSchema,
  ToolsCustomFieldDefinition: ToolsCustomFieldDefinitionFieldSchema,
  ToolsCustomFieldEntity: ToolsCustomFieldEntityFieldSchema,
  ToolsCustomFieldGroup: ToolsCustomFieldGroupFieldSchema,
  ToolsCustomFieldOption: ToolsCustomFieldOptionFieldSchema,
  ToolsKeyValue: ToolsKeyValueFieldSchema,
  ToolsMigration: ToolsMigrationFieldSchema,
  ToolsProcedure: ToolsProcedureFieldSchema,
  BillerCustomer: BillerCustomerFieldSchema,
  BillerTariff: BillerTariffFieldSchema,
  BillerDevice: BillerDeviceFieldSchema,
  BillerTransit: BillerTransitFieldSchema,
  BillerService: BillerServiceFieldSchema,
  BillerCharge: BillerChargeFieldSchema,
  BillerBillingRun: BillerBillingRunFieldSchema,
  BillerBillingRunStage: BillerBillingRunStageFieldSchema,
  BillerBillingRunError: BillerBillingRunErrorFieldSchema,
  BillerBillingPeriod: BillerBillingPeriodFieldSchema,
  BillerInvoice: BillerInvoiceFieldSchema,
  BillerInvoiceLine: BillerInvoiceLineFieldSchema,
  BillerRemittance: BillerRemittanceFieldSchema,
  BillerBillingCycle: BillerBillingCycleFieldSchema,
};
