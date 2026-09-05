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
 * that is the key the guard resolves. Imports go through each module's BARREL
 * (`@app/<bc>/<module>` — HR-BARRELS-003), which is also what the generated `*.field-schema.ts`
 * files use for their own relation targets: importing the narrower `domain` sub-barrel buys no
 * isolation, because the field schema behind it imports its relation targets by module barrel
 * anyway (measured: `iam-user.field-schema.ts` imports `@app/iam/account`).
 *
 * A missing or stale entry fails `pnpm test:contracts`
 * (`scripts/contracts/masked-property-guard.test.ts`), which reads every repository's
 * `aggregateName` and every `*.field-schema.ts` from disk and demands set equality.
 */
import { BillerBillingPeriodFieldSchema } from '@app/biller/billing-period';
import { BillerBillingRunFieldSchema } from '@app/biller/billing-run';
import { BillerBillingRunErrorFieldSchema } from '@app/biller/billing-run-error';
import { BillerBillingRunStageFieldSchema } from '@app/biller/billing-run-stage';
import { BillerChargeFieldSchema } from '@app/biller/charge';
import { BillerCustomerFieldSchema } from '@app/biller/customer';
import { BillerDeviceFieldSchema } from '@app/biller/device';
import { BillerInvoiceFieldSchema } from '@app/biller/invoice';
import { BillerInvoiceLineFieldSchema } from '@app/biller/invoice-line';
import { BillerRemittanceFieldSchema } from '@app/biller/remittance';
import { BillerServiceFieldSchema } from '@app/biller/service';
import { BillerTariffFieldSchema } from '@app/biller/tariff';
import { BillerTransitFieldSchema } from '@app/biller/transit';
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact';
import { BusinessPartnerPortalPaymentCollectionModeFieldSchema } from '@app/business-partner-portal/payment-collection-mode';
import { BusinessPartnerPortalPaymentModeFieldSchema } from '@app/business-partner-portal/payment-mode';
import { BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema } from '@app/business-partner-portal/purchase-invoice-header';
import { BusinessPartnerPortalPurchaseInvoicePositionFieldSchema } from '@app/business-partner-portal/purchase-invoice-position';
import { BusinessPartnerPortalSalesInvoiceHeaderFieldSchema } from '@app/business-partner-portal/sales-invoice-header';
import { BusinessPartnerPortalSalesInvoicePositionFieldSchema } from '@app/business-partner-portal/sales-invoice-position';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document';
import { CommonCountryFieldSchema } from '@app/common/country';
import { CommonLangFieldSchema } from '@app/common/lang';
import { DashboardLayoutFieldSchema } from '@app/dashboard/layout';
import { DashboardLayoutItemFieldSchema } from '@app/dashboard/layout-item';
import { HubAppFieldSchema } from '@app/hub/app';
import { HubAppAccountFieldSchema } from '@app/hub/app-account';
import { IamAccountFieldSchema } from '@app/iam/account';
import { IamBoundedContextFieldSchema } from '@app/iam/bounded-context';
import { IamPermissionFieldSchema } from '@app/iam/permission';
import { IamPermissionRoleFieldSchema } from '@app/iam/permission-role';
import { IamRoleFieldSchema } from '@app/iam/role';
import { IamRoleAccountFieldSchema } from '@app/iam/role-account';
import { IamTagFieldSchema } from '@app/iam/tag';
import { IamTenantFieldSchema } from '@app/iam/tenant';
import { IamTenantAccountFieldSchema } from '@app/iam/tenant-account';
import { IamUserFieldSchema } from '@app/iam/user';
import { NorthwindShipmentFieldSchema } from '@app/northwind/shipment';
import { OAuthAccessTokenFieldSchema } from '@app/o-auth/access-token';
import { OAuthApplicationFieldSchema } from '@app/o-auth/application';
import { OAuthApplicationClientFieldSchema } from '@app/o-auth/application-client';
import { OAuthAuthorizationCodeFieldSchema } from '@app/o-auth/authorization-code';
import { OAuthClientFieldSchema } from '@app/o-auth/client';
import { OAuthCredentialFieldSchema } from '@app/o-auth/credential';
import { OAuthRefreshTokenFieldSchema } from '@app/o-auth/refresh-token';
import { OAuthScopeFieldSchema } from '@app/o-auth/scope';
import { PartnerPartnerReplicaFieldSchema } from '@app/partner/partner-replica';
import { ProductionPlanningAccountProductionOrderPositionFieldSchema } from '@app/production-planning/account-production-order-position';
import { ProductionPlanningEquipmentFieldSchema } from '@app/production-planning/equipment';
import { ProductionPlanningEquipmentFormatFieldSchema } from '@app/production-planning/equipment-format';
import { ProductionPlanningEquipmentProcessFieldSchema } from '@app/production-planning/equipment-process';
import { ProductionPlanningIssueTypeFieldSchema } from '@app/production-planning/issue-type';
import { ProductionPlanningProcessFieldSchema } from '@app/production-planning/process';
import { ProductionPlanningProductFieldSchema } from '@app/production-planning/product';
import { ProductionPlanningProductionCenterFieldSchema } from '@app/production-planning/production-center';
import { ProductionPlanningProductionOrderHeaderFieldSchema } from '@app/production-planning/production-order-header';
import { ProductionPlanningProductionOrderPositionFieldSchema } from '@app/production-planning/production-order-position';
import { ProductionPlanningProductionOrderPositionEventFieldSchema } from '@app/production-planning/production-order-position-event';
import { ProductionPlanningRoomFieldSchema } from '@app/production-planning/room';
import { ReportingReportFieldSchema } from '@app/reporting/report';
import { ReportingReportCategoryFieldSchema } from '@app/reporting/report-category';
import { ReportingReportFavoriteFieldSchema } from '@app/reporting/report-favorite';
import { SapIntegrationSapEventLogFieldSchema } from '@app/sap-integration/sap-event-log';
import { SapIntegrationSapSyncErrorFieldSchema } from '@app/sap-integration/sap-sync-error';
import { SapIntegrationSapSyncStateFieldSchema } from '@app/sap-integration/sap-sync-state';
import { ToolsCustomFieldDefinitionFieldSchema } from '@app/tools/custom-field-definition';
import { ToolsCustomFieldEntityFieldSchema } from '@app/tools/custom-field-entity';
import { ToolsCustomFieldGroupFieldSchema } from '@app/tools/custom-field-group';
import { ToolsCustomFieldOptionFieldSchema } from '@app/tools/custom-field-option';
import { ToolsKeyValueFieldSchema } from '@app/tools/key-value';
import { ToolsMigrationFieldSchema } from '@app/tools/migration';
import { ToolsProcedureFieldSchema } from '@app/tools/procedure';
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
};
