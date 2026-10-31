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
import { AutomationRulesEngineActionTypeFieldSchema } from '@app/automation/rules-engine-action-type/domain/index.js';
import { AutomationRulesEngineActionFieldSchema } from '@app/automation/rules-engine-action/domain/index.js';
import { AutomationRulesEngineConditionFieldSchema } from '@app/automation/rules-engine-condition/domain/index.js';
import { AutomationRulesEngineDefinitionCellFieldSchema } from '@app/automation/rules-engine-definition-cell/domain/index.js';
import { AutomationRulesEngineDefinitionColumnFieldSchema } from '@app/automation/rules-engine-definition-column/domain/index.js';
import { AutomationRulesEngineDefinitionRowFieldSchema } from '@app/automation/rules-engine-definition-row/domain/index.js';
import { AutomationRulesEngineDefinitionFieldSchema } from '@app/automation/rules-engine-definition/domain/index.js';
import { AutomationRulesEngineEntityFieldSchema } from '@app/automation/rules-engine-entity/domain/index.js';
import { AutomationRulesEngineFieldFieldSchema } from '@app/automation/rules-engine-field/domain/index.js';
import { AutomationRulesEngineOperatorFieldSchema } from '@app/automation/rules-engine-operator/domain/index.js';
import { AutomationRulesEngineRuleFieldSchema } from '@app/automation/rules-engine-rule/domain/index.js';
import { AutomationStateMachineCategoryFieldSchema } from '@app/automation/state-machine-category/domain/index.js';
import { AutomationStateMachineHistoryFieldSchema } from '@app/automation/state-machine-history/domain/index.js';
import { AutomationStateMachineMachineFieldSchema } from '@app/automation/state-machine-machine/domain/index.js';
import { AutomationStateMachineStateFieldSchema } from '@app/automation/state-machine-state/domain/index.js';
import { AutomationStateMachineTransitionRoleFieldSchema } from '@app/automation/state-machine-transition-role/domain/index.js';
import { AutomationStateMachineTransitionFieldSchema } from '@app/automation/state-machine-transition/domain/index.js';
import { BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema } from '@app/business-partner-portal/business-partner-legal-entity/domain/index.js';
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner/domain/index.js';
import { BusinessPartnerPortalExtractionFieldFieldSchema } from '@app/business-partner-portal/extraction-field/domain/index.js';
import { BusinessPartnerPortalExtractionTemplateFieldFieldSchema } from '@app/business-partner-portal/extraction-template-field/domain/index.js';
import { BusinessPartnerPortalLegalEntityContactFieldSchema } from '@app/business-partner-portal/legal-entity-contact/domain/index.js';
import { BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema } from '@app/business-partner-portal/legal-entity-extraction-field/domain/index.js';
import {
  BusinessPartnerPortalLegalEntityCustomFieldValueFieldSchema,
  BusinessPartnerPortalLegalEntityFieldSchema,
} from '@app/business-partner-portal/legal-entity/domain/index.js';
import { BusinessPartnerPortalPartnerAddressFieldSchema } from '@app/business-partner-portal/partner-address/domain/index.js';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain/index.js';
import { BusinessPartnerPortalPartnerExtractionFieldFieldSchema } from '@app/business-partner-portal/partner-extraction-field/domain/index.js';
import { BusinessPartnerPortalPartnerPaymentMethodFieldSchema } from '@app/business-partner-portal/partner-payment-method/domain/index.js';
import { BusinessPartnerPortalPaymentMethodFieldSchema } from '@app/business-partner-portal/payment-method/domain/index.js';
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueFieldSchema,
  BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema,
} from '@app/business-partner-portal/purchase-invoice-header/domain/index.js';
import { BusinessPartnerPortalPurchaseInvoicePositionTaxFieldSchema } from '@app/business-partner-portal/purchase-invoice-position-tax/domain/index.js';
import {
  BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValueFieldSchema,
  BusinessPartnerPortalPurchaseInvoicePositionFieldSchema,
} from '@app/business-partner-portal/purchase-invoice-position/domain/index.js';
import { BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFieldSchema } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/domain/index.js';
import { BusinessPartnerPortalPurchaseInvoiceTraceFieldSchema } from '@app/business-partner-portal/purchase-invoice-trace/domain/index.js';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain/index.js';
import { CommonAdministrativeAreaLevel1FieldSchema } from '@app/common/administrative-area-level-1/domain/index.js';
import { CommonAdministrativeAreaLevel2FieldSchema } from '@app/common/administrative-area-level-2/domain/index.js';
import { CommonAdministrativeAreaLevel3FieldSchema } from '@app/common/administrative-area-level-3/domain/index.js';
import { CommonCountryFieldSchema } from '@app/common/country/domain/index.js';
import { CommonLangFieldSchema } from '@app/common/lang/domain/index.js';
import { DashboardLayoutItemFieldSchema } from '@app/dashboard/layout-item/domain/index.js';
import { DashboardLayoutFieldSchema } from '@app/dashboard/layout/domain/index.js';
import { FiscalPositionFieldSchema } from '@app/fiscal/position/domain/index.js';
import { FiscalTaxGroupFieldSchema } from '@app/fiscal/tax-group/domain/index.js';
import { FiscalTaxPositionFieldSchema } from '@app/fiscal/tax-position/domain/index.js';
import { FiscalTaxFieldSchema } from '@app/fiscal/tax/domain/index.js';
import {
  FixtureCustomFieldChildCustomFieldValueFieldSchema,
  FixtureCustomFieldChildFieldSchema,
} from '@app/fixture/custom-field-child/domain/index.js';
import {
  FixtureCustomFieldParentCustomFieldValueFieldSchema,
  FixtureCustomFieldParentFieldSchema,
} from '@app/fixture/custom-field-parent/domain/index.js';
import { FixtureStatefulItemFieldSchema } from '@app/fixture/stateful-item/domain/index.js';
import { HubAppAccountFieldSchema } from '@app/hub/app-account/domain/index.js';
import { HubAppFieldSchema } from '@app/hub/app/domain/index.js';
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { IamBoundedContextFieldSchema } from '@app/iam/bounded-context/domain/index.js';
import { IamPermissionRoleFieldSchema } from '@app/iam/permission-role/domain/index.js';
import { IamPermissionFieldSchema } from '@app/iam/permission/domain/index.js';
import { IamRoleAccountFieldSchema } from '@app/iam/role-account/domain/index.js';
import { IamRoleFieldSchema } from '@app/iam/role/domain/index.js';
import { IamTagFieldSchema } from '@app/iam/tag/domain/index.js';
import { IamTenantAccountFieldSchema } from '@app/iam/tenant-account/domain/index.js';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain/index.js';
import { IamUserFieldSchema } from '@app/iam/user/domain/index.js';
import { NorthwindShipmentFieldSchema } from '@app/northwind/shipment/domain/index.js';
import { OAuthAccessTokenFieldSchema } from '@app/o-auth/access-token/domain/index.js';
import { OAuthApplicationClientFieldSchema } from '@app/o-auth/application-client/domain/index.js';
import { OAuthApplicationFieldSchema } from '@app/o-auth/application/domain/index.js';
import { OAuthAuthorizationCodeFieldSchema } from '@app/o-auth/authorization-code/domain/index.js';
import { OAuthClientFieldSchema } from '@app/o-auth/client/domain/index.js';
import { OAuthCredentialFieldSchema } from '@app/o-auth/credential/domain/index.js';
import { OAuthRefreshTokenFieldSchema } from '@app/o-auth/refresh-token/domain/index.js';
import { OAuthScopeFieldSchema } from '@app/o-auth/scope/domain/index.js';
import { OAuthSessionFieldSchema } from '@app/o-auth/session/domain/index.js';
import { ProductionPlanningAccountProductionOrderPositionFieldSchema } from '@app/production-planning/account-production-order-position/domain/index.js';
import { ProductionPlanningEquipmentFormatFieldSchema } from '@app/production-planning/equipment-format/domain/index.js';
import { ProductionPlanningEquipmentProcessFieldSchema } from '@app/production-planning/equipment-process/domain/index.js';
import { ProductionPlanningEquipmentFieldSchema } from '@app/production-planning/equipment/domain/index.js';
import { ProductionPlanningIssueTypeFieldSchema } from '@app/production-planning/issue-type/domain/index.js';
import { ProductionPlanningProcessFieldSchema } from '@app/production-planning/process/domain/index.js';
import { ProductionPlanningProductFieldSchema } from '@app/production-planning/product/domain/index.js';
import { ProductionPlanningProductionCenterFieldSchema } from '@app/production-planning/production-center/domain/index.js';
import { ProductionPlanningProductionOrderHeaderFieldSchema } from '@app/production-planning/production-order-header/domain/index.js';
import { ProductionPlanningProductionOrderPositionEventFieldSchema } from '@app/production-planning/production-order-position-event/domain/index.js';
import { ProductionPlanningProductionOrderPositionFieldSchema } from '@app/production-planning/production-order-position/domain/index.js';
import { ProductionPlanningRoomFieldSchema } from '@app/production-planning/room/domain/index.js';
import { QueueManagerQueueLoadSnapshotFieldSchema } from '@app/queue-manager/queue-load-snapshot/domain/index.js';
import { ReportingReportCategoryFieldSchema } from '@app/reporting/report-category/domain/index.js';
import { ReportingReportFavoriteFieldSchema } from '@app/reporting/report-favorite/domain/index.js';
import { ReportingReportFieldSchema } from '@app/reporting/report/domain/index.js';
import { SapIntegrationSapEventLogFieldSchema } from '@app/sap-integration/sap-event-log/domain/index.js';
import { SapIntegrationSapPullRecordFieldSchema } from '@app/sap-integration/sap-pull-record/domain/index.js';
import { SapIntegrationSapPullSourceFieldSchema } from '@app/sap-integration/sap-pull-source/domain/index.js';
import { SapIntegrationSapSyncErrorFieldSchema } from '@app/sap-integration/sap-sync-error/domain/index.js';
import { SapIntegrationSapSyncStateFieldSchema } from '@app/sap-integration/sap-sync-state/domain/index.js';
import { ToolsAssistantConversationFieldSchema } from '@app/tools/assistant-conversation/domain/index.js';
import { ToolsAssistantUsagePolicyFieldSchema } from '@app/tools/assistant-usage-policy/domain/index.js';
import { ToolsAssistantUsageFieldSchema } from '@app/tools/assistant-usage/domain/index.js';
import { ToolsCustomFieldDefinitionFieldSchema } from '@app/tools/custom-field-definition/domain/index.js';
import { ToolsCustomFieldEntityFieldSchema } from '@app/tools/custom-field-entity/domain/index.js';
import { ToolsCustomFieldGroupFieldSchema } from '@app/tools/custom-field-group/domain/index.js';
import { ToolsCustomFieldOptionFieldSchema } from '@app/tools/custom-field-option/domain/index.js';
import { ToolsKeyValueFieldSchema } from '@app/tools/key-value/domain/index.js';
import { ToolsMailboxFieldSchema } from '@app/tools/mailbox/domain/index.js';
import { ToolsMigrationFieldSchema } from '@app/tools/migration/domain/index.js';
import { ToolsProcedureFieldSchema } from '@app/tools/procedure/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

export const auroraFieldSchemas: Record<string, FieldSchema[]> = {
  BusinessPartnerPortalBusinessPartner: BusinessPartnerPortalBusinessPartnerFieldSchema,
  BusinessPartnerPortalLegalEntity: BusinessPartnerPortalLegalEntityFieldSchema,
  BusinessPartnerPortalPartnerContact: BusinessPartnerPortalPartnerContactFieldSchema,
  BusinessPartnerPortalPurchaseInvoiceHeader: BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema,
  BusinessPartnerPortalPurchaseInvoicePosition:
    BusinessPartnerPortalPurchaseInvoicePositionFieldSchema,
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
  CommonAdministrativeAreaLevel1: CommonAdministrativeAreaLevel1FieldSchema,
  CommonAdministrativeAreaLevel2: CommonAdministrativeAreaLevel2FieldSchema,
  CommonAdministrativeAreaLevel3: CommonAdministrativeAreaLevel3FieldSchema,
  FixtureCustomFieldParent: FixtureCustomFieldParentFieldSchema,
  FixtureCustomFieldChild: FixtureCustomFieldChildFieldSchema,
  FixtureCustomFieldParentCustomFieldValue: FixtureCustomFieldParentCustomFieldValueFieldSchema,
  FixtureCustomFieldChildCustomFieldValue: FixtureCustomFieldChildCustomFieldValueFieldSchema,
  BusinessPartnerPortalBusinessPartnerLegalEntity:
    BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema,
  BusinessPartnerPortalLegalEntityContact: BusinessPartnerPortalLegalEntityContactFieldSchema,
  FiscalTaxGroup: FiscalTaxGroupFieldSchema,
  FiscalPosition: FiscalPositionFieldSchema,
  FiscalTax: FiscalTaxFieldSchema,
  FiscalTaxPosition: FiscalTaxPositionFieldSchema,
  BusinessPartnerPortalPaymentMethod: BusinessPartnerPortalPaymentMethodFieldSchema,
  BusinessPartnerPortalPartnerPaymentMethod: BusinessPartnerPortalPartnerPaymentMethodFieldSchema,
  BusinessPartnerPortalPurchaseInvoicePositionTax:
    BusinessPartnerPortalPurchaseInvoicePositionTaxFieldSchema,
  FixtureStatefulItem: FixtureStatefulItemFieldSchema,
  BusinessPartnerPortalPurchaseInvoiceTaxBreakdown:
    BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFieldSchema,
  AutomationStateMachineMachine: AutomationStateMachineMachineFieldSchema,
  AutomationStateMachineCategory: AutomationStateMachineCategoryFieldSchema,
  AutomationStateMachineState: AutomationStateMachineStateFieldSchema,
  AutomationStateMachineTransition: AutomationStateMachineTransitionFieldSchema,
  AutomationStateMachineTransitionRole: AutomationStateMachineTransitionRoleFieldSchema,
  AutomationStateMachineHistory: AutomationStateMachineHistoryFieldSchema,
  OAuthSession: OAuthSessionFieldSchema,
  AutomationRulesEngineEntity: AutomationRulesEngineEntityFieldSchema,
  AutomationRulesEngineField: AutomationRulesEngineFieldFieldSchema,
  AutomationRulesEngineOperator: AutomationRulesEngineOperatorFieldSchema,
  AutomationRulesEngineActionType: AutomationRulesEngineActionTypeFieldSchema,
  AutomationRulesEngineRule: AutomationRulesEngineRuleFieldSchema,
  AutomationRulesEngineCondition: AutomationRulesEngineConditionFieldSchema,
  AutomationRulesEngineAction: AutomationRulesEngineActionFieldSchema,
  BusinessPartnerPortalPurchaseInvoiceTrace: BusinessPartnerPortalPurchaseInvoiceTraceFieldSchema,
  AutomationRulesEngineDefinition: AutomationRulesEngineDefinitionFieldSchema,
  AutomationRulesEngineDefinitionColumn: AutomationRulesEngineDefinitionColumnFieldSchema,
  AutomationRulesEngineDefinitionRow: AutomationRulesEngineDefinitionRowFieldSchema,
  AutomationRulesEngineDefinitionCell: AutomationRulesEngineDefinitionCellFieldSchema,
  SapIntegrationSapPullSource: SapIntegrationSapPullSourceFieldSchema,
  SapIntegrationSapPullRecord: SapIntegrationSapPullRecordFieldSchema,
  BusinessPartnerPortalPartnerAddress: BusinessPartnerPortalPartnerAddressFieldSchema,
  BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValue:
    BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueFieldSchema,
  BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValue:
    BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValueFieldSchema,
  BusinessPartnerPortalExtractionField: BusinessPartnerPortalExtractionFieldFieldSchema,
  BusinessPartnerPortalExtractionTemplateField:
    BusinessPartnerPortalExtractionTemplateFieldFieldSchema,
  BusinessPartnerPortalLegalEntityExtractionField:
    BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema,
  BusinessPartnerPortalPartnerExtractionField:
    BusinessPartnerPortalPartnerExtractionFieldFieldSchema,
  BusinessPartnerPortalLegalEntityCustomFieldValue:
    BusinessPartnerPortalLegalEntityCustomFieldValueFieldSchema,
  ToolsMailbox: ToolsMailboxFieldSchema,
  QueueManagerQueueLoadSnapshot: QueueManagerQueueLoadSnapshotFieldSchema,
  ToolsAssistantUsagePolicy: ToolsAssistantUsagePolicyFieldSchema,
  ToolsAssistantUsage: ToolsAssistantUsageFieldSchema,
  ToolsAssistantConversation: ToolsAssistantConversationFieldSchema,
};
