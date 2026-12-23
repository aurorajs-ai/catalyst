/**
 * @aurora-catalyst-generated
 * @source blueprint/packages
 *
 * Composed from the installed package manifests on every render. Register project entries in
 * project.composition.ts instead of editing this file.
 */
import { AuditingDataChangeFieldSchema } from '@app/auditing/data-change/domain/index.js';
import { AuditingHttpCommunicationFieldSchema } from '@app/auditing/http-communication/domain/index.js';
import { AutomationRulesEngineActionTypeFieldSchema } from '@app/automation/rules-engine-action-type/domain/index.js';
import { AutomationRulesEngineActionFieldSchema } from '@app/automation/rules-engine-action/domain/index.js';
import { AutomationRulesEngineConditionFieldSchema } from '@app/automation/rules-engine-condition/domain/index.js';
import { AutomationRulesEngineDecisionFieldSchema } from '@app/automation/rules-engine-decision/domain/index.js';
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
import { OAuthAccessTokenFieldSchema } from '@app/o-auth/access-token/domain/index.js';
import { OAuthApplicationClientFieldSchema } from '@app/o-auth/application-client/domain/index.js';
import { OAuthApplicationFieldSchema } from '@app/o-auth/application/domain/index.js';
import { OAuthAuthorizationCodeFieldSchema } from '@app/o-auth/authorization-code/domain/index.js';
import { OAuthBrowserSessionFieldSchema } from '@app/o-auth/browser-session/domain/index.js';
import { OAuthClientFieldSchema } from '@app/o-auth/client/domain/index.js';
import { OAuthCredentialFieldSchema } from '@app/o-auth/credential/domain/index.js';
import { OAuthRefreshTokenFieldSchema } from '@app/o-auth/refresh-token/domain/index.js';
import { OAuthScopeFieldSchema } from '@app/o-auth/scope/domain/index.js';
import { OAuthSessionFieldSchema } from '@app/o-auth/session/domain/index.js';
import { QueueManagerQueueLoadSnapshotFieldSchema } from '@app/queue-manager/queue-load-snapshot/domain/index.js';
import { ReportingReportCategoryFieldSchema } from '@app/reporting/report-category/domain/index.js';
import { ReportingReportFavoriteFieldSchema } from '@app/reporting/report-favorite/domain/index.js';
import { ReportingReportFieldSchema } from '@app/reporting/report/domain/index.js';
import { SapIntegrationSapEventLogFieldSchema } from '@app/sap-integration/sap-event-log/domain/index.js';
import { SapIntegrationSapPullRecordFieldSchema } from '@app/sap-integration/sap-pull-record/domain/index.js';
import { SapIntegrationSapPullSourceFieldSchema } from '@app/sap-integration/sap-pull-source/domain/index.js';
import { SapIntegrationSapSyncErrorFieldSchema } from '@app/sap-integration/sap-sync-error/domain/index.js';
import { SapIntegrationSapSyncStateFieldSchema } from '@app/sap-integration/sap-sync-state/domain/index.js';
import { ToolsAgentActivationFieldSchema } from '@app/tools/agent-activation/domain/index.js';
import { ToolsAgentBatteryResultFieldSchema } from '@app/tools/agent-battery-result/domain/index.js';
import { ToolsAgentBatteryRunFieldSchema } from '@app/tools/agent-battery-run/domain/index.js';
import { ToolsAgentCaseFieldSchema } from '@app/tools/agent-case/domain/index.js';
import { ToolsAgentCorrectionFieldSchema } from '@app/tools/agent-correction/domain/index.js';
import { ToolsAgentMajorFieldSchema } from '@app/tools/agent-major/domain/index.js';
import { ToolsAgentRunFieldSchema } from '@app/tools/agent-run/domain/index.js';
import { ToolsAgentVersionFieldSchema } from '@app/tools/agent-version/domain/index.js';
import { ToolsAgentFieldSchema } from '@app/tools/agent/domain/index.js';
import { ToolsAssistantConversationFieldSchema } from '@app/tools/assistant-conversation/domain/index.js';
import { ToolsAssistantUsagePolicyFieldSchema } from '@app/tools/assistant-usage-policy/domain/index.js';
import { ToolsAssistantUsageFieldSchema } from '@app/tools/assistant-usage/domain/index.js';
import { ToolsCustomFieldDefinitionFieldSchema } from '@app/tools/custom-field-definition/domain/index.js';
import { ToolsCustomFieldEntityFieldSchema } from '@app/tools/custom-field-entity/domain/index.js';
import { ToolsCustomFieldGroupFieldSchema } from '@app/tools/custom-field-group/domain/index.js';
import { ToolsCustomFieldOptionFieldSchema } from '@app/tools/custom-field-option/domain/index.js';
import { ToolsFileStorageFieldSchema } from '@app/tools/file-storage/domain/index.js';
import { ToolsKeyValueFieldSchema } from '@app/tools/key-value/domain/index.js';
import { ToolsMailboxFieldSchema } from '@app/tools/mailbox/domain/index.js';
import { ToolsMigrationFieldSchema } from '@app/tools/migration/domain/index.js';
import { ToolsProcedureFieldSchema } from '@app/tools/procedure/domain/index.js';
import { ToolsTableViewFieldSchema } from '@app/tools/table-view/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';
import { projectFieldSchemas, projectMcpModules } from '../../project.composition.js';

/**
 * Assembly point of `aggregateName` -> `FieldSchema[]`, forwarded through `CoreModule.forRoot()` to
 * the masked-property query guard. Every aggregate is registered, not only those declaring a
 * secret: the guard walks relation edges through the PARENT's schema, so an unregistered parent
 * leaves every masked child behind it queryable. Each key is the `aggregateName` of the generated
 * repository; imports go through each module's public `domain` barrel. It lives in @config/
 * because it imports from `@app/**` (HR-PORTS-001).
 */
export const auroraFieldSchemas: Record<string, FieldSchema[]> = {
  QueueManagerQueueLoadSnapshot: QueueManagerQueueLoadSnapshotFieldSchema,
  AuditingDataChange: AuditingDataChangeFieldSchema,
  AuditingHttpCommunication: AuditingHttpCommunicationFieldSchema,
  ToolsAgent: ToolsAgentFieldSchema,
  ToolsAgentActivation: ToolsAgentActivationFieldSchema,
  ToolsAgentBatteryResult: ToolsAgentBatteryResultFieldSchema,
  ToolsAgentBatteryRun: ToolsAgentBatteryRunFieldSchema,
  ToolsAgentCase: ToolsAgentCaseFieldSchema,
  ToolsAgentCorrection: ToolsAgentCorrectionFieldSchema,
  ToolsAgentMajor: ToolsAgentMajorFieldSchema,
  ToolsAgentRun: ToolsAgentRunFieldSchema,
  ToolsAgentVersion: ToolsAgentVersionFieldSchema,
  ToolsAssistantConversation: ToolsAssistantConversationFieldSchema,
  ToolsAssistantUsage: ToolsAssistantUsageFieldSchema,
  ToolsAssistantUsagePolicy: ToolsAssistantUsagePolicyFieldSchema,
  ToolsCustomFieldDefinition: ToolsCustomFieldDefinitionFieldSchema,
  ToolsCustomFieldEntity: ToolsCustomFieldEntityFieldSchema,
  ToolsCustomFieldGroup: ToolsCustomFieldGroupFieldSchema,
  ToolsCustomFieldOption: ToolsCustomFieldOptionFieldSchema,
  ToolsFileStorage: ToolsFileStorageFieldSchema,
  ToolsKeyValue: ToolsKeyValueFieldSchema,
  ToolsMailbox: ToolsMailboxFieldSchema,
  ToolsMigration: ToolsMigrationFieldSchema,
  ToolsProcedure: ToolsProcedureFieldSchema,
  ToolsTableView: ToolsTableViewFieldSchema,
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
  OAuthAccessToken: OAuthAccessTokenFieldSchema,
  OAuthApplication: OAuthApplicationFieldSchema,
  OAuthApplicationClient: OAuthApplicationClientFieldSchema,
  OAuthAuthorizationCode: OAuthAuthorizationCodeFieldSchema,
  OAuthBrowserSession: OAuthBrowserSessionFieldSchema,
  OAuthClient: OAuthClientFieldSchema,
  OAuthCredential: OAuthCredentialFieldSchema,
  OAuthRefreshToken: OAuthRefreshTokenFieldSchema,
  OAuthScope: OAuthScopeFieldSchema,
  OAuthSession: OAuthSessionFieldSchema,
  AutomationRulesEngineAction: AutomationRulesEngineActionFieldSchema,
  AutomationRulesEngineActionType: AutomationRulesEngineActionTypeFieldSchema,
  AutomationRulesEngineCondition: AutomationRulesEngineConditionFieldSchema,
  AutomationRulesEngineDecision: AutomationRulesEngineDecisionFieldSchema,
  AutomationRulesEngineDefinition: AutomationRulesEngineDefinitionFieldSchema,
  AutomationRulesEngineDefinitionCell: AutomationRulesEngineDefinitionCellFieldSchema,
  AutomationRulesEngineDefinitionColumn: AutomationRulesEngineDefinitionColumnFieldSchema,
  AutomationRulesEngineDefinitionRow: AutomationRulesEngineDefinitionRowFieldSchema,
  AutomationRulesEngineEntity: AutomationRulesEngineEntityFieldSchema,
  AutomationRulesEngineField: AutomationRulesEngineFieldFieldSchema,
  AutomationRulesEngineOperator: AutomationRulesEngineOperatorFieldSchema,
  AutomationRulesEngineRule: AutomationRulesEngineRuleFieldSchema,
  AutomationStateMachineCategory: AutomationStateMachineCategoryFieldSchema,
  AutomationStateMachineHistory: AutomationStateMachineHistoryFieldSchema,
  AutomationStateMachineMachine: AutomationStateMachineMachineFieldSchema,
  AutomationStateMachineState: AutomationStateMachineStateFieldSchema,
  AutomationStateMachineTransition: AutomationStateMachineTransitionFieldSchema,
  AutomationStateMachineTransitionRole: AutomationStateMachineTransitionRoleFieldSchema,
  CommonAdministrativeAreaLevel1: CommonAdministrativeAreaLevel1FieldSchema,
  CommonAdministrativeAreaLevel2: CommonAdministrativeAreaLevel2FieldSchema,
  CommonAdministrativeAreaLevel3: CommonAdministrativeAreaLevel3FieldSchema,
  CommonCountry: CommonCountryFieldSchema,
  CommonLang: CommonLangFieldSchema,
  DashboardLayout: DashboardLayoutFieldSchema,
  DashboardLayoutItem: DashboardLayoutItemFieldSchema,
  FiscalPosition: FiscalPositionFieldSchema,
  FiscalTax: FiscalTaxFieldSchema,
  FiscalTaxGroup: FiscalTaxGroupFieldSchema,
  FiscalTaxPosition: FiscalTaxPositionFieldSchema,
  HubApp: HubAppFieldSchema,
  HubAppAccount: HubAppAccountFieldSchema,
  ReportingReport: ReportingReportFieldSchema,
  ReportingReportCategory: ReportingReportCategoryFieldSchema,
  ReportingReportFavorite: ReportingReportFavoriteFieldSchema,
  SapIntegrationSapEventLog: SapIntegrationSapEventLogFieldSchema,
  SapIntegrationSapPullRecord: SapIntegrationSapPullRecordFieldSchema,
  SapIntegrationSapPullSource: SapIntegrationSapPullSourceFieldSchema,
  SapIntegrationSapSyncError: SapIntegrationSapSyncErrorFieldSchema,
  SapIntegrationSapSyncState: SapIntegrationSapSyncStateFieldSchema,
  BusinessPartnerPortalBusinessPartner: BusinessPartnerPortalBusinessPartnerFieldSchema,
  BusinessPartnerPortalBusinessPartnerLegalEntity:
    BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema,
  BusinessPartnerPortalExtractionField: BusinessPartnerPortalExtractionFieldFieldSchema,
  BusinessPartnerPortalExtractionTemplateField:
    BusinessPartnerPortalExtractionTemplateFieldFieldSchema,
  BusinessPartnerPortalLegalEntity: BusinessPartnerPortalLegalEntityFieldSchema,
  BusinessPartnerPortalLegalEntityCustomFieldValue:
    BusinessPartnerPortalLegalEntityCustomFieldValueFieldSchema,
  BusinessPartnerPortalLegalEntityContact: BusinessPartnerPortalLegalEntityContactFieldSchema,
  BusinessPartnerPortalLegalEntityExtractionField:
    BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema,
  BusinessPartnerPortalPartnerAddress: BusinessPartnerPortalPartnerAddressFieldSchema,
  BusinessPartnerPortalPartnerContact: BusinessPartnerPortalPartnerContactFieldSchema,
  BusinessPartnerPortalPartnerExtractionField:
    BusinessPartnerPortalPartnerExtractionFieldFieldSchema,
  BusinessPartnerPortalPartnerPaymentMethod: BusinessPartnerPortalPartnerPaymentMethodFieldSchema,
  BusinessPartnerPortalPaymentMethod: BusinessPartnerPortalPaymentMethodFieldSchema,
  BusinessPartnerPortalPurchaseInvoiceHeader: BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema,
  BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValue:
    BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueFieldSchema,
  BusinessPartnerPortalPurchaseInvoicePosition:
    BusinessPartnerPortalPurchaseInvoicePositionFieldSchema,
  BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValue:
    BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValueFieldSchema,
  BusinessPartnerPortalPurchaseInvoicePositionTax:
    BusinessPartnerPortalPurchaseInvoicePositionTaxFieldSchema,
  BusinessPartnerPortalPurchaseInvoiceTaxBreakdown:
    BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFieldSchema,
  BusinessPartnerPortalPurchaseInvoiceTrace: BusinessPartnerPortalPurchaseInvoiceTraceFieldSchema,
  BusinessPartnerPortalSupplierDocument: BusinessPartnerPortalSupplierDocumentFieldSchema,
  ...projectFieldSchemas,
};

/**
 * Assembly point of the MCP module entries (`hasMcp: true`) the MCP server lists: the entries of your
 * own modules, registered by `catalyst generate` in `projectMcpModules` of `project.composition.ts`.
 */
export const auroraMcpModules = [...projectMcpModules];
