/*
 * -------------------------------------------------------
 * THIS FILE WAS AUTOMATICALLY GENERATED (DO NOT MODIFY)
 * -------------------------------------------------------
 */

/* tslint:disable */
/* eslint-disable */

export enum AuditingDataChangeEventEnum {
  CREATED = 'CREATED',
  BULK_CREATED = 'BULK_CREATED',
  UPDATED = 'UPDATED',
  BULK_UPDATED = 'BULK_UPDATED',
  UPSERTED = 'UPSERTED',
  DELETED = 'DELETED',
  BULK_DELETED = 'BULK_DELETED',
}

export enum AuditingDataChangeActorKindEnum {
  ACCOUNT = 'ACCOUNT',
  SYSTEM = 'SYSTEM',
  ANONYMOUS = 'ANONYMOUS',
}

export enum AuditingHttpCommunicationCaptureLevelEnum {
  METADATA = 'METADATA',
  PAYLOAD = 'PAYLOAD',
}

export enum AuditingHttpCommunicationActorKindEnum {
  ACCOUNT = 'ACCOUNT',
  SYSTEM = 'SYSTEM',
  ANONYMOUS = 'ANONYMOUS',
}

export enum AutomationRulesEngineDefinitionColumnKindEnum {
  CONDITION = 'CONDITION',
  ACTION = 'ACTION',
}

export enum AutomationRulesEngineFieldValueTypeEnum {
  TEXT = 'TEXT',
  NUMBER = 'NUMBER',
  OPTIONS = 'OPTIONS',
  REFERENCE = 'REFERENCE',
  BOOLEAN = 'BOOLEAN',
}

export enum AutomationRulesEngineOperatorValueKindEnum {
  NONE = 'NONE',
  SINGLE = 'SINGLE',
  LIST = 'LIST',
}

export enum AutomationRulesEngineOperatorValueTypesEnum {
  TEXT = 'TEXT',
  NUMBER = 'NUMBER',
  OPTIONS = 'OPTIONS',
  REFERENCE = 'REFERENCE',
  BOOLEAN = 'BOOLEAN',
}

export enum BusinessPartnerPortalBusinessPartnerTypeEnum {
  CUSTOMER = 'CUSTOMER',
  SUPPLIER = 'SUPPLIER',
  VENDOR = 'VENDOR',
  AFFILIATE = 'AFFILIATE',
  PARTNER = 'PARTNER',
  OTHER = 'OTHER',
}

export enum BusinessPartnerPortalExtractionFieldScopeEnum {
  HEADER = 'HEADER',
  LINE = 'LINE',
}

export enum BusinessPartnerPortalExtractionFieldOriginEnum {
  FIXED = 'FIXED',
  CUSTOM = 'CUSTOM',
}

export enum BusinessPartnerPortalLegalEntityContactNotificationTypesEnum {
  DUPLICATE_INVOICE = 'DUPLICATE_INVOICE',
  BLOCKED_WITHOUT_SUPPLIER = 'BLOCKED_WITHOUT_SUPPLIER',
  INVOICE_IN_REVIEW = 'INVOICE_IN_REVIEW',
  SAP_SEND_ERROR = 'SAP_SEND_ERROR',
  HOLD_RELEASED = 'HOLD_RELEASED',
  INCOMPLETE_LEGAL_ENTITY_CONFIGURATION = 'INCOMPLETE_LEGAL_ENTITY_CONFIGURATION',
  SUPPLIER_TIN_MISMATCH = 'SUPPLIER_TIN_MISMATCH',
}

export enum BusinessPartnerPortalPartnerAddressTypeEnum {
  BILLING = 'BILLING',
  SHIPPING = 'SHIPPING',
  OFFICE = 'OFFICE',
  WAREHOUSE = 'WAREHOUSE',
  HEADQUARTERS = 'HEADQUARTERS',
  OTHER = 'OTHER',
}

export enum BusinessPartnerPortalPaymentMethodTypeEnum {
  ELECTRONIC = 'ELECTRONIC',
  CASH = 'CASH',
  CHECK = 'CHECK',
  CARD = 'CARD',
  WIRE = 'WIRE',
  DIRECT_DEBIT = 'DIRECT_DEBIT',
  DIGITAL_WALLET = 'DIGITAL_WALLET',
  OTHER = 'OTHER',
}

export enum BusinessPartnerPortalPaymentMethodDirectionEnum {
  INCOMING = 'INCOMING',
  OUTGOING = 'OUTGOING',
}

export enum BusinessPartnerPortalPurchaseInvoiceHeaderIssuesEnum {
  SUPPLIER_TIN_MISMATCH = 'SUPPLIER_TIN_MISMATCH',
  CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY = 'CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY',
  SEVERAL_SUPPLIERS = 'SEVERAL_SUPPLIERS',
  REQUIRED_FIELDS_MISSING = 'REQUIRED_FIELDS_MISSING',
  TAX_ERROR = 'TAX_ERROR',
  DOUBTFUL_DOCUMENT = 'DOUBTFUL_DOCUMENT',
  EXTRACTION_FAILED = 'EXTRACTION_FAILED',
  EXTENDING_FAILED = 'EXTENDING_FAILED',
  RULE_REVIEW = 'RULE_REVIEW',
  WITHOUT_SUPPLIER = 'WITHOUT_SUPPLIER',
  DUPLICATED = 'DUPLICATED',
  HELD = 'HELD',
  ARCHIVE_FAILED = 'ARCHIVE_FAILED',
  TIMEOUT = 'TIMEOUT',
  SEND_ERP_ERROR = 'SEND_ERP_ERROR',
}

export enum BusinessPartnerPortalPurchaseInvoiceHeaderPreviewTinVerdictEnum {
  MATCH = 'MATCH',
  MISMATCH = 'MISMATCH',
  NO_VERDICT = 'NO_VERDICT',
}

export enum BusinessPartnerPortalPurchaseInvoiceReviewWarningCodeEnum {
  TAX_UNMATCHED = 'TAX_UNMATCHED',
  TAX_AMBIGUOUS = 'TAX_AMBIGUOUS',
  TAX_AMOUNT_MISMATCH = 'TAX_AMOUNT_MISMATCH',
  TOTAL_AMOUNT_MISMATCH = 'TOTAL_AMOUNT_MISMATCH',
  SUPPLIER_TIN_MISMATCH = 'SUPPLIER_TIN_MISMATCH',
  CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY = 'CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY',
  UNASSIGNED_READ_TAX_BREAKDOWN = 'UNASSIGNED_READ_TAX_BREAKDOWN',
  LEGAL_ENTITY_TIN_MISMATCH = 'LEGAL_ENTITY_TIN_MISMATCH',
  DOUBT_REASON = 'DOUBT_REASON',
  DOUBT_ACTION = 'DOUBT_ACTION',
}

export enum BusinessPartnerPortalPurchaseInvoiceHeaderPreviewLegalEntityTinVerdictEnum {
  WITHOUT_LEGAL_ENTITY = 'WITHOUT_LEGAL_ENTITY',
  MATCH = 'MATCH',
  MISMATCH = 'MISMATCH',
  NO_VERDICT = 'NO_VERDICT',
}

export enum BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum {
  EXTRACTION_HANDLER_ERROR = 'EXTRACTION_HANDLER_ERROR',
  SUPPLIER_DATA_COPIED = 'SUPPLIER_DATA_COPIED',
  LEGAL_ENTITY_DATA_COPIED = 'LEGAL_ENTITY_DATA_COPIED',
  SUPPLIER_TIN_MISMATCH = 'SUPPLIER_TIN_MISMATCH',
  CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY = 'CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY',
  SUPPLIER_NAME_TIEBREAK = 'SUPPLIER_NAME_TIEBREAK',
  TAX_UNMATCHED = 'TAX_UNMATCHED',
  TAX_AMBIGUOUS = 'TAX_AMBIGUOUS',
  TAX_AMOUNT_MISMATCH = 'TAX_AMOUNT_MISMATCH',
  TOTAL_AMOUNT_MISMATCH = 'TOTAL_AMOUNT_MISMATCH',
  LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED = 'LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED',
  TAX_RATE_DEDUCED = 'TAX_RATE_DEDUCED',
  PDF_FORWARD_FAILED = 'PDF_FORWARD_FAILED',
  EXTRACTION_STEP_TWO_REQUESTED = 'EXTRACTION_STEP_TWO_REQUESTED',
  EXTRACTION_STEP_TWO_FIELDS_READ = 'EXTRACTION_STEP_TWO_FIELDS_READ',
  REQUIRED_EXTRACTION_FIELDS_MISSING = 'REQUIRED_EXTRACTION_FIELDS_MISSING',
  SENT_TO_ERP = 'SENT_TO_ERP',
  SEND_FAILED = 'SEND_FAILED',
  ARCHIVED = 'ARCHIVED',
  ARCHIVE_FAILED = 'ARCHIVE_FAILED',
}

export enum BusinessPartnerPortalSupplierDocumentReceptionChannelEnum {
  EMAIL = 'EMAIL',
  MANUAL = 'MANUAL',
  PORTAL = 'PORTAL',
}

export enum BusinessPartnerPortalSupplierDocumentDocumentTypeEnum {
  INVOICE = 'INVOICE',
  CREDIT_NOTE = 'CREDIT_NOTE',
  DEBIT_NOTE = 'DEBIT_NOTE',
  PROFORMA = 'PROFORMA',
  OTHER = 'OTHER',
}

export enum BusinessPartnerPortalSupplierDocumentStatusEnum {
  PENDING_UPLOAD = 'PENDING_UPLOAD',
  UPLOADED = 'UPLOADED',
  VALIDATED = 'VALIDATED',
  SENT_FOR_PROCESSING = 'SENT_FOR_PROCESSING',
  PROCESSING = 'PROCESSING',
  PROCESSED = 'PROCESSED',
  LINKED = 'LINKED',
  ERROR = 'ERROR',
  REJECTED = 'REJECTED',
  DISCARDED = 'DISCARDED',
}

export enum BusinessPartnerPortalSupplierDocumentClassificationEnum {
  INVOICE = 'INVOICE',
  DOUBTFUL = 'DOUBTFUL',
  NOT_INVOICE = 'NOT_INVOICE',
}

export enum CommonAdministrativeAreaLevel1MapTypeEnum {
  ROADMAP = 'ROADMAP',
  SATELLITE = 'SATELLITE',
  HYBRID = 'HYBRID',
  TERRAIN = 'TERRAIN',
}

export enum CommonAdministrativeAreaLevel2MapTypeEnum {
  ROADMAP = 'ROADMAP',
  SATELLITE = 'SATELLITE',
  HYBRID = 'HYBRID',
  TERRAIN = 'TERRAIN',
}

export enum CommonAdministrativeAreaLevel3MapTypeEnum {
  ROADMAP = 'ROADMAP',
  SATELLITE = 'SATELLITE',
  HYBRID = 'HYBRID',
  TERRAIN = 'TERRAIN',
}

export enum CommonCountryMapTypeEnum {
  ROADMAP = 'ROADMAP',
  SATELLITE = 'SATELLITE',
  HYBRID = 'HYBRID',
  TERRAIN = 'TERRAIN',
}

export enum CommonLangDirEnum {
  LTR = 'LTR',
  RTL = 'RTL',
}

export enum FiscalTaxCategoryEnum {
  STANDARD_VAT = 'STANDARD_VAT',
  EXEMPT_VAT = 'EXEMPT_VAT',
  INTRA_COMMUNITY = 'INTRA_COMMUNITY',
  REVERSE_CHARGE = 'REVERSE_CHARGE',
  EQUIVALENCE_SURCHARGE = 'EQUIVALENCE_SURCHARGE',
  WITHHOLDING = 'WITHHOLDING',
  RENTAL_WITHHOLDING = 'RENTAL_WITHHOLDING',
  PASS_THROUGH = 'PASS_THROUGH',
  EXPORT = 'EXPORT',
  EU_CONSUMER_VAT = 'EU_CONSUMER_VAT',
  IMPORT_CUSTOMS = 'IMPORT_CUSTOMS',
  IMPORT_SERVICES = 'IMPORT_SERVICES',
  IMPORT_PENDING_CUSTOMS = 'IMPORT_PENDING_CUSTOMS',
  AGRICULTURE = 'AGRICULTURE',
}

export enum FiscalTaxScopeEnum {
  PURCHASES = 'PURCHASES',
  SALES = 'SALES',
}

export enum IamAccountTypeEnum {
  USER = 'USER',
  SERVICE = 'SERVICE',
}

export enum OAuthApplicationTokenEndpointAuthMethodEnum {
  NONE = 'NONE',
  CLIENT_SECRET_BASIC = 'CLIENT_SECRET_BASIC',
}

export enum OAuthClientGrantTypeEnum {
  AUTHORIZATION_CODE = 'AUTHORIZATION_CODE',
  CLIENT_CREDENTIALS = 'CLIENT_CREDENTIALS',
  REFRESH_TOKEN = 'REFRESH_TOKEN',
}

export enum OAuthCredentialGrantTypeEnum {
  PASSWORD = 'PASSWORD',
  REFRESH_TOKEN = 'REFRESH_TOKEN',
  AUTHORIZATION_CODE = 'AUTHORIZATION_CODE',
  IMPERSONATION = 'IMPERSONATION',
  CLIENT_CREDENTIALS = 'CLIENT_CREDENTIALS',
}

export enum QueueManagerQueueLoadState {
  RELAXED = 'RELAXED',
  BUSY = 'BUSY',
  SATURATED = 'SATURATED',
  NO_WORKERS = 'NO_WORKERS',
}

export enum QueueManagerQueueLoadHistoryRange {
  DAY_1 = 'DAY_1',
  DAYS_7 = 'DAYS_7',
  DAYS_15 = 'DAYS_15',
  DAYS_30 = 'DAYS_30',
}

export enum ReportingReportFilterOperatorEnum {
  eq = 'eq',
  gte = 'gte',
  within = 'within',
}

export enum ReportingReportFilterWidgetEnum {
  dateRange = 'dateRange',
}

export enum ReportingReportResultModeEnum {
  client = 'client',
  server = 'server',
}

export enum SapIntegrationSapEventLogStatusEnum {
  RECEIVED = 'RECEIVED',
  PROCESSED = 'PROCESSED',
  DEAD_LETTERED = 'DEAD_LETTERED',
}

export enum SapIntegrationSapPullRecordStatusEnum {
  PENDING = 'PENDING',
  PROCESSED = 'PROCESSED',
  FAILED = 'FAILED',
}

export enum SapIntegrationSapSyncErrorSourceEnum {
  EVENT_MESH = 'EVENT_MESH',
  POLLING = 'POLLING',
}

export enum SapIntegrationSapSyncErrorStageEnum {
  FETCH = 'FETCH',
  PROJECT = 'PROJECT',
}

export enum ToolsAgentBatteryRunStatusEnum {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export enum ToolsAgentCorrectionStatusEnum {
  PENDING = 'PENDING',
  AGENT_ERROR = 'AGENT_ERROR',
  DISCARDED = 'DISCARDED',
}

export enum ToolsAgentMajorStateEnum {
  READY = 'READY',
  ERROR = 'ERROR',
}

export enum ToolsAgentRunStatusEnum {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export enum ToolsAgentVersionStatusEnum {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  RETIRED = 'RETIRED',
}

export enum ToolsAssistantConversationCoverageEnum {
  ANSWERED = 'ANSWERED',
  PARTIAL = 'PARTIAL',
  NOT_FOUND = 'NOT_FOUND',
}

export enum ToolsAssistantConversationModelHostingEnum {
  HOSTED = 'HOSTED',
  SELF_HOSTED = 'SELF_HOSTED',
}

export enum ToolsAssistantConversationFeedbackEnum {
  USEFUL = 'USEFUL',
  NOT_USEFUL = 'NOT_USEFUL',
}

export enum ToolsAssistantConversationFeedbackReasonEnum {
  MISSING_INFO = 'MISSING_INFO',
  INCORRECT = 'INCORRECT',
  UNCLEAR = 'UNCLEAR',
}

export enum ToolsCustomFieldDefinitionTypeEnum {
  TEXT = 'TEXT',
  NUMBER = 'NUMBER',
  DATE = 'DATE',
  BOOLEAN = 'BOOLEAN',
  SELECT = 'SELECT',
  MULTISELECT = 'MULTISELECT',
  ENCRYPTED = 'ENCRYPTED',
}

export enum ToolsFileStorageProviderEnum {
  SFTP = 'SFTP',
}

export enum ToolsFileStorageStatusEnum {
  CONFIGURED = 'CONFIGURED',
  CONNECTION_ERROR = 'CONNECTION_ERROR',
  VERIFIED = 'VERIFIED',
}

export enum ToolsKeyValueTypeEnum {
  ARRAY = 'ARRAY',
  BOOLEAN = 'BOOLEAN',
  DATE = 'DATE',
  NUMBER = 'NUMBER',
  OBJECT = 'OBJECT',
  SECRET = 'SECRET',
  STRING = 'STRING',
  TIME = 'TIME',
  TIMESTAMP = 'TIMESTAMP',
}

export enum ToolsMailboxDirectionEnum {
  INBOUND = 'INBOUND',
  OUTBOUND = 'OUTBOUND',
}

export enum ToolsMailboxInboundProviderEnum {
  GOOGLE = 'GOOGLE',
  IMAP = 'IMAP',
  MICROSOFT_365 = 'MICROSOFT_365',
}

export enum ToolsMailboxInboundStatusEnum {
  CONFIGURED = 'CONFIGURED',
  CONNECTION_ERROR = 'CONNECTION_ERROR',
  VERIFIED = 'VERIFIED',
}

export enum ToolsMailboxOutboundProviderEnum {
  GOOGLE = 'GOOGLE',
  MICROSOFT_365 = 'MICROSOFT_365',
  SMTP = 'SMTP',
}

export enum ToolsMailboxOutboundStatusEnum {
  CONFIGURED = 'CONFIGURED',
  CONNECTION_ERROR = 'CONNECTION_ERROR',
  VERIFIED = 'VERIFIED',
}

export enum ToolsProcedureTypeEnum {
  FUNCTION = 'FUNCTION',
  PROCEDURE = 'PROCEDURE',
  TRIGGER = 'TRIGGER',
}

export enum CoreLangDir {
  LTR = 'LTR',
  RTL = 'RTL',
}

export enum CoreSearchKeyLang {
  id = 'id',
  iso6392 = 'iso6392',
  iso6393 = 'iso6393',
  ietf = 'ietf',
}

export interface AuditingCreateDataChangeInput {
  id: string;
  event: AuditingDataChangeEventEnum;
  modelPath: GraphQLString;
  modelName: GraphQLString;
  auditableId?: Nullable<string>;
  oldValue?: Nullable<JSON>;
  newValue?: Nullable<JSON>;
  actorKind?: Nullable<AuditingDataChangeActorKindEnum>;
  actorId?: Nullable<GraphQLString>;
  impersonatedBy?: Nullable<string>;
  tenantIds: string[];
  correlationId: GraphQLString;
}

export interface AuditingUpdateDataChangeByIdInput {
  id: string;
  event?: Nullable<AuditingDataChangeEventEnum>;
  modelPath?: Nullable<GraphQLString>;
  modelName?: Nullable<GraphQLString>;
  auditableId?: Nullable<string>;
  oldValue?: Nullable<JSON>;
  newValue?: Nullable<JSON>;
  actorKind?: Nullable<AuditingDataChangeActorKindEnum>;
  actorId?: Nullable<GraphQLString>;
  impersonatedBy?: Nullable<string>;
  tenantIds?: Nullable<string[]>;
  correlationId?: Nullable<GraphQLString>;
}

export interface AuditingUpdateDataChangesInput {
  id?: Nullable<string>;
  event?: Nullable<AuditingDataChangeEventEnum>;
  modelPath?: Nullable<GraphQLString>;
  modelName?: Nullable<GraphQLString>;
  auditableId?: Nullable<string>;
  oldValue?: Nullable<JSON>;
  newValue?: Nullable<JSON>;
  actorKind?: Nullable<AuditingDataChangeActorKindEnum>;
  actorId?: Nullable<GraphQLString>;
  impersonatedBy?: Nullable<string>;
  tenantIds?: Nullable<string[]>;
  correlationId?: Nullable<GraphQLString>;
}

export interface AuditingCreateHttpCommunicationInput {
  id: string;
  system: GraphQLString;
  captureLevel: AuditingHttpCommunicationCaptureLevelEnum;
  method: GraphQLString;
  url: GraphQLString;
  status?: Nullable<GraphQLInt>;
  durationMs: GraphQLInt;
  error?: Nullable<GraphQLString>;
  actorKind?: Nullable<AuditingHttpCommunicationActorKindEnum>;
  actorId?: Nullable<GraphQLString>;
  impersonatedBy?: Nullable<string>;
  tenantIds: string[];
  correlationId: GraphQLString;
  businessKey?: Nullable<GraphQLString>;
  requestHeaders?: Nullable<JSON>;
  responseHeaders?: Nullable<JSON>;
  requestBody?: Nullable<GraphQLString>;
  responseBody?: Nullable<GraphQLString>;
  requestBodySize?: Nullable<GraphQLInt>;
  responseBodySize?: Nullable<GraphQLInt>;
  requestBodyTruncated: GraphQLBoolean;
  responseBodyTruncated: GraphQLBoolean;
  startedAt: GraphQLISODateTime;
}

export interface AuditingUpdateHttpCommunicationByIdInput {
  id: string;
  system?: Nullable<GraphQLString>;
  captureLevel?: Nullable<AuditingHttpCommunicationCaptureLevelEnum>;
  method?: Nullable<GraphQLString>;
  url?: Nullable<GraphQLString>;
  status?: Nullable<GraphQLInt>;
  durationMs?: Nullable<GraphQLInt>;
  error?: Nullable<GraphQLString>;
  actorKind?: Nullable<AuditingHttpCommunicationActorKindEnum>;
  actorId?: Nullable<GraphQLString>;
  impersonatedBy?: Nullable<string>;
  tenantIds?: Nullable<string[]>;
  correlationId?: Nullable<GraphQLString>;
  businessKey?: Nullable<GraphQLString>;
  requestHeaders?: Nullable<JSON>;
  responseHeaders?: Nullable<JSON>;
  requestBody?: Nullable<GraphQLString>;
  responseBody?: Nullable<GraphQLString>;
  requestBodySize?: Nullable<GraphQLInt>;
  responseBodySize?: Nullable<GraphQLInt>;
  requestBodyTruncated?: Nullable<GraphQLBoolean>;
  responseBodyTruncated?: Nullable<GraphQLBoolean>;
  startedAt?: Nullable<GraphQLISODateTime>;
}

export interface AuditingUpdateHttpCommunicationsInput {
  id?: Nullable<string>;
  system?: Nullable<GraphQLString>;
  captureLevel?: Nullable<AuditingHttpCommunicationCaptureLevelEnum>;
  method?: Nullable<GraphQLString>;
  url?: Nullable<GraphQLString>;
  status?: Nullable<GraphQLInt>;
  durationMs?: Nullable<GraphQLInt>;
  error?: Nullable<GraphQLString>;
  actorKind?: Nullable<AuditingHttpCommunicationActorKindEnum>;
  actorId?: Nullable<GraphQLString>;
  impersonatedBy?: Nullable<string>;
  tenantIds?: Nullable<string[]>;
  correlationId?: Nullable<GraphQLString>;
  businessKey?: Nullable<GraphQLString>;
  requestHeaders?: Nullable<JSON>;
  responseHeaders?: Nullable<JSON>;
  requestBody?: Nullable<GraphQLString>;
  responseBody?: Nullable<GraphQLString>;
  requestBodySize?: Nullable<GraphQLInt>;
  responseBodySize?: Nullable<GraphQLInt>;
  requestBodyTruncated?: Nullable<GraphQLBoolean>;
  responseBodyTruncated?: Nullable<GraphQLBoolean>;
  startedAt?: Nullable<GraphQLISODateTime>;
}

export interface AutomationCreateRulesEngineActionTypeInput {
  id: string;
  entityId: string;
  code: GraphQLString;
  label: GraphQLString;
}

export interface AutomationUpdateRulesEngineActionTypeByIdInput {
  id: string;
  label?: Nullable<GraphQLString>;
}

export interface AutomationUpdateRulesEngineActionTypesInput {
  id?: Nullable<string>;
  label?: Nullable<GraphQLString>;
}

export interface AutomationCreateRulesEngineActionInput {
  id: string;
  ruleId: string;
  actionTypeId: string;
  parameters?: Nullable<JSON>;
  sort: GraphQLInt;
}

export interface AutomationUpdateRulesEngineActionByIdInput {
  id: string;
  actionTypeId?: Nullable<string>;
  parameters?: Nullable<JSON>;
  sort?: Nullable<GraphQLInt>;
}

export interface AutomationUpdateRulesEngineActionsInput {
  id?: Nullable<string>;
  actionTypeId?: Nullable<string>;
  parameters?: Nullable<JSON>;
  sort?: Nullable<GraphQLInt>;
}

export interface AutomationCreateRulesEngineConditionInput {
  id: string;
  ruleId: string;
  fieldId: string;
  operatorId: string;
  value?: Nullable<GraphQLString>;
  values?: Nullable<GraphQLString[]>;
}

export interface AutomationUpdateRulesEngineConditionByIdInput {
  id: string;
  fieldId?: Nullable<string>;
  operatorId?: Nullable<string>;
  value?: Nullable<GraphQLString>;
  values?: Nullable<GraphQLString[]>;
}

export interface AutomationUpdateRulesEngineConditionsInput {
  id?: Nullable<string>;
  fieldId?: Nullable<string>;
  operatorId?: Nullable<string>;
  value?: Nullable<GraphQLString>;
  values?: Nullable<GraphQLString[]>;
}

export interface AutomationCreateRulesEngineDecisionInput {
  id: string;
  entityId: string;
  itemId: string;
  accountId?: Nullable<string>;
  contentHash: GraphQLString;
  stoppedAtRuleId?: Nullable<string>;
  facts: JSON;
  rules: JSON;
}

export interface AutomationUpdateRulesEngineDecisionByIdInput {
  id: string;
  entityId?: Nullable<string>;
  itemId?: Nullable<string>;
  accountId?: Nullable<string>;
  contentHash?: Nullable<GraphQLString>;
  stoppedAtRuleId?: Nullable<string>;
  facts?: Nullable<JSON>;
  rules?: Nullable<JSON>;
}

export interface AutomationUpdateRulesEngineDecisionsInput {
  id?: Nullable<string>;
  entityId?: Nullable<string>;
  itemId?: Nullable<string>;
  accountId?: Nullable<string>;
  contentHash?: Nullable<GraphQLString>;
  stoppedAtRuleId?: Nullable<string>;
  facts?: Nullable<JSON>;
  rules?: Nullable<JSON>;
}

export interface AutomationCreateRulesEngineDefinitionCellInput {
  id: string;
  definitionRowId: string;
  columnId: string;
  value?: Nullable<GraphQLString>;
  values?: Nullable<GraphQLString[]>;
  parameters?: Nullable<JSON>;
}

export interface AutomationUpdateRulesEngineDefinitionCellByIdInput {
  id: string;
  value?: Nullable<GraphQLString>;
  values?: Nullable<GraphQLString[]>;
  parameters?: Nullable<JSON>;
}

export interface AutomationUpdateRulesEngineDefinitionCellsInput {
  id?: Nullable<string>;
  value?: Nullable<GraphQLString>;
  values?: Nullable<GraphQLString[]>;
  parameters?: Nullable<JSON>;
}

export interface AutomationCreateRulesEngineDefinitionColumnInput {
  id: string;
  definitionId: string;
  kind: AutomationRulesEngineDefinitionColumnKindEnum;
  sort: GraphQLInt;
  fieldId?: Nullable<string>;
  operatorId?: Nullable<string>;
  actionTypeId?: Nullable<string>;
  allowedValues?: Nullable<GraphQLString[]>;
}

export interface AutomationUpdateRulesEngineDefinitionColumnByIdInput {
  id: string;
  sort?: Nullable<GraphQLInt>;
  fieldId?: Nullable<string>;
  operatorId?: Nullable<string>;
  actionTypeId?: Nullable<string>;
  allowedValues?: Nullable<GraphQLString[]>;
}

export interface AutomationUpdateRulesEngineDefinitionColumnsInput {
  id?: Nullable<string>;
  sort?: Nullable<GraphQLInt>;
  fieldId?: Nullable<string>;
  operatorId?: Nullable<string>;
  actionTypeId?: Nullable<string>;
  allowedValues?: Nullable<GraphQLString[]>;
}

export interface AutomationCreateRulesEngineDefinitionRowInput {
  id: string;
  definitionId: string;
  sort: GraphQLInt;
  isActive: GraphQLBoolean;
  isStopsEvaluation: GraphQLBoolean;
}

export interface AutomationUpdateRulesEngineDefinitionRowByIdInput {
  id: string;
  sort?: Nullable<GraphQLInt>;
  isActive?: Nullable<GraphQLBoolean>;
  isStopsEvaluation?: Nullable<GraphQLBoolean>;
}

export interface AutomationUpdateRulesEngineDefinitionRowsInput {
  id?: Nullable<string>;
  sort?: Nullable<GraphQLInt>;
  isActive?: Nullable<GraphQLBoolean>;
  isStopsEvaluation?: Nullable<GraphQLBoolean>;
}

export interface AutomationReorderRulesEngineDefinitionRowInput {
  definitionId: string;
  rowIds: string[];
}

export interface AutomationCreateRulesEngineDefinitionInput {
  id: string;
  entityId: string;
  name: GraphQLString;
  description?: Nullable<GraphQLString>;
  sort: GraphQLInt;
}

export interface AutomationUpdateRulesEngineDefinitionByIdInput {
  id: string;
  name?: Nullable<GraphQLString>;
  description?: Nullable<GraphQLString>;
  sort?: Nullable<GraphQLInt>;
}

export interface AutomationUpdateRulesEngineDefinitionsInput {
  id?: Nullable<string>;
  name?: Nullable<GraphQLString>;
  description?: Nullable<GraphQLString>;
  sort?: Nullable<GraphQLInt>;
}

export interface AutomationSaveRulesEngineDefinitionInput {
  id: string;
  entityId: string;
  name: GraphQLString;
  description?: Nullable<GraphQLString>;
  columns: AutomationSaveRulesEngineDefinitionColumnInput[];
  rows: AutomationSaveRulesEngineDefinitionRowInput[];
}

export interface AutomationSaveRulesEngineDefinitionColumnInput {
  id: string;
  kind: AutomationRulesEngineDefinitionColumnKindEnum;
  fieldId?: Nullable<string>;
  operatorId?: Nullable<string>;
  actionTypeId?: Nullable<string>;
  allowedValues?: Nullable<GraphQLString[]>;
}

export interface AutomationSaveRulesEngineDefinitionRowInput {
  id: string;
  isActive: GraphQLBoolean;
  isStopsEvaluation: GraphQLBoolean;
  cells: AutomationSaveRulesEngineDefinitionCellInput[];
}

export interface AutomationSaveRulesEngineDefinitionCellInput {
  columnId: string;
  value?: Nullable<GraphQLString>;
  values?: Nullable<GraphQLString[]>;
  parameters?: Nullable<JSON>;
}

export interface AutomationReorderRulesEngineDefinitionInput {
  entityId: string;
  definitionIds: string[];
}

export interface AutomationCreateRulesEngineEntityInput {
  id: string;
  entityType: GraphQLString;
  label: GraphQLString;
}

export interface AutomationUpdateRulesEngineEntityByIdInput {
  id: string;
  label?: Nullable<GraphQLString>;
}

export interface AutomationUpdateRulesEngineEntitiesInput {
  id?: Nullable<string>;
  label?: Nullable<GraphQLString>;
}

export interface AutomationGetOptionsRulesEngineEntityInput {
  entityId: string;
  fieldCode?: Nullable<GraphQLString>;
  actionTypeCode?: Nullable<GraphQLString>;
  parameterCode?: Nullable<GraphQLString>;
  search?: Nullable<GraphQLString>;
  codes?: Nullable<GraphQLString[]>;
}

export interface AutomationCreateRulesEngineFieldInput {
  id: string;
  entityId: string;
  code: GraphQLString;
  label: GraphQLString;
}

export interface AutomationUpdateRulesEngineFieldByIdInput {
  id: string;
  label?: Nullable<GraphQLString>;
}

export interface AutomationUpdateRulesEngineFieldsInput {
  id?: Nullable<string>;
  label?: Nullable<GraphQLString>;
}

export interface AutomationCreateRulesEngineOperatorInput {
  id: string;
  code: GraphQLString;
  label: GraphQLString;
}

export interface AutomationUpdateRulesEngineOperatorByIdInput {
  id: string;
  label?: Nullable<GraphQLString>;
}

export interface AutomationUpdateRulesEngineOperatorsInput {
  id?: Nullable<string>;
  label?: Nullable<GraphQLString>;
}

export interface AutomationCreateRulesEngineRuleInput {
  id: string;
  entityId: string;
  definitionId: string;
  definitionRowId: string;
  name: GraphQLString;
  priority: GraphQLInt;
  isActive: GraphQLBoolean;
  isStopsEvaluation: GraphQLBoolean;
}

export interface AutomationUpdateRulesEngineRuleByIdInput {
  id: string;
  name?: Nullable<GraphQLString>;
  priority?: Nullable<GraphQLInt>;
  isActive?: Nullable<GraphQLBoolean>;
  isStopsEvaluation?: Nullable<GraphQLBoolean>;
}

export interface AutomationUpdateRulesEngineRulesInput {
  id?: Nullable<string>;
  name?: Nullable<GraphQLString>;
  priority?: Nullable<GraphQLInt>;
  isActive?: Nullable<GraphQLBoolean>;
  isStopsEvaluation?: Nullable<GraphQLBoolean>;
}

export interface AutomationCreateStateMachineCategoryInput {
  id: string;
  machineId: string;
  code: GraphQLString;
  label: GraphQLString;
  sort?: Nullable<GraphQLInt>;
}

export interface AutomationUpdateStateMachineCategoryByIdInput {
  id: string;
  label?: Nullable<GraphQLString>;
  sort?: Nullable<GraphQLInt>;
}

export interface AutomationUpdateStateMachineCategoriesInput {
  id?: Nullable<string>;
  label?: Nullable<GraphQLString>;
  sort?: Nullable<GraphQLInt>;
}

export interface AutomationCreateStateMachineHistoryInput {
  id: string;
  machineId: string;
  itemId: string;
  fromStateId?: Nullable<string>;
  toStateId: string;
  accountId?: Nullable<string>;
  isAutomatic: GraphQLBoolean;
}

export interface AutomationUpdateStateMachineHistoryByIdInput {
  id: string;
  machineId?: Nullable<string>;
  itemId?: Nullable<string>;
  fromStateId?: Nullable<string>;
  toStateId?: Nullable<string>;
  accountId?: Nullable<string>;
  isAutomatic?: Nullable<GraphQLBoolean>;
}

export interface AutomationUpdateStateMachineHistoriesInput {
  id?: Nullable<string>;
  machineId?: Nullable<string>;
  itemId?: Nullable<string>;
  fromStateId?: Nullable<string>;
  toStateId?: Nullable<string>;
  accountId?: Nullable<string>;
  isAutomatic?: Nullable<GraphQLBoolean>;
}

export interface AutomationCreateStateMachineMachineInput {
  id: string;
  entityType: GraphQLString;
  field: GraphQLString;
  label: GraphQLString;
}

export interface AutomationUpdateStateMachineMachineByIdInput {
  id: string;
  label?: Nullable<GraphQLString>;
}

export interface AutomationUpdateStateMachineMachinesInput {
  id?: Nullable<string>;
  label?: Nullable<GraphQLString>;
}

export interface AutomationCreateStateMachineStateInput {
  id: string;
  machineId: string;
  categoryId: string;
  code: GraphQLString;
  nameI18n: JSON;
  color?: Nullable<GraphQLString>;
  isInitial: GraphQLBoolean;
  sort?: Nullable<GraphQLInt>;
}

export interface AutomationUpdateStateMachineStateByIdInput {
  id: string;
  categoryId?: Nullable<string>;
  nameI18n?: Nullable<JSON>;
  color?: Nullable<GraphQLString>;
  isInitial?: Nullable<GraphQLBoolean>;
  sort?: Nullable<GraphQLInt>;
}

export interface AutomationUpdateStateMachineStatesInput {
  id?: Nullable<string>;
  categoryId?: Nullable<string>;
  nameI18n?: Nullable<JSON>;
  color?: Nullable<GraphQLString>;
  isInitial?: Nullable<GraphQLBoolean>;
  sort?: Nullable<GraphQLInt>;
}

export interface AutomationCreateStateMachineTransitionRoleInput {
  stateMachineTransitionId: string;
  roleId: string;
}

export interface AutomationUpdateStateMachineTransitionRoleByIdInput {
  stateMachineTransitionId: string;
  roleId: string;
}

export interface AutomationUpdateStateMachineTransitionRolesInput {
  stateMachineTransitionId?: Nullable<string>;
  roleId?: Nullable<string>;
}

export interface AutomationCreateStateMachineTransitionInput {
  id: string;
  machineId: string;
  fromStateId: string;
  toStateId: string;
  isAutomatic: GraphQLBoolean;
  roleIds?: Nullable<string[]>;
}

export interface AutomationUpdateStateMachineTransitionByIdInput {
  id: string;
  fromStateId?: Nullable<string>;
  toStateId?: Nullable<string>;
  isAutomatic?: Nullable<GraphQLBoolean>;
  roleIds?: Nullable<string[]>;
}

export interface AutomationUpdateStateMachineTransitionsInput {
  id?: Nullable<string>;
  fromStateId?: Nullable<string>;
  toStateId?: Nullable<string>;
  isAutomatic?: Nullable<GraphQLBoolean>;
  roleIds?: Nullable<string[]>;
}

export interface BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput {
  businessPartnerId: string;
  legalEntityId: string;
}

export interface BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdInput {
  businessPartnerId: string;
  legalEntityId: string;
}

export interface BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesInput {
  businessPartnerId?: Nullable<string>;
  legalEntityId?: Nullable<string>;
}

export interface BusinessPartnerPortalBusinessPartnerTenantGroupInput {
  id: string;
  name: GraphQLString;
  code?: Nullable<GraphQLString>;
  isActive?: Nullable<GraphQLBoolean>;
}

export interface BusinessPartnerPortalCreateBusinessPartnerInput {
  tenant: BusinessPartnerPortalBusinessPartnerTenantGroupInput;
  id: string;
  tenantId: string;
  externalId?: Nullable<GraphQLString>;
  type: GraphQLString[];
  tin?: Nullable<GraphQLString>;
  purchasesFiscalPositionId?: Nullable<string>;
  email?: Nullable<GraphQLString>;
  website?: Nullable<GraphQLString>;
  phone?: Nullable<GraphQLString>;
  phoneCountryPrefix?: Nullable<GraphQLString>;
  phoneSanitized?: Nullable<GraphQLString>;
  legalEntityIds: string[];
  meta?: Nullable<JSON>;
}

export interface BusinessPartnerPortalUpdateBusinessPartnerByIdInput {
  tenant?: Nullable<BusinessPartnerPortalBusinessPartnerTenantGroupInput>;
  id: string;
  tenantId?: Nullable<string>;
  externalId?: Nullable<GraphQLString>;
  type?: Nullable<GraphQLString[]>;
  tin?: Nullable<GraphQLString>;
  purchasesFiscalPositionId?: Nullable<string>;
  email?: Nullable<GraphQLString>;
  website?: Nullable<GraphQLString>;
  phone?: Nullable<GraphQLString>;
  phoneCountryPrefix?: Nullable<GraphQLString>;
  phoneSanitized?: Nullable<GraphQLString>;
  legalEntityIds?: Nullable<string[]>;
  meta?: Nullable<JSON>;
}

export interface BusinessPartnerPortalUpdateBusinessPartnersInput {
  id?: Nullable<string>;
  tenantId?: Nullable<string>;
  externalId?: Nullable<GraphQLString>;
  type?: Nullable<GraphQLString[]>;
  tin?: Nullable<GraphQLString>;
  purchasesFiscalPositionId?: Nullable<string>;
  email?: Nullable<GraphQLString>;
  website?: Nullable<GraphQLString>;
  phone?: Nullable<GraphQLString>;
  phoneCountryPrefix?: Nullable<GraphQLString>;
  phoneSanitized?: Nullable<GraphQLString>;
  legalEntityIds?: Nullable<string[]>;
  meta?: Nullable<JSON>;
}

export interface BusinessPartnerPortalCreateExtractionFieldInput {
  id: string;
  scope: BusinessPartnerPortalExtractionFieldScopeEnum;
  code: GraphQLString;
  origin: BusinessPartnerPortalExtractionFieldOriginEnum;
  context?: Nullable<GraphQLString>;
}

export interface BusinessPartnerPortalUpdateExtractionFieldByIdInput {
  id: string;
  context?: Nullable<GraphQLString>;
}

export interface BusinessPartnerPortalUpdateExtractionFieldsInput {
  id?: Nullable<string>;
  context?: Nullable<GraphQLString>;
}

export interface BusinessPartnerPortalCreateExtractionTemplateFieldInput {
  id: string;
  extractionFieldId: string;
  isRequired: GraphQLBoolean;
  context?: Nullable<GraphQLString>;
  admittedValues?: Nullable<GraphQLString[]>;
}

export interface BusinessPartnerPortalUpdateExtractionTemplateFieldByIdInput {
  id: string;
  isRequired?: Nullable<GraphQLBoolean>;
  context?: Nullable<GraphQLString>;
  admittedValues?: Nullable<GraphQLString[]>;
}

export interface BusinessPartnerPortalUpdateExtractionTemplateFieldsInput {
  id?: Nullable<string>;
  isRequired?: Nullable<GraphQLBoolean>;
  context?: Nullable<GraphQLString>;
  admittedValues?: Nullable<GraphQLString[]>;
}

export interface BusinessPartnerPortalCreateLegalEntityContactInput {
  id: string;
  legalEntityId: string;
  name: GraphQLString;
  email: GraphQLString;
  langId?: Nullable<string>;
  notificationTypes?: Nullable<GraphQLString[]>;
  isActive: GraphQLBoolean;
}

export interface BusinessPartnerPortalUpdateLegalEntityContactByIdInput {
  id: string;
  legalEntityId?: Nullable<string>;
  name?: Nullable<GraphQLString>;
  email?: Nullable<GraphQLString>;
  langId?: Nullable<string>;
  notificationTypes?: Nullable<GraphQLString[]>;
  isActive?: Nullable<GraphQLBoolean>;
}

export interface BusinessPartnerPortalUpdateLegalEntityContactsInput {
  id?: Nullable<string>;
  legalEntityId?: Nullable<string>;
  name?: Nullable<GraphQLString>;
  email?: Nullable<GraphQLString>;
  langId?: Nullable<string>;
  notificationTypes?: Nullable<GraphQLString[]>;
  isActive?: Nullable<GraphQLBoolean>;
}

export interface BusinessPartnerPortalCreateLegalEntityExtractionFieldInput {
  id: string;
  legalEntityId: string;
  extractionFieldId: string;
  isRequired: GraphQLBoolean;
  context?: Nullable<GraphQLString>;
  admittedValues?: Nullable<GraphQLString[]>;
}

export interface BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdInput {
  id: string;
  isRequired?: Nullable<GraphQLBoolean>;
  context?: Nullable<GraphQLString>;
  admittedValues?: Nullable<GraphQLString[]>;
}

export interface BusinessPartnerPortalUpdateLegalEntityExtractionFieldsInput {
  id?: Nullable<string>;
  isRequired?: Nullable<GraphQLBoolean>;
  context?: Nullable<GraphQLString>;
  admittedValues?: Nullable<GraphQLString[]>;
}

export interface BusinessPartnerPortalLegalEntityCustomFieldValueInput {
  definitionId: string;
  value?: Nullable<JSON>;
}

export interface BusinessPartnerPortalCreateLegalEntityInput {
  id: string;
  code: GraphQLString;
  externalId?: Nullable<GraphQLString>;
  name: GraphQLString;
  legalName?: Nullable<GraphQLString>;
  tin: GraphQLString;
  registrationNumber?: Nullable<GraphQLString>;
  addressLine1?: Nullable<GraphQLString>;
  addressLine2?: Nullable<GraphQLString>;
  city?: Nullable<GraphQLString>;
  postalCode?: Nullable<GraphQLString>;
  countryId: string;
  administrativeAreaLevel1Id?: Nullable<string>;
  administrativeAreaLevel2Id?: Nullable<string>;
  administrativeAreaLevel3Id?: Nullable<string>;
  mailboxId?: Nullable<string>;
  archiveFileStorageId?: Nullable<string>;
  sendWithUnmatchedTaxes: GraphQLBoolean;
  sendWithAmbiguousTaxes: GraphQLBoolean;
  rowAmountTolerance: GraphQLFloat;
  totalAmountTolerance: GraphQLFloat;
  isActive: GraphQLBoolean;
  businessPartnerIds?: Nullable<string[]>;
  meta?: Nullable<JSON>;
  customFieldValues?: Nullable<BusinessPartnerPortalLegalEntityCustomFieldValueInput[]>;
}

export interface BusinessPartnerPortalUpdateLegalEntityByIdInput {
  id: string;
  code?: Nullable<GraphQLString>;
  externalId?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  legalName?: Nullable<GraphQLString>;
  tin?: Nullable<GraphQLString>;
  registrationNumber?: Nullable<GraphQLString>;
  addressLine1?: Nullable<GraphQLString>;
  addressLine2?: Nullable<GraphQLString>;
  city?: Nullable<GraphQLString>;
  postalCode?: Nullable<GraphQLString>;
  countryId?: Nullable<string>;
  administrativeAreaLevel1Id?: Nullable<string>;
  administrativeAreaLevel2Id?: Nullable<string>;
  administrativeAreaLevel3Id?: Nullable<string>;
  mailboxId?: Nullable<string>;
  archiveFileStorageId?: Nullable<string>;
  sendWithUnmatchedTaxes?: Nullable<GraphQLBoolean>;
  sendWithAmbiguousTaxes?: Nullable<GraphQLBoolean>;
  rowAmountTolerance?: Nullable<GraphQLFloat>;
  totalAmountTolerance?: Nullable<GraphQLFloat>;
  isActive?: Nullable<GraphQLBoolean>;
  businessPartnerIds?: Nullable<string[]>;
  meta?: Nullable<JSON>;
  customFieldValues?: Nullable<BusinessPartnerPortalLegalEntityCustomFieldValueInput[]>;
}

export interface BusinessPartnerPortalUpdateLegalEntitiesInput {
  id?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  externalId?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  legalName?: Nullable<GraphQLString>;
  tin?: Nullable<GraphQLString>;
  registrationNumber?: Nullable<GraphQLString>;
  addressLine1?: Nullable<GraphQLString>;
  addressLine2?: Nullable<GraphQLString>;
  city?: Nullable<GraphQLString>;
  postalCode?: Nullable<GraphQLString>;
  countryId?: Nullable<string>;
  administrativeAreaLevel1Id?: Nullable<string>;
  administrativeAreaLevel2Id?: Nullable<string>;
  administrativeAreaLevel3Id?: Nullable<string>;
  mailboxId?: Nullable<string>;
  archiveFileStorageId?: Nullable<string>;
  sendWithUnmatchedTaxes?: Nullable<GraphQLBoolean>;
  sendWithAmbiguousTaxes?: Nullable<GraphQLBoolean>;
  rowAmountTolerance?: Nullable<GraphQLFloat>;
  totalAmountTolerance?: Nullable<GraphQLFloat>;
  isActive?: Nullable<GraphQLBoolean>;
  businessPartnerIds?: Nullable<string[]>;
  meta?: Nullable<JSON>;
}

export interface BusinessPartnerPortalCreatePartnerAddressInput {
  id: string;
  externalId?: Nullable<GraphQLString>;
  tenantId: string;
  businessPartnerId: string;
  type: BusinessPartnerPortalPartnerAddressTypeEnum;
  label?: Nullable<GraphQLString>;
  addressLine1: GraphQLString;
  addressLine2?: Nullable<GraphQLString>;
  city: GraphQLString;
  postalCode?: Nullable<GraphQLString>;
  countryId: string;
  administrativeAreaLevel1Id?: Nullable<string>;
  administrativeAreaLevel2Id?: Nullable<string>;
  administrativeAreaLevel3Id?: Nullable<string>;
  latitude?: Nullable<GraphQLFloat>;
  longitude?: Nullable<GraphQLFloat>;
  isPrimary: GraphQLBoolean;
  isActive: GraphQLBoolean;
  notes?: Nullable<GraphQLString>;
}

export interface BusinessPartnerPortalUpdatePartnerAddressByIdInput {
  id: string;
  externalId?: Nullable<GraphQLString>;
  tenantId?: Nullable<string>;
  businessPartnerId?: Nullable<string>;
  type?: Nullable<BusinessPartnerPortalPartnerAddressTypeEnum>;
  label?: Nullable<GraphQLString>;
  addressLine1?: Nullable<GraphQLString>;
  addressLine2?: Nullable<GraphQLString>;
  city?: Nullable<GraphQLString>;
  postalCode?: Nullable<GraphQLString>;
  countryId?: Nullable<string>;
  administrativeAreaLevel1Id?: Nullable<string>;
  administrativeAreaLevel2Id?: Nullable<string>;
  administrativeAreaLevel3Id?: Nullable<string>;
  latitude?: Nullable<GraphQLFloat>;
  longitude?: Nullable<GraphQLFloat>;
  isPrimary?: Nullable<GraphQLBoolean>;
  isActive?: Nullable<GraphQLBoolean>;
  notes?: Nullable<GraphQLString>;
}

export interface BusinessPartnerPortalUpdatePartnerAddressesInput {
  id?: Nullable<string>;
  externalId?: Nullable<GraphQLString>;
  tenantId?: Nullable<string>;
  businessPartnerId?: Nullable<string>;
  type?: Nullable<BusinessPartnerPortalPartnerAddressTypeEnum>;
  label?: Nullable<GraphQLString>;
  addressLine1?: Nullable<GraphQLString>;
  addressLine2?: Nullable<GraphQLString>;
  city?: Nullable<GraphQLString>;
  postalCode?: Nullable<GraphQLString>;
  countryId?: Nullable<string>;
  administrativeAreaLevel1Id?: Nullable<string>;
  administrativeAreaLevel2Id?: Nullable<string>;
  administrativeAreaLevel3Id?: Nullable<string>;
  latitude?: Nullable<GraphQLFloat>;
  longitude?: Nullable<GraphQLFloat>;
  isPrimary?: Nullable<GraphQLBoolean>;
  isActive?: Nullable<GraphQLBoolean>;
  notes?: Nullable<GraphQLString>;
}

export interface BusinessPartnerPortalCreatePartnerContactInput {
  password?: Nullable<GraphQLString>;
  id: string;
  tenantId: string;
  businessPartnerId: string;
  firstName: GraphQLString;
  lastName: GraphQLString;
  position?: Nullable<GraphQLString>;
  department?: Nullable<GraphQLString>;
  email: GraphQLString;
  phone?: Nullable<GraphQLString>;
  phoneCountryPrefix?: Nullable<GraphQLString>;
  phoneSanitized?: Nullable<GraphQLString>;
  mobile?: Nullable<GraphQLString>;
  mobileCountryPrefix?: Nullable<GraphQLString>;
  mobileSanitized?: Nullable<GraphQLString>;
  isPrincipal: GraphQLBoolean;
  isActive: GraphQLBoolean;
  isUser: GraphQLBoolean;
  accountId?: Nullable<string>;
  notes?: Nullable<GraphQLString>;
}

export interface BusinessPartnerPortalUpdatePartnerContactByIdInput {
  password?: Nullable<GraphQLString>;
  id: string;
  tenantId?: Nullable<string>;
  businessPartnerId?: Nullable<string>;
  firstName?: Nullable<GraphQLString>;
  lastName?: Nullable<GraphQLString>;
  position?: Nullable<GraphQLString>;
  department?: Nullable<GraphQLString>;
  email?: Nullable<GraphQLString>;
  phone?: Nullable<GraphQLString>;
  phoneCountryPrefix?: Nullable<GraphQLString>;
  phoneSanitized?: Nullable<GraphQLString>;
  mobile?: Nullable<GraphQLString>;
  mobileCountryPrefix?: Nullable<GraphQLString>;
  mobileSanitized?: Nullable<GraphQLString>;
  isPrincipal?: Nullable<GraphQLBoolean>;
  isActive?: Nullable<GraphQLBoolean>;
  isUser?: Nullable<GraphQLBoolean>;
  accountId?: Nullable<string>;
  notes?: Nullable<GraphQLString>;
}

export interface BusinessPartnerPortalUpdatePartnerContactsInput {
  id?: Nullable<string>;
  tenantId?: Nullable<string>;
  businessPartnerId?: Nullable<string>;
  firstName?: Nullable<GraphQLString>;
  lastName?: Nullable<GraphQLString>;
  position?: Nullable<GraphQLString>;
  department?: Nullable<GraphQLString>;
  email?: Nullable<GraphQLString>;
  phone?: Nullable<GraphQLString>;
  phoneCountryPrefix?: Nullable<GraphQLString>;
  phoneSanitized?: Nullable<GraphQLString>;
  mobile?: Nullable<GraphQLString>;
  mobileCountryPrefix?: Nullable<GraphQLString>;
  mobileSanitized?: Nullable<GraphQLString>;
  isPrincipal?: Nullable<GraphQLBoolean>;
  isActive?: Nullable<GraphQLBoolean>;
  isUser?: Nullable<GraphQLBoolean>;
  accountId?: Nullable<string>;
  notes?: Nullable<GraphQLString>;
}

export interface BusinessPartnerPortalCreatePartnerExtractionFieldInput {
  id: string;
  businessPartnerId: string;
  extractionFieldId: string;
  isRequired: GraphQLBoolean;
  context?: Nullable<GraphQLString>;
  admittedValues?: Nullable<GraphQLString[]>;
}

export interface BusinessPartnerPortalUpdatePartnerExtractionFieldByIdInput {
  id: string;
  isRequired?: Nullable<GraphQLBoolean>;
  context?: Nullable<GraphQLString>;
  admittedValues?: Nullable<GraphQLString[]>;
}

export interface BusinessPartnerPortalUpdatePartnerExtractionFieldsInput {
  id?: Nullable<string>;
  isRequired?: Nullable<GraphQLBoolean>;
  context?: Nullable<GraphQLString>;
  admittedValues?: Nullable<GraphQLString[]>;
}

export interface BusinessPartnerPortalCreatePartnerPaymentMethodInput {
  id: string;
  businessPartnerId: string;
  paymentMethodId: string;
  label?: Nullable<GraphQLString>;
  accountNumber?: Nullable<GraphQLString>;
  accountHolderName?: Nullable<GraphQLString>;
  bankName?: Nullable<GraphQLString>;
  routingNumber?: Nullable<GraphQLString>;
  iban?: Nullable<GraphQLString>;
  swiftCode?: Nullable<GraphQLString>;
  currencyCode?: Nullable<GraphQLString>;
  expirationDate?: Nullable<GraphQLISODateTime>;
  isPrimary: GraphQLBoolean;
  isActive: GraphQLBoolean;
  notes?: Nullable<GraphQLString>;
  lastUsedAt?: Nullable<GraphQLISODateTime>;
}

export interface BusinessPartnerPortalUpdatePartnerPaymentMethodByIdInput {
  id: string;
  businessPartnerId?: Nullable<string>;
  paymentMethodId?: Nullable<string>;
  label?: Nullable<GraphQLString>;
  accountNumber?: Nullable<GraphQLString>;
  accountHolderName?: Nullable<GraphQLString>;
  bankName?: Nullable<GraphQLString>;
  routingNumber?: Nullable<GraphQLString>;
  iban?: Nullable<GraphQLString>;
  swiftCode?: Nullable<GraphQLString>;
  currencyCode?: Nullable<GraphQLString>;
  expirationDate?: Nullable<GraphQLISODateTime>;
  isPrimary?: Nullable<GraphQLBoolean>;
  isActive?: Nullable<GraphQLBoolean>;
  notes?: Nullable<GraphQLString>;
  lastUsedAt?: Nullable<GraphQLISODateTime>;
}

export interface BusinessPartnerPortalUpdatePartnerPaymentMethodsInput {
  id?: Nullable<string>;
  businessPartnerId?: Nullable<string>;
  paymentMethodId?: Nullable<string>;
  label?: Nullable<GraphQLString>;
  accountNumber?: Nullable<GraphQLString>;
  accountHolderName?: Nullable<GraphQLString>;
  bankName?: Nullable<GraphQLString>;
  routingNumber?: Nullable<GraphQLString>;
  iban?: Nullable<GraphQLString>;
  swiftCode?: Nullable<GraphQLString>;
  currencyCode?: Nullable<GraphQLString>;
  expirationDate?: Nullable<GraphQLISODateTime>;
  isPrimary?: Nullable<GraphQLBoolean>;
  isActive?: Nullable<GraphQLBoolean>;
  notes?: Nullable<GraphQLString>;
  lastUsedAt?: Nullable<GraphQLISODateTime>;
}

export interface BusinessPartnerPortalCreatePaymentMethodInput {
  id: string;
  externalId?: Nullable<GraphQLString>;
  code?: Nullable<GraphQLString>;
  name: GraphQLString;
  description?: Nullable<GraphQLString>;
  type: BusinessPartnerPortalPaymentMethodTypeEnum;
  direction: BusinessPartnerPortalPaymentMethodDirectionEnum;
  isAccountNumberRequired: GraphQLBoolean;
  isRoutingInfoRequired: GraphQLBoolean;
  isRecurringSupported: GraphQLBoolean;
  sort?: Nullable<GraphQLInt>;
  isActive: GraphQLBoolean;
  meta?: Nullable<JSON>;
}

export interface BusinessPartnerPortalUpdatePaymentMethodByIdInput {
  id: string;
  externalId?: Nullable<GraphQLString>;
  code?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  description?: Nullable<GraphQLString>;
  type?: Nullable<BusinessPartnerPortalPaymentMethodTypeEnum>;
  direction?: Nullable<BusinessPartnerPortalPaymentMethodDirectionEnum>;
  isAccountNumberRequired?: Nullable<GraphQLBoolean>;
  isRoutingInfoRequired?: Nullable<GraphQLBoolean>;
  isRecurringSupported?: Nullable<GraphQLBoolean>;
  sort?: Nullable<GraphQLInt>;
  isActive?: Nullable<GraphQLBoolean>;
  meta?: Nullable<JSON>;
}

export interface BusinessPartnerPortalUpdatePaymentMethodsInput {
  id?: Nullable<string>;
  externalId?: Nullable<GraphQLString>;
  code?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  description?: Nullable<GraphQLString>;
  type?: Nullable<BusinessPartnerPortalPaymentMethodTypeEnum>;
  direction?: Nullable<BusinessPartnerPortalPaymentMethodDirectionEnum>;
  isAccountNumberRequired?: Nullable<GraphQLBoolean>;
  isRoutingInfoRequired?: Nullable<GraphQLBoolean>;
  isRecurringSupported?: Nullable<GraphQLBoolean>;
  sort?: Nullable<GraphQLInt>;
  isActive?: Nullable<GraphQLBoolean>;
  meta?: Nullable<JSON>;
}

export interface BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueInput {
  definitionId: string;
  value?: Nullable<JSON>;
}

export interface BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput {
  id: string;
  supplierInvoiceNumber?: Nullable<GraphQLString>;
  originalSupplierInvoiceNumber?: Nullable<GraphQLString>;
  externalId?: Nullable<GraphQLString>;
  businessPartnerId?: Nullable<string>;
  legalEntityId?: Nullable<string>;
  fiscalPositionId?: Nullable<string>;
  supplierLegalName?: Nullable<GraphQLString>;
  supplierTin?: Nullable<GraphQLString>;
  supplierAddressLine1?: Nullable<GraphQLString>;
  supplierAddressLine2?: Nullable<GraphQLString>;
  supplierCity?: Nullable<GraphQLString>;
  supplierPostalCode?: Nullable<GraphQLString>;
  supplierProvince?: Nullable<GraphQLString>;
  supplierCountryCode?: Nullable<GraphQLString>;
  legalEntityLegalName?: Nullable<GraphQLString>;
  legalEntityTin?: Nullable<GraphQLString>;
  invoiceDate?: Nullable<GraphQLISODateTime>;
  registrationDate?: Nullable<GraphQLISODateTime>;
  receivedDate?: Nullable<GraphQLISODateTime>;
  dueDate?: Nullable<GraphQLISODateTime>;
  subtotal: GraphQLFloat;
  taxAmount: GraphQLFloat;
  hasManualTaxAmounts: GraphQLBoolean;
  totalAmount: GraphQLFloat;
  paidAmount: GraphQLFloat;
  currencyCode?: Nullable<GraphQLString>;
  paymentMethodLabel?: Nullable<GraphQLString>;
  paymentMethodId?: Nullable<string>;
  paymentTermDays?: Nullable<GraphQLInt>;
  notes?: Nullable<GraphQLString>;
  approvalNotes?: Nullable<GraphQLString>;
  supplierDocument?: Nullable<BusinessPartnerPortalCreateSupplierDocumentInput>;
  meta?: Nullable<JSON>;
  customFieldValues?: Nullable<BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueInput[]>;
}

export interface BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput {
  id: string;
  supplierInvoiceNumber?: Nullable<GraphQLString>;
  originalSupplierInvoiceNumber?: Nullable<GraphQLString>;
  externalId?: Nullable<GraphQLString>;
  businessPartnerId?: Nullable<string>;
  legalEntityId?: Nullable<string>;
  fiscalPositionId?: Nullable<string>;
  supplierLegalName?: Nullable<GraphQLString>;
  supplierTin?: Nullable<GraphQLString>;
  supplierAddressLine1?: Nullable<GraphQLString>;
  supplierAddressLine2?: Nullable<GraphQLString>;
  supplierCity?: Nullable<GraphQLString>;
  supplierPostalCode?: Nullable<GraphQLString>;
  supplierProvince?: Nullable<GraphQLString>;
  supplierCountryCode?: Nullable<GraphQLString>;
  legalEntityLegalName?: Nullable<GraphQLString>;
  legalEntityTin?: Nullable<GraphQLString>;
  invoiceDate?: Nullable<GraphQLISODateTime>;
  registrationDate?: Nullable<GraphQLISODateTime>;
  receivedDate?: Nullable<GraphQLISODateTime>;
  dueDate?: Nullable<GraphQLISODateTime>;
  subtotal?: Nullable<GraphQLFloat>;
  taxAmount?: Nullable<GraphQLFloat>;
  hasManualTaxAmounts?: Nullable<GraphQLBoolean>;
  totalAmount?: Nullable<GraphQLFloat>;
  paidAmount?: Nullable<GraphQLFloat>;
  currencyCode?: Nullable<GraphQLString>;
  paymentMethodLabel?: Nullable<GraphQLString>;
  paymentMethodId?: Nullable<string>;
  paymentTermDays?: Nullable<GraphQLInt>;
  notes?: Nullable<GraphQLString>;
  approvalNotes?: Nullable<GraphQLString>;
  supplierDocument?: Nullable<BusinessPartnerPortalUpdateSupplierDocumentByIdInput>;
  meta?: Nullable<JSON>;
  customFieldValues?: Nullable<BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueInput[]>;
}

export interface BusinessPartnerPortalTransitionPurchaseInvoiceHeaderInput {
  id: string;
  toStateId: string;
}

export interface BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderInput {
  id: string;
}

export interface BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderInput {
  id: string;
}

export interface BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderInput {
  id: string;
}

export interface BusinessPartnerPortalReprocessPurchaseInvoiceHeaderInput {
  id: string;
}

export interface BusinessPartnerPortalReviewPurchaseInvoiceHeaderPositionTaxInput {
  id: string;
  taxId?: Nullable<string>;
}

export interface BusinessPartnerPortalSavePurchaseInvoiceHeaderPositionInput {
  id: string;
  description: GraphQLString;
  quantity: GraphQLFloat;
  unitPrice: GraphQLFloat;
  discountPercent?: Nullable<GraphQLFloat>;
  discountAmount?: Nullable<GraphQLFloat>;
  taxes: BusinessPartnerPortalReviewPurchaseInvoiceHeaderPositionTaxInput[];
  customFieldValues?: Nullable<BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueInput[]>;
}

export interface BusinessPartnerPortalPreviewPurchaseInvoiceHeaderPositionInput {
  id: string;
  quantity: GraphQLFloat;
  unitPrice: GraphQLFloat;
  discountPercent?: Nullable<GraphQLFloat>;
  discountAmount?: Nullable<GraphQLFloat>;
  taxes: BusinessPartnerPortalReviewPurchaseInvoiceHeaderPositionTaxInput[];
}

export interface BusinessPartnerPortalReviewPurchaseInvoiceHeaderTaxBreakdownAmountInput {
  key: GraphQLString;
  amount: GraphQLFloat;
}

export interface BusinessPartnerPortalSavePurchaseInvoiceHeaderInput {
  id: string;
  legalEntityId?: Nullable<string>;
  businessPartnerId?: Nullable<string>;
  supplierInvoiceNumber?: Nullable<GraphQLString>;
  originalSupplierInvoiceNumber?: Nullable<GraphQLString>;
  invoiceDate?: Nullable<GraphQLISODateTime>;
  registrationDate?: Nullable<GraphQLISODateTime>;
  dueDate?: Nullable<GraphQLISODateTime>;
  paymentMethodId?: Nullable<string>;
  fiscalPositionId?: Nullable<string>;
  notes?: Nullable<GraphQLString>;
  hasManualTaxAmounts: GraphQLBoolean;
  isSupplierSelected: GraphQLBoolean;
  isLegalEntitySelected: GraphQLBoolean;
  customFieldValues?: Nullable<BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueInput[]>;
  positions: BusinessPartnerPortalSavePurchaseInvoiceHeaderPositionInput[];
  taxBreakdownAmounts: BusinessPartnerPortalReviewPurchaseInvoiceHeaderTaxBreakdownAmountInput[];
}

export interface BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput {
  id: string;
  legalEntityId?: Nullable<string>;
  businessPartnerId?: Nullable<string>;
  fiscalPositionId?: Nullable<string>;
  hasManualTaxAmounts: GraphQLBoolean;
  positions: BusinessPartnerPortalPreviewPurchaseInvoiceHeaderPositionInput[];
  taxBreakdownAmounts: BusinessPartnerPortalReviewPurchaseInvoiceHeaderTaxBreakdownAmountInput[];
}

export interface BusinessPartnerPortalUpdatePurchaseInvoiceHeadersInput {
  id?: Nullable<string>;
  supplierInvoiceNumber?: Nullable<GraphQLString>;
  originalSupplierInvoiceNumber?: Nullable<GraphQLString>;
  externalId?: Nullable<GraphQLString>;
  businessPartnerId?: Nullable<string>;
  legalEntityId?: Nullable<string>;
  fiscalPositionId?: Nullable<string>;
  supplierLegalName?: Nullable<GraphQLString>;
  supplierTin?: Nullable<GraphQLString>;
  supplierAddressLine1?: Nullable<GraphQLString>;
  supplierAddressLine2?: Nullable<GraphQLString>;
  supplierCity?: Nullable<GraphQLString>;
  supplierPostalCode?: Nullable<GraphQLString>;
  supplierProvince?: Nullable<GraphQLString>;
  supplierCountryCode?: Nullable<GraphQLString>;
  legalEntityLegalName?: Nullable<GraphQLString>;
  legalEntityTin?: Nullable<GraphQLString>;
  invoiceDate?: Nullable<GraphQLISODateTime>;
  registrationDate?: Nullable<GraphQLISODateTime>;
  receivedDate?: Nullable<GraphQLISODateTime>;
  dueDate?: Nullable<GraphQLISODateTime>;
  subtotal?: Nullable<GraphQLFloat>;
  taxAmount?: Nullable<GraphQLFloat>;
  hasManualTaxAmounts?: Nullable<GraphQLBoolean>;
  totalAmount?: Nullable<GraphQLFloat>;
  paidAmount?: Nullable<GraphQLFloat>;
  currencyCode?: Nullable<GraphQLString>;
  paymentMethodLabel?: Nullable<GraphQLString>;
  paymentMethodId?: Nullable<string>;
  paymentTermDays?: Nullable<GraphQLInt>;
  notes?: Nullable<GraphQLString>;
  approvalNotes?: Nullable<GraphQLString>;
  supplierDocument?: Nullable<BusinessPartnerPortalUpdateSupplierDocumentsInput>;
  meta?: Nullable<JSON>;
}

export interface BusinessPartnerPortalCreatePurchaseInvoicePositionTaxInput {
  id: string;
  purchaseInvoicePositionId: string;
  taxId?: Nullable<string>;
  label?: Nullable<GraphQLString>;
  percentage?: Nullable<GraphQLFloat>;
  amount?: Nullable<GraphQLFloat>;
}

export interface BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdInput {
  id: string;
  purchaseInvoicePositionId?: Nullable<string>;
  taxId?: Nullable<string>;
  label?: Nullable<GraphQLString>;
  percentage?: Nullable<GraphQLFloat>;
  amount?: Nullable<GraphQLFloat>;
}

export interface BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxesInput {
  id?: Nullable<string>;
  purchaseInvoicePositionId?: Nullable<string>;
  taxId?: Nullable<string>;
  label?: Nullable<GraphQLString>;
  percentage?: Nullable<GraphQLFloat>;
  amount?: Nullable<GraphQLFloat>;
}

export interface BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValueInput {
  definitionId: string;
  value?: Nullable<JSON>;
}

export interface BusinessPartnerPortalCreatePurchaseInvoicePositionInput {
  id: string;
  purchaseInvoiceHeaderId: string;
  positionNumber: GraphQLInt;
  description: GraphQLString;
  productCode?: Nullable<GraphQLString>;
  quantity: GraphQLFloat;
  unitPrice: GraphQLFloat;
  discountPercent: GraphQLFloat;
  discountAmount: GraphQLFloat;
  subtotal: GraphQLFloat;
  positionTotal: GraphQLFloat;
  expenseCategory?: Nullable<GraphQLString>;
  notes?: Nullable<GraphQLString>;
  meta?: Nullable<JSON>;
  customFieldValues?: Nullable<BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValueInput[]>;
}

export interface BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdInput {
  id: string;
  purchaseInvoiceHeaderId?: Nullable<string>;
  positionNumber?: Nullable<GraphQLInt>;
  description?: Nullable<GraphQLString>;
  productCode?: Nullable<GraphQLString>;
  quantity?: Nullable<GraphQLFloat>;
  unitPrice?: Nullable<GraphQLFloat>;
  discountPercent?: Nullable<GraphQLFloat>;
  discountAmount?: Nullable<GraphQLFloat>;
  subtotal?: Nullable<GraphQLFloat>;
  positionTotal?: Nullable<GraphQLFloat>;
  expenseCategory?: Nullable<GraphQLString>;
  notes?: Nullable<GraphQLString>;
  meta?: Nullable<JSON>;
  customFieldValues?: Nullable<BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValueInput[]>;
}

export interface BusinessPartnerPortalUpdatePurchaseInvoicePositionsInput {
  id?: Nullable<string>;
  purchaseInvoiceHeaderId?: Nullable<string>;
  positionNumber?: Nullable<GraphQLInt>;
  description?: Nullable<GraphQLString>;
  productCode?: Nullable<GraphQLString>;
  quantity?: Nullable<GraphQLFloat>;
  unitPrice?: Nullable<GraphQLFloat>;
  discountPercent?: Nullable<GraphQLFloat>;
  discountAmount?: Nullable<GraphQLFloat>;
  subtotal?: Nullable<GraphQLFloat>;
  positionTotal?: Nullable<GraphQLFloat>;
  expenseCategory?: Nullable<GraphQLString>;
  notes?: Nullable<GraphQLString>;
  meta?: Nullable<JSON>;
}

export interface BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownInput {
  id: string;
  purchaseInvoiceHeaderId: string;
  taxId?: Nullable<string>;
  label?: Nullable<GraphQLString>;
  percentage?: Nullable<GraphQLFloat>;
  base?: Nullable<GraphQLFloat>;
  amount?: Nullable<GraphQLFloat>;
}

export interface BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdInput {
  id: string;
  purchaseInvoiceHeaderId?: Nullable<string>;
  taxId?: Nullable<string>;
  label?: Nullable<GraphQLString>;
  percentage?: Nullable<GraphQLFloat>;
  base?: Nullable<GraphQLFloat>;
  amount?: Nullable<GraphQLFloat>;
}

export interface BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownsInput {
  id?: Nullable<string>;
  purchaseInvoiceHeaderId?: Nullable<string>;
  taxId?: Nullable<string>;
  label?: Nullable<GraphQLString>;
  percentage?: Nullable<GraphQLFloat>;
  base?: Nullable<GraphQLFloat>;
  amount?: Nullable<GraphQLFloat>;
}

export interface BusinessPartnerPortalCreatePurchaseInvoiceTraceInput {
  id: string;
  purchaseInvoiceHeaderId: string;
  eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum;
  accountId?: Nullable<string>;
  detail: JSON;
}

export interface BusinessPartnerPortalUpdatePurchaseInvoiceTraceByIdInput {
  id: string;
  purchaseInvoiceHeaderId?: Nullable<string>;
  eventType?: Nullable<BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum>;
  accountId?: Nullable<string>;
  detail?: Nullable<JSON>;
}

export interface BusinessPartnerPortalUpdatePurchaseInvoiceTracesInput {
  id?: Nullable<string>;
  purchaseInvoiceHeaderId?: Nullable<string>;
  eventType?: Nullable<BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum>;
  accountId?: Nullable<string>;
  detail?: Nullable<JSON>;
}

export interface BusinessPartnerPortalCreateSupplierDocumentInput {
  id: string;
  tenantId?: Nullable<string>;
  businessPartnerId?: Nullable<string>;
  legalEntityId?: Nullable<string>;
  receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
  documentNumber?: Nullable<GraphQLString>;
  documentType?: Nullable<BusinessPartnerPortalSupplierDocumentDocumentTypeEnum>;
  status: BusinessPartnerPortalSupplierDocumentStatusEnum;
  classification?: Nullable<BusinessPartnerPortalSupplierDocumentClassificationEnum>;
  file?: Nullable<JSON>;
  fileHash?: Nullable<GraphQLString>;
  supplierInvoiceNumber?: Nullable<GraphQLString>;
  supplierInvoiceDate?: Nullable<GraphQLISODateTime>;
  supplierInvoiceAmount?: Nullable<GraphQLFloat>;
  currencyCode?: Nullable<GraphQLString>;
  externalDocumentId?: Nullable<GraphQLString>;
  externalCompanyCode?: Nullable<GraphQLString>;
  externalProcessingStatus?: Nullable<GraphQLString>;
  purchaseInvoiceHeaderId?: Nullable<string>;
  sentForProcessingAt?: Nullable<GraphQLISODateTime>;
  processedAt?: Nullable<GraphQLISODateTime>;
  linkedAt?: Nullable<GraphQLISODateTime>;
  errorCode?: Nullable<GraphQLString>;
  errorMessage?: Nullable<GraphQLString>;
  retryCount: GraphQLInt;
  lastRetryAt?: Nullable<GraphQLISODateTime>;
  notes?: Nullable<GraphQLString>;
  supplierNotes?: Nullable<GraphQLString>;
  rejectionNotes?: Nullable<GraphQLString>;
  isArchived: GraphQLBoolean;
}

export interface BusinessPartnerPortalUpdateSupplierDocumentByIdInput {
  id: string;
  tenantId?: Nullable<string>;
  businessPartnerId?: Nullable<string>;
  legalEntityId?: Nullable<string>;
  receptionChannel?: Nullable<BusinessPartnerPortalSupplierDocumentReceptionChannelEnum>;
  documentNumber?: Nullable<GraphQLString>;
  documentType?: Nullable<BusinessPartnerPortalSupplierDocumentDocumentTypeEnum>;
  status?: Nullable<BusinessPartnerPortalSupplierDocumentStatusEnum>;
  classification?: Nullable<BusinessPartnerPortalSupplierDocumentClassificationEnum>;
  fileHash?: Nullable<GraphQLString>;
  supplierInvoiceNumber?: Nullable<GraphQLString>;
  supplierInvoiceDate?: Nullable<GraphQLISODateTime>;
  supplierInvoiceAmount?: Nullable<GraphQLFloat>;
  currencyCode?: Nullable<GraphQLString>;
  externalDocumentId?: Nullable<GraphQLString>;
  externalCompanyCode?: Nullable<GraphQLString>;
  externalProcessingStatus?: Nullable<GraphQLString>;
  purchaseInvoiceHeaderId?: Nullable<string>;
  sentForProcessingAt?: Nullable<GraphQLISODateTime>;
  processedAt?: Nullable<GraphQLISODateTime>;
  linkedAt?: Nullable<GraphQLISODateTime>;
  errorCode?: Nullable<GraphQLString>;
  errorMessage?: Nullable<GraphQLString>;
  retryCount?: Nullable<GraphQLInt>;
  lastRetryAt?: Nullable<GraphQLISODateTime>;
  notes?: Nullable<GraphQLString>;
  supplierNotes?: Nullable<GraphQLString>;
  rejectionNotes?: Nullable<GraphQLString>;
  isArchived?: Nullable<GraphQLBoolean>;
}

export interface BusinessPartnerPortalUploadFilesSupplierDocumentInput {
  id: string;
  legalEntityId: string;
  documentNumber?: Nullable<GraphQLString>;
  documentType?: Nullable<BusinessPartnerPortalSupplierDocumentDocumentTypeEnum>;
  supplierInvoiceNumber?: Nullable<GraphQLString>;
  supplierInvoiceDate?: Nullable<GraphQLISODateTime>;
  supplierInvoiceAmount?: Nullable<GraphQLFloat>;
  currencyCode?: Nullable<GraphQLString>;
  supplierNotes?: Nullable<GraphQLString>;
  files: StorageAccountFileManagerFileUploadedInput[];
}

export interface BusinessPartnerPortalUploadFilesSupplierDocumentTenantInput {
  id: string;
  legalEntityId?: Nullable<string>;
  documentNumber?: Nullable<GraphQLString>;
  documentType?: Nullable<BusinessPartnerPortalSupplierDocumentDocumentTypeEnum>;
  supplierInvoiceNumber?: Nullable<GraphQLString>;
  supplierInvoiceDate?: Nullable<GraphQLISODateTime>;
  supplierInvoiceAmount?: Nullable<GraphQLFloat>;
  currencyCode?: Nullable<GraphQLString>;
  supplierNotes?: Nullable<GraphQLString>;
  files: StorageAccountFileManagerFileUploadedInput[];
}

export interface BusinessPartnerPortalUpdateSupplierDocumentsInput {
  id?: Nullable<string>;
  tenantId?: Nullable<string>;
  businessPartnerId?: Nullable<string>;
  legalEntityId?: Nullable<string>;
  receptionChannel?: Nullable<BusinessPartnerPortalSupplierDocumentReceptionChannelEnum>;
  documentNumber?: Nullable<GraphQLString>;
  documentType?: Nullable<BusinessPartnerPortalSupplierDocumentDocumentTypeEnum>;
  status?: Nullable<BusinessPartnerPortalSupplierDocumentStatusEnum>;
  classification?: Nullable<BusinessPartnerPortalSupplierDocumentClassificationEnum>;
  fileHash?: Nullable<GraphQLString>;
  supplierInvoiceNumber?: Nullable<GraphQLString>;
  supplierInvoiceDate?: Nullable<GraphQLISODateTime>;
  supplierInvoiceAmount?: Nullable<GraphQLFloat>;
  currencyCode?: Nullable<GraphQLString>;
  externalDocumentId?: Nullable<GraphQLString>;
  externalCompanyCode?: Nullable<GraphQLString>;
  externalProcessingStatus?: Nullable<GraphQLString>;
  purchaseInvoiceHeaderId?: Nullable<string>;
  sentForProcessingAt?: Nullable<GraphQLISODateTime>;
  processedAt?: Nullable<GraphQLISODateTime>;
  linkedAt?: Nullable<GraphQLISODateTime>;
  errorCode?: Nullable<GraphQLString>;
  errorMessage?: Nullable<GraphQLString>;
  retryCount?: Nullable<GraphQLInt>;
  lastRetryAt?: Nullable<GraphQLISODateTime>;
  notes?: Nullable<GraphQLString>;
  supplierNotes?: Nullable<GraphQLString>;
  rejectionNotes?: Nullable<GraphQLString>;
  isArchived?: Nullable<GraphQLBoolean>;
}

export interface CommonCreateAdministrativeAreaLevel1Input {
  id: string;
  countryId: string;
  code: GraphQLString;
  externalId?: Nullable<GraphQLString>;
  name: GraphQLString;
  slug: GraphQLString;
  latitude?: Nullable<GraphQLFloat>;
  longitude?: Nullable<GraphQLFloat>;
  zoom?: Nullable<GraphQLInt>;
  mapType?: Nullable<CommonAdministrativeAreaLevel1MapTypeEnum>;
}

export interface CommonUpdateAdministrativeAreaLevel1ByIdInput {
  id: string;
  countryId?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  externalId?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  slug?: Nullable<GraphQLString>;
  latitude?: Nullable<GraphQLFloat>;
  longitude?: Nullable<GraphQLFloat>;
  zoom?: Nullable<GraphQLInt>;
  mapType?: Nullable<CommonAdministrativeAreaLevel1MapTypeEnum>;
}

export interface CommonUpdateAdministrativeAreasLevel1Input {
  id?: Nullable<string>;
  countryId?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  externalId?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  slug?: Nullable<GraphQLString>;
  latitude?: Nullable<GraphQLFloat>;
  longitude?: Nullable<GraphQLFloat>;
  zoom?: Nullable<GraphQLInt>;
  mapType?: Nullable<CommonAdministrativeAreaLevel1MapTypeEnum>;
}

export interface CommonCreateAdministrativeAreaLevel2Input {
  id: string;
  countryId: string;
  administrativeAreaLevel1Id: string;
  code: GraphQLString;
  externalId?: Nullable<GraphQLString>;
  name: GraphQLString;
  slug: GraphQLString;
  latitude?: Nullable<GraphQLFloat>;
  longitude?: Nullable<GraphQLFloat>;
  zoom?: Nullable<GraphQLInt>;
  mapType?: Nullable<CommonAdministrativeAreaLevel2MapTypeEnum>;
}

export interface CommonUpdateAdministrativeAreaLevel2ByIdInput {
  id: string;
  countryId?: Nullable<string>;
  administrativeAreaLevel1Id?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  externalId?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  slug?: Nullable<GraphQLString>;
  latitude?: Nullable<GraphQLFloat>;
  longitude?: Nullable<GraphQLFloat>;
  zoom?: Nullable<GraphQLInt>;
  mapType?: Nullable<CommonAdministrativeAreaLevel2MapTypeEnum>;
}

export interface CommonUpdateAdministrativeAreasLevel2Input {
  id?: Nullable<string>;
  countryId?: Nullable<string>;
  administrativeAreaLevel1Id?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  externalId?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  slug?: Nullable<GraphQLString>;
  latitude?: Nullable<GraphQLFloat>;
  longitude?: Nullable<GraphQLFloat>;
  zoom?: Nullable<GraphQLInt>;
  mapType?: Nullable<CommonAdministrativeAreaLevel2MapTypeEnum>;
}

export interface CommonCreateAdministrativeAreaLevel3Input {
  id: string;
  countryId: string;
  administrativeAreaLevel1Id: string;
  administrativeAreaLevel2Id: string;
  code: GraphQLString;
  externalId?: Nullable<GraphQLString>;
  name: GraphQLString;
  slug: GraphQLString;
  latitude?: Nullable<GraphQLFloat>;
  longitude?: Nullable<GraphQLFloat>;
  zoom?: Nullable<GraphQLInt>;
  mapType?: Nullable<CommonAdministrativeAreaLevel3MapTypeEnum>;
}

export interface CommonUpdateAdministrativeAreaLevel3ByIdInput {
  id: string;
  countryId?: Nullable<string>;
  administrativeAreaLevel1Id?: Nullable<string>;
  administrativeAreaLevel2Id?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  externalId?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  slug?: Nullable<GraphQLString>;
  latitude?: Nullable<GraphQLFloat>;
  longitude?: Nullable<GraphQLFloat>;
  zoom?: Nullable<GraphQLInt>;
  mapType?: Nullable<CommonAdministrativeAreaLevel3MapTypeEnum>;
}

export interface CommonUpdateAdministrativeAreasLevel3Input {
  id?: Nullable<string>;
  countryId?: Nullable<string>;
  administrativeAreaLevel1Id?: Nullable<string>;
  administrativeAreaLevel2Id?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  externalId?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  slug?: Nullable<GraphQLString>;
  latitude?: Nullable<GraphQLFloat>;
  longitude?: Nullable<GraphQLFloat>;
  zoom?: Nullable<GraphQLInt>;
  mapType?: Nullable<CommonAdministrativeAreaLevel3MapTypeEnum>;
}

export interface CommonCreateCountryInput {
  id: string;
  iso3166Alpha2: GraphQLString;
  iso3166Alpha3: GraphQLString;
  iso3166Numeric: GraphQLString;
  externalId?: Nullable<GraphQLString>;
  prefix?: Nullable<GraphQLString>;
  image?: Nullable<GraphQLString>;
  sort?: Nullable<GraphQLInt>;
  administrativeAreas?: Nullable<JSON>;
  latitude?: Nullable<GraphQLFloat>;
  longitude?: Nullable<GraphQLFloat>;
  zoom?: Nullable<GraphQLInt>;
  mapType?: Nullable<CommonCountryMapTypeEnum>;
  name: GraphQLString;
  slug: GraphQLString;
  administrativeAreaLevel1?: Nullable<GraphQLString>;
  administrativeAreaLevel2?: Nullable<GraphQLString>;
  administrativeAreaLevel3?: Nullable<GraphQLString>;
}

export interface CommonUpdateCountryByIdInput {
  id: string;
  iso3166Alpha2?: Nullable<GraphQLString>;
  iso3166Alpha3?: Nullable<GraphQLString>;
  iso3166Numeric?: Nullable<GraphQLString>;
  externalId?: Nullable<GraphQLString>;
  prefix?: Nullable<GraphQLString>;
  image?: Nullable<GraphQLString>;
  sort?: Nullable<GraphQLInt>;
  administrativeAreas?: Nullable<JSON>;
  latitude?: Nullable<GraphQLFloat>;
  longitude?: Nullable<GraphQLFloat>;
  zoom?: Nullable<GraphQLInt>;
  mapType?: Nullable<CommonCountryMapTypeEnum>;
  name?: Nullable<GraphQLString>;
  slug?: Nullable<GraphQLString>;
  administrativeAreaLevel1?: Nullable<GraphQLString>;
  administrativeAreaLevel2?: Nullable<GraphQLString>;
  administrativeAreaLevel3?: Nullable<GraphQLString>;
}

export interface CommonUpdateCountriesInput {
  id?: Nullable<string>;
  iso3166Alpha2?: Nullable<GraphQLString>;
  iso3166Alpha3?: Nullable<GraphQLString>;
  iso3166Numeric?: Nullable<GraphQLString>;
  externalId?: Nullable<GraphQLString>;
  prefix?: Nullable<GraphQLString>;
  image?: Nullable<GraphQLString>;
  sort?: Nullable<GraphQLInt>;
  administrativeAreas?: Nullable<JSON>;
  latitude?: Nullable<GraphQLFloat>;
  longitude?: Nullable<GraphQLFloat>;
  zoom?: Nullable<GraphQLInt>;
  mapType?: Nullable<CommonCountryMapTypeEnum>;
  name?: Nullable<GraphQLString>;
  slug?: Nullable<GraphQLString>;
  administrativeAreaLevel1?: Nullable<GraphQLString>;
  administrativeAreaLevel2?: Nullable<GraphQLString>;
  administrativeAreaLevel3?: Nullable<GraphQLString>;
}

export interface CommonCreateLangInput {
  id: string;
  name: GraphQLString;
  image?: Nullable<GraphQLString>;
  iso6392: GraphQLString;
  iso6393: GraphQLString;
  ietf: GraphQLString;
  externalId?: Nullable<GraphQLString>;
  dir: CommonLangDirEnum;
  sort?: Nullable<GraphQLInt>;
  isActive: GraphQLBoolean;
}

export interface CommonUpdateLangByIdInput {
  id: string;
  name?: Nullable<GraphQLString>;
  image?: Nullable<GraphQLString>;
  iso6392?: Nullable<GraphQLString>;
  iso6393?: Nullable<GraphQLString>;
  ietf?: Nullable<GraphQLString>;
  externalId?: Nullable<GraphQLString>;
  dir?: Nullable<CommonLangDirEnum>;
  sort?: Nullable<GraphQLInt>;
  isActive?: Nullable<GraphQLBoolean>;
}

export interface CommonUpdateLangsInput {
  id?: Nullable<string>;
  name?: Nullable<GraphQLString>;
  image?: Nullable<GraphQLString>;
  iso6392?: Nullable<GraphQLString>;
  iso6393?: Nullable<GraphQLString>;
  ietf?: Nullable<GraphQLString>;
  externalId?: Nullable<GraphQLString>;
  dir?: Nullable<CommonLangDirEnum>;
  sort?: Nullable<GraphQLInt>;
  isActive?: Nullable<GraphQLBoolean>;
}

export interface DashboardCreateLayoutItemInput {
  id: string;
  layoutId: string;
  widgetId: GraphQLString;
  x: GraphQLInt;
  y: GraphQLInt;
  cols: GraphQLInt;
  rows: GraphQLInt;
  sort?: Nullable<GraphQLInt>;
  config?: Nullable<JSON>;
}

export interface DashboardUpdateLayoutItemByIdInput {
  id: string;
  layoutId?: Nullable<string>;
  widgetId?: Nullable<GraphQLString>;
  x?: Nullable<GraphQLInt>;
  y?: Nullable<GraphQLInt>;
  cols?: Nullable<GraphQLInt>;
  rows?: Nullable<GraphQLInt>;
  sort?: Nullable<GraphQLInt>;
  config?: Nullable<JSON>;
}

export interface DashboardUpdateLayoutItemsInput {
  id?: Nullable<string>;
  layoutId?: Nullable<string>;
  widgetId?: Nullable<GraphQLString>;
  x?: Nullable<GraphQLInt>;
  y?: Nullable<GraphQLInt>;
  cols?: Nullable<GraphQLInt>;
  rows?: Nullable<GraphQLInt>;
  sort?: Nullable<GraphQLInt>;
  config?: Nullable<JSON>;
}

export interface DashboardCreateLayoutInput {
  id: string;
  accountId?: Nullable<string>;
  roleId?: Nullable<string>;
  name?: Nullable<GraphQLString>;
}

export interface DashboardUpdateLayoutByIdInput {
  id: string;
  accountId?: Nullable<string>;
  roleId?: Nullable<string>;
  name?: Nullable<GraphQLString>;
}

export interface DashboardUpdateLayoutsInput {
  id?: Nullable<string>;
  accountId?: Nullable<string>;
  roleId?: Nullable<string>;
  name?: Nullable<GraphQLString>;
}

export interface DashboardSaveMyLayoutItemInput {
  id?: Nullable<string>;
  widgetId: GraphQLString;
  x: GraphQLInt;
  y: GraphQLInt;
  cols: GraphQLInt;
  rows: GraphQLInt;
  sort?: Nullable<GraphQLInt>;
  config?: Nullable<JSON>;
}

export interface DashboardSaveMyLayoutInput {
  id?: Nullable<string>;
  name?: Nullable<GraphQLString>;
  items: DashboardSaveMyLayoutItemInput[];
}

export interface FiscalCreatePositionInput {
  id: string;
  code: GraphQLString;
  name: GraphQLString;
  description?: Nullable<GraphQLString>;
  isActive: GraphQLBoolean;
}

export interface FiscalUpdatePositionByIdInput {
  id: string;
  code?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  description?: Nullable<GraphQLString>;
  isActive?: Nullable<GraphQLBoolean>;
}

export interface FiscalUpdatePositionsInput {
  id?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  description?: Nullable<GraphQLString>;
  isActive?: Nullable<GraphQLBoolean>;
}

export interface FiscalCreateTaxGroupInput {
  id: string;
  code: GraphQLString;
  name: GraphQLString;
  isActive: GraphQLBoolean;
}

export interface FiscalUpdateTaxGroupByIdInput {
  id: string;
  code?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  isActive?: Nullable<GraphQLBoolean>;
}

export interface FiscalUpdateTaxGroupsInput {
  id?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  isActive?: Nullable<GraphQLBoolean>;
}

export interface FiscalCreateTaxPositionInput {
  taxId: string;
  positionId: string;
}

export interface FiscalUpdateTaxPositionByIdInput {
  taxId: string;
  positionId: string;
}

export interface FiscalUpdateTaxesPositionsInput {
  taxId?: Nullable<string>;
  positionId?: Nullable<string>;
}

export interface FiscalCreateTaxInput {
  id: string;
  externalId?: Nullable<GraphQLString>;
  code: GraphQLString;
  name: GraphQLString;
  percentage: GraphQLFloat;
  taxGroupId: string;
  category: FiscalTaxCategoryEnum;
  scope: FiscalTaxScopeEnum;
  countryId: string;
  administrativeAreaLevel1Id?: Nullable<string>;
  positionIds?: Nullable<string[]>;
  isActive: GraphQLBoolean;
}

export interface FiscalUpdateTaxByIdInput {
  id: string;
  externalId?: Nullable<GraphQLString>;
  code?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  percentage?: Nullable<GraphQLFloat>;
  taxGroupId?: Nullable<string>;
  category?: Nullable<FiscalTaxCategoryEnum>;
  scope?: Nullable<FiscalTaxScopeEnum>;
  countryId?: Nullable<string>;
  administrativeAreaLevel1Id?: Nullable<string>;
  positionIds?: Nullable<string[]>;
  isActive?: Nullable<GraphQLBoolean>;
}

export interface FiscalUpdateTaxesInput {
  id?: Nullable<string>;
  externalId?: Nullable<GraphQLString>;
  code?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  percentage?: Nullable<GraphQLFloat>;
  taxGroupId?: Nullable<string>;
  category?: Nullable<FiscalTaxCategoryEnum>;
  scope?: Nullable<FiscalTaxScopeEnum>;
  countryId?: Nullable<string>;
  administrativeAreaLevel1Id?: Nullable<string>;
  positionIds?: Nullable<string[]>;
  isActive?: Nullable<GraphQLBoolean>;
}

export interface FixtureCustomFieldChildCustomFieldValueInput {
  definitionId: string;
  value?: Nullable<JSON>;
}

export interface FixtureCreateCustomFieldChildInput {
  id: string;
  parentId: string;
  code: GraphQLString;
  name: GraphQLString;
  customFieldValues?: Nullable<FixtureCustomFieldChildCustomFieldValueInput[]>;
}

export interface FixtureUpdateCustomFieldChildByIdInput {
  id: string;
  parentId?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  customFieldValues?: Nullable<FixtureCustomFieldChildCustomFieldValueInput[]>;
}

export interface FixtureUpdateCustomFieldChildrenInput {
  id?: Nullable<string>;
  parentId?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
}

export interface FixtureCustomFieldParentCustomFieldValueInput {
  definitionId: string;
  value?: Nullable<JSON>;
}

export interface FixtureCreateCustomFieldParentInput {
  id: string;
  code: GraphQLString;
  name: GraphQLString;
  customFieldValues?: Nullable<FixtureCustomFieldParentCustomFieldValueInput[]>;
}

export interface FixtureUpdateCustomFieldParentByIdInput {
  id: string;
  code?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  customFieldValues?: Nullable<FixtureCustomFieldParentCustomFieldValueInput[]>;
}

export interface FixtureUpdateCustomFieldParentsInput {
  id?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
}

export interface FixtureCreateLargeCatalogItemInput {
  id: string;
  code: GraphQLString;
  name: GraphQLString;
}

export interface FixtureUpdateLargeCatalogItemByIdInput {
  id: string;
  code?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
}

export interface FixtureUpdateLargeCatalogItemsInput {
  id?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
}

export interface FixtureCreateRelationHostDialogAsyncMultipleItemInput {
  relationHostDialogId: string;
  asyncMultipleItemId: string;
}

export interface FixtureUpdateRelationHostDialogAsyncMultipleItemByIdInput {
  relationHostDialogId: string;
  asyncMultipleItemId: string;
}

export interface FixtureUpdateRelationHostDialogAsyncMultipleItemsInput {
  relationHostDialogId?: Nullable<string>;
  asyncMultipleItemId?: Nullable<string>;
}

export interface FixtureCreateRelationHostDialogMultipleSearchItemInput {
  relationHostDialogId: string;
  multipleSearchItemId: string;
}

export interface FixtureUpdateRelationHostDialogMultipleSearchItemByIdInput {
  relationHostDialogId: string;
  multipleSearchItemId: string;
}

export interface FixtureUpdateRelationHostDialogMultipleSearchItemsInput {
  relationHostDialogId?: Nullable<string>;
  multipleSearchItemId?: Nullable<string>;
}

export interface FixtureCreateRelationHostDialogMultipleSelectItemInput {
  relationHostDialogId: string;
  multipleSelectItemId: string;
}

export interface FixtureUpdateRelationHostDialogMultipleSelectItemByIdInput {
  relationHostDialogId: string;
  multipleSelectItemId: string;
}

export interface FixtureUpdateRelationHostDialogMultipleSelectItemsInput {
  relationHostDialogId?: Nullable<string>;
  multipleSelectItemId?: Nullable<string>;
}

export interface FixtureCreateRelationHostDialogInput {
  id: string;
  code: GraphQLString;
  selectItemId?: Nullable<string>;
  searchItemId?: Nullable<string>;
  asyncItemId?: Nullable<string>;
  gridItemId?: Nullable<string>;
  multipleSelectItemIds?: Nullable<string[]>;
  multipleSearchItemIds?: Nullable<string[]>;
  asyncMultipleItemIds?: Nullable<string[]>;
}

export interface FixtureUpdateRelationHostDialogByIdInput {
  id: string;
  code?: Nullable<GraphQLString>;
  selectItemId?: Nullable<string>;
  searchItemId?: Nullable<string>;
  asyncItemId?: Nullable<string>;
  gridItemId?: Nullable<string>;
  multipleSelectItemIds?: Nullable<string[]>;
  multipleSearchItemIds?: Nullable<string[]>;
  asyncMultipleItemIds?: Nullable<string[]>;
}

export interface FixtureUpdateRelationHostDialogsInput {
  id?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  selectItemId?: Nullable<string>;
  searchItemId?: Nullable<string>;
  asyncItemId?: Nullable<string>;
  gridItemId?: Nullable<string>;
  multipleSelectItemIds?: Nullable<string[]>;
  multipleSearchItemIds?: Nullable<string[]>;
  asyncMultipleItemIds?: Nullable<string[]>;
}

export interface FixtureCreateRelationHostViewAsyncMultipleItemInput {
  relationHostViewId: string;
  asyncMultipleItemId: string;
}

export interface FixtureUpdateRelationHostViewAsyncMultipleItemByIdInput {
  relationHostViewId: string;
  asyncMultipleItemId: string;
}

export interface FixtureUpdateRelationHostViewAsyncMultipleItemsInput {
  relationHostViewId?: Nullable<string>;
  asyncMultipleItemId?: Nullable<string>;
}

export interface FixtureCreateRelationHostViewGridMultipleItemInput {
  relationHostViewId: string;
  gridMultipleItemId: string;
}

export interface FixtureUpdateRelationHostViewGridMultipleItemByIdInput {
  relationHostViewId: string;
  gridMultipleItemId: string;
}

export interface FixtureUpdateRelationHostViewGridMultipleItemsInput {
  relationHostViewId?: Nullable<string>;
  gridMultipleItemId?: Nullable<string>;
}

export interface FixtureCreateRelationHostViewMultipleSearchItemInput {
  relationHostViewId: string;
  multipleSearchItemId: string;
}

export interface FixtureUpdateRelationHostViewMultipleSearchItemByIdInput {
  relationHostViewId: string;
  multipleSearchItemId: string;
}

export interface FixtureUpdateRelationHostViewMultipleSearchItemsInput {
  relationHostViewId?: Nullable<string>;
  multipleSearchItemId?: Nullable<string>;
}

export interface FixtureCreateRelationHostViewMultipleSelectItemInput {
  relationHostViewId: string;
  multipleSelectItemId: string;
}

export interface FixtureUpdateRelationHostViewMultipleSelectItemByIdInput {
  relationHostViewId: string;
  multipleSelectItemId: string;
}

export interface FixtureUpdateRelationHostViewMultipleSelectItemsInput {
  relationHostViewId?: Nullable<string>;
  multipleSelectItemId?: Nullable<string>;
}

export interface FixtureCreateRelationHostViewInput {
  id: string;
  code: GraphQLString;
  selectItemId?: Nullable<string>;
  searchItemId?: Nullable<string>;
  asyncItemId?: Nullable<string>;
  gridItemId?: Nullable<string>;
  multipleSelectItemIds?: Nullable<string[]>;
  multipleSearchItemIds?: Nullable<string[]>;
  asyncMultipleItemIds?: Nullable<string[]>;
  gridMultipleItemIds?: Nullable<string[]>;
}

export interface FixtureUpdateRelationHostViewByIdInput {
  id: string;
  code?: Nullable<GraphQLString>;
  selectItemId?: Nullable<string>;
  searchItemId?: Nullable<string>;
  asyncItemId?: Nullable<string>;
  gridItemId?: Nullable<string>;
  multipleSelectItemIds?: Nullable<string[]>;
  multipleSearchItemIds?: Nullable<string[]>;
  asyncMultipleItemIds?: Nullable<string[]>;
  gridMultipleItemIds?: Nullable<string[]>;
}

export interface FixtureUpdateRelationHostViewsInput {
  id?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  selectItemId?: Nullable<string>;
  searchItemId?: Nullable<string>;
  asyncItemId?: Nullable<string>;
  gridItemId?: Nullable<string>;
  multipleSelectItemIds?: Nullable<string[]>;
  multipleSearchItemIds?: Nullable<string[]>;
  asyncMultipleItemIds?: Nullable<string[]>;
  gridMultipleItemIds?: Nullable<string[]>;
}

export interface FixtureCreateSmallCatalogItemInput {
  id: string;
  code: GraphQLString;
  name: GraphQLString;
}

export interface FixtureUpdateSmallCatalogItemByIdInput {
  id: string;
  code?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
}

export interface FixtureUpdateSmallCatalogItemsInput {
  id?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
}

export interface FixtureCreateStatefulItemInput {
  id: string;
  code: GraphQLString;
  channel?: Nullable<GraphQLString>;
}

export interface FixtureUpdateStatefulItemByIdInput {
  id: string;
  code?: Nullable<GraphQLString>;
  channel?: Nullable<GraphQLString>;
}

export interface FixtureTransitionStatefulItemInput {
  id: string;
  toStateId: string;
}

export interface FixtureResolveStatefulItemInput {
  id: string;
  quantity: GraphQLInt;
  photo: Upload;
}

export interface FixtureUpdateStatefulItemsInput {
  id?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  channel?: Nullable<GraphQLString>;
}

export interface HubCreateAppAccountInput {
  appId: string;
  accountId: string;
  isFavorite: GraphQLBoolean;
  x?: Nullable<GraphQLInt>;
  y?: Nullable<GraphQLInt>;
}

export interface HubUpdateAppAccountByIdInput {
  appId: string;
  accountId: string;
  isFavorite?: Nullable<GraphQLBoolean>;
  x?: Nullable<GraphQLInt>;
  y?: Nullable<GraphQLInt>;
}

export interface HubUpdateAppsAccountsInput {
  appId?: Nullable<string>;
  accountId?: Nullable<string>;
  isFavorite?: Nullable<GraphQLBoolean>;
  x?: Nullable<GraphQLInt>;
  y?: Nullable<GraphQLInt>;
}

export interface HubCreateAppInput {
  id: string;
  code: GraphQLString;
  name: GraphQLString;
  description?: Nullable<GraphQLString>;
  url: GraphQLString;
  icon?: Nullable<GraphQLString>;
  color?: Nullable<GraphQLString>;
  sort?: Nullable<GraphQLInt>;
  applicationId: string;
  redirectUri: GraphQLString;
  isActive: GraphQLBoolean;
}

export interface HubUpdateAppByIdInput {
  id: string;
  code?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  description?: Nullable<GraphQLString>;
  url?: Nullable<GraphQLString>;
  icon?: Nullable<GraphQLString>;
  color?: Nullable<GraphQLString>;
  sort?: Nullable<GraphQLInt>;
  applicationId?: Nullable<string>;
  isActive?: Nullable<GraphQLBoolean>;
}

export interface HubUpdateAppsInput {
  id?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  description?: Nullable<GraphQLString>;
  url?: Nullable<GraphQLString>;
  icon?: Nullable<GraphQLString>;
  color?: Nullable<GraphQLString>;
  sort?: Nullable<GraphQLInt>;
  applicationId?: Nullable<string>;
  isActive?: Nullable<GraphQLBoolean>;
}

export interface HubToggleFavoriteAppInput {
  appId: string;
}

export interface HubSaveMyLaunchpadLayoutItemInput {
  appId: string;
  isFavorite: GraphQLBoolean;
  x?: Nullable<GraphQLInt>;
  y?: Nullable<GraphQLInt>;
}

export interface HubSaveMyLaunchpadLayoutInput {
  items: HubSaveMyLaunchpadLayoutItemInput[];
}

export interface IamCreateAccountInput {
  id: string;
  type: IamAccountTypeEnum;
  code?: Nullable<GraphQLString>;
  email?: Nullable<GraphQLString>;
  username: GraphQLString;
  isActive: GraphQLBoolean;
  clientId: string;
  tags?: Nullable<GraphQLString[]>;
  scopes?: Nullable<GraphQLString[]>;
  hasAddChildTenants: GraphQLBoolean;
  meta?: Nullable<JSON>;
  roleIds?: Nullable<string[]>;
  tenantIds?: Nullable<string[]>;
  user?: Nullable<IamCreateUserInput>;
}

export interface IamUpdateAccountByIdInput {
  id: string;
  type?: Nullable<IamAccountTypeEnum>;
  code?: Nullable<GraphQLString>;
  email?: Nullable<GraphQLString>;
  username?: Nullable<GraphQLString>;
  isActive?: Nullable<GraphQLBoolean>;
  clientId?: Nullable<string>;
  tags?: Nullable<GraphQLString[]>;
  scopes?: Nullable<GraphQLString[]>;
  hasAddChildTenants?: Nullable<GraphQLBoolean>;
  meta?: Nullable<JSON>;
  roleIds?: Nullable<string[]>;
  tenantIds?: Nullable<string[]>;
  user?: Nullable<IamUpdateUserByIdInput>;
}

export interface IamUpdateMeUserInput {
  name?: Nullable<GraphQLString>;
  surname?: Nullable<GraphQLString>;
  mobile?: Nullable<GraphQLString>;
  langId?: Nullable<string>;
  avatar?: Nullable<GraphQLString>;
}

export interface IamUpdateMeAccountInput {
  email?: Nullable<GraphQLString>;
  username?: Nullable<GraphQLString>;
  currentPassword?: Nullable<GraphQLString>;
  user?: Nullable<IamUpdateMeUserInput>;
}

export interface IamMeMetaItemsInput {
  key: GraphQLString;
  items: JSON;
}

export interface IamUpdateAccountsInput {
  id?: Nullable<string>;
  type?: Nullable<IamAccountTypeEnum>;
  code?: Nullable<GraphQLString>;
  email?: Nullable<GraphQLString>;
  username?: Nullable<GraphQLString>;
  isActive?: Nullable<GraphQLBoolean>;
  clientId?: Nullable<string>;
  tags?: Nullable<GraphQLString[]>;
  scopes?: Nullable<GraphQLString[]>;
  meta?: Nullable<JSON>;
  roleIds?: Nullable<string[]>;
  tenantIds?: Nullable<string[]>;
  user?: Nullable<IamUpdateUsersInput>;
}

export interface IamCreateBoundedContextInput {
  id: string;
  name: GraphQLString;
  root: GraphQLString;
  sort?: Nullable<GraphQLInt>;
  isActive: GraphQLBoolean;
}

export interface IamUpdateBoundedContextByIdInput {
  id: string;
  name?: Nullable<GraphQLString>;
  root?: Nullable<GraphQLString>;
  sort?: Nullable<GraphQLInt>;
  isActive?: Nullable<GraphQLBoolean>;
}

export interface IamUpdateBoundedContextsInput {
  id?: Nullable<string>;
  name?: Nullable<GraphQLString>;
  root?: Nullable<GraphQLString>;
  sort?: Nullable<GraphQLInt>;
  isActive?: Nullable<GraphQLBoolean>;
}

export interface IamCreatePermissionRoleInput {
  permissionId: string;
  roleId: string;
}

export interface IamUpdatePermissionRoleByIdInput {
  permissionId: string;
  roleId: string;
}

export interface IamUpdatePermissionsRolesInput {
  permissionId?: Nullable<string>;
  roleId?: Nullable<string>;
}

export interface IamCreatePermissionInput {
  id: string;
  name: GraphQLString;
  boundedContextId: string;
  roleIds?: Nullable<string[]>;
}

export interface IamUpdatePermissionByIdInput {
  id: string;
  name?: Nullable<GraphQLString>;
  boundedContextId?: Nullable<string>;
  roleIds?: Nullable<string[]>;
}

export interface IamUpdatePermissionsInput {
  id?: Nullable<string>;
  name?: Nullable<GraphQLString>;
  boundedContextId?: Nullable<string>;
  roleIds?: Nullable<string[]>;
}

export interface IamCreateRoleAccountInput {
  roleId: string;
  accountId: string;
}

export interface IamUpdateRoleAccountByIdInput {
  roleId: string;
  accountId: string;
}

export interface IamUpdateRolesAccountsInput {
  roleId?: Nullable<string>;
  accountId?: Nullable<string>;
}

export interface IamCreateRoleInput {
  id: string;
  name: GraphQLString;
  code?: Nullable<GraphQLString>;
  defaultRedirection?: Nullable<GraphQLString>;
  hasHiddenVerticalNavigation?: Nullable<GraphQLBoolean>;
  isMaster: GraphQLBoolean;
  permissionIds?: Nullable<string[]>;
  accountIds?: Nullable<string[]>;
}

export interface IamUpdateRoleByIdInput {
  id: string;
  name?: Nullable<GraphQLString>;
  code?: Nullable<GraphQLString>;
  defaultRedirection?: Nullable<GraphQLString>;
  hasHiddenVerticalNavigation?: Nullable<GraphQLBoolean>;
  isMaster?: Nullable<GraphQLBoolean>;
  permissionIds?: Nullable<string[]>;
  accountIds?: Nullable<string[]>;
}

export interface IamUpdateRolesInput {
  id?: Nullable<string>;
  name?: Nullable<GraphQLString>;
  code?: Nullable<GraphQLString>;
  defaultRedirection?: Nullable<GraphQLString>;
  hasHiddenVerticalNavigation?: Nullable<GraphQLBoolean>;
  isMaster?: Nullable<GraphQLBoolean>;
  permissionIds?: Nullable<string[]>;
  accountIds?: Nullable<string[]>;
}

export interface IamCreateTagInput {
  id: string;
  name: GraphQLString;
}

export interface IamUpdateTagByIdInput {
  id: string;
  name?: Nullable<GraphQLString>;
}

export interface IamUpdateTagsInput {
  id?: Nullable<string>;
  name?: Nullable<GraphQLString>;
}

export interface IamCreateTenantAccountInput {
  tenantId: string;
  accountId: string;
}

export interface IamUpdateTenantAccountByIdInput {
  tenantId: string;
  accountId: string;
}

export interface IamUpdateTenantsAccountsInput {
  tenantId?: Nullable<string>;
  accountId?: Nullable<string>;
}

export interface IamCreateTenantInput {
  id: string;
  parentId?: Nullable<string>;
  name: GraphQLString;
  code?: Nullable<GraphQLString>;
  logo?: Nullable<JSON>;
  isActive: GraphQLBoolean;
  meta?: Nullable<JSON>;
  accountIds?: Nullable<string[]>;
}

export interface IamUpdateTenantByIdInput {
  id: string;
  parentId?: Nullable<string>;
  name?: Nullable<GraphQLString>;
  code?: Nullable<GraphQLString>;
  logo?: Nullable<JSON>;
  isActive?: Nullable<GraphQLBoolean>;
  meta?: Nullable<JSON>;
  accountIds?: Nullable<string[]>;
}

export interface IamUpdateTenantsInput {
  id?: Nullable<string>;
  parentId?: Nullable<string>;
  name?: Nullable<GraphQLString>;
  code?: Nullable<GraphQLString>;
  logo?: Nullable<JSON>;
  isActive?: Nullable<GraphQLBoolean>;
  meta?: Nullable<JSON>;
  accountIds?: Nullable<string[]>;
}

export interface IamCreateUserInput {
  id: string;
  accountId: string;
  name: GraphQLString;
  surname?: Nullable<GraphQLString>;
  avatar?: Nullable<GraphQLString>;
  mobile?: Nullable<GraphQLString>;
  langId?: Nullable<string>;
  password: GraphQLString;
  rememberToken?: Nullable<GraphQLString>;
  meta?: Nullable<JSON>;
}

export interface IamUpdateUserByIdInput {
  id: string;
  accountId?: Nullable<string>;
  name?: Nullable<GraphQLString>;
  surname?: Nullable<GraphQLString>;
  avatar?: Nullable<GraphQLString>;
  mobile?: Nullable<GraphQLString>;
  langId?: Nullable<string>;
  password?: Nullable<GraphQLString>;
  rememberToken?: Nullable<GraphQLString>;
  meta?: Nullable<JSON>;
}

export interface IamUpdateUsersInput {
  id?: Nullable<string>;
  accountId?: Nullable<string>;
  name?: Nullable<GraphQLString>;
  surname?: Nullable<GraphQLString>;
  avatar?: Nullable<GraphQLString>;
  mobile?: Nullable<GraphQLString>;
  langId?: Nullable<string>;
  password?: Nullable<GraphQLString>;
  rememberToken?: Nullable<GraphQLString>;
  meta?: Nullable<JSON>;
}

export interface OAuthCreateAccessTokenInput {
  id: string;
  clientId: string;
  accountId?: Nullable<string>;
  audience?: Nullable<GraphQLString>;
  isRevoked: GraphQLBoolean;
  expiresAt?: Nullable<GraphQLISODateTime>;
  refreshToken?: Nullable<OAuthCreateRefreshTokenInput>;
}

export interface OAuthUpdateAccessTokenByIdInput {
  id: string;
  clientId?: Nullable<string>;
  accountId?: Nullable<string>;
  audience?: Nullable<GraphQLString>;
  isRevoked?: Nullable<GraphQLBoolean>;
  expiresAt?: Nullable<GraphQLISODateTime>;
  refreshToken?: Nullable<OAuthUpdateRefreshTokenByIdInput>;
}

export interface OAuthUpdateAccessTokensInput {
  id?: Nullable<string>;
  clientId?: Nullable<string>;
  accountId?: Nullable<string>;
  audience?: Nullable<GraphQLString>;
  isRevoked?: Nullable<GraphQLBoolean>;
  expiresAt?: Nullable<GraphQLISODateTime>;
  refreshToken?: Nullable<OAuthUpdateRefreshTokensInput>;
}

export interface OAuthCreateApplicationClientInput {
  applicationId: string;
  clientId: string;
}

export interface OAuthUpdateApplicationClientByIdInput {
  applicationId: string;
  clientId: string;
}

export interface OAuthUpdateApplicationsClientsInput {
  applicationId?: Nullable<string>;
  clientId?: Nullable<string>;
}

export interface OAuthCreateApplicationInput {
  id: string;
  code: GraphQLString;
  name: GraphQLString;
  tokenEndpointAuthMethod: OAuthApplicationTokenEndpointAuthMethodEnum;
  secret?: Nullable<GraphQLString>;
  clientIds?: Nullable<string[]>;
}

export interface OAuthUpdateApplicationByIdInput {
  id: string;
  code?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  tokenEndpointAuthMethod?: Nullable<OAuthApplicationTokenEndpointAuthMethodEnum>;
  secret?: Nullable<GraphQLString>;
  clientIds?: Nullable<string[]>;
}

export interface OAuthUpdateApplicationsInput {
  id?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  tokenEndpointAuthMethod?: Nullable<OAuthApplicationTokenEndpointAuthMethodEnum>;
  secret?: Nullable<GraphQLString>;
  clientIds?: Nullable<string[]>;
}

export interface OAuthCreateAuthorizationCodeInput {
  id: string;
  code: GraphQLString;
  clientId: string;
  accountId: string;
  redirectUri: GraphQLString;
  scopes?: Nullable<JSON>;
  codeChallenge?: Nullable<GraphQLString>;
  codeChallengeMethod?: Nullable<GraphQLString>;
  resource?: Nullable<GraphQLString>;
  expiresAt: GraphQLISODateTime;
  isUsed: GraphQLBoolean;
}

export interface OAuthUpdateAuthorizationCodeByIdInput {
  id: string;
  code?: Nullable<GraphQLString>;
  clientId?: Nullable<string>;
  accountId?: Nullable<string>;
  redirectUri?: Nullable<GraphQLString>;
  scopes?: Nullable<JSON>;
  codeChallenge?: Nullable<GraphQLString>;
  codeChallengeMethod?: Nullable<GraphQLString>;
  resource?: Nullable<GraphQLString>;
  expiresAt?: Nullable<GraphQLISODateTime>;
  isUsed?: Nullable<GraphQLBoolean>;
}

export interface OAuthUpdateAuthorizationCodesInput {
  id?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  clientId?: Nullable<string>;
  accountId?: Nullable<string>;
  redirectUri?: Nullable<GraphQLString>;
  scopes?: Nullable<JSON>;
  codeChallenge?: Nullable<GraphQLString>;
  codeChallengeMethod?: Nullable<GraphQLString>;
  resource?: Nullable<GraphQLString>;
  expiresAt?: Nullable<GraphQLISODateTime>;
  isUsed?: Nullable<GraphQLBoolean>;
}

export interface OAuthCreateBrowserSessionInput {
  id: string;
  tokenHash: GraphQLString;
  accountId: string;
  accessToken: GraphQLString;
  refreshToken: GraphQLString;
  accessTokenExpiresAt: GraphQLISODateTime;
  impersonatedAccountId?: Nullable<string>;
  impersonationAccessToken?: Nullable<GraphQLString>;
  impersonationExpiresAt?: Nullable<GraphQLISODateTime>;
  identityKey: GraphQLString;
  renewalLeaseExpiresAt?: Nullable<GraphQLISODateTime>;
  isRevoked: GraphQLBoolean;
  expiresAt: GraphQLISODateTime;
}

export interface OAuthUpdateBrowserSessionByIdInput {
  id: string;
  tokenHash?: Nullable<GraphQLString>;
  accountId?: Nullable<string>;
  accessToken?: Nullable<GraphQLString>;
  refreshToken?: Nullable<GraphQLString>;
  accessTokenExpiresAt?: Nullable<GraphQLISODateTime>;
  impersonatedAccountId?: Nullable<string>;
  impersonationAccessToken?: Nullable<GraphQLString>;
  impersonationExpiresAt?: Nullable<GraphQLISODateTime>;
  identityKey?: Nullable<GraphQLString>;
  renewalLeaseExpiresAt?: Nullable<GraphQLISODateTime>;
  isRevoked?: Nullable<GraphQLBoolean>;
  expiresAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthUpdateBrowserSessionsInput {
  id?: Nullable<string>;
  tokenHash?: Nullable<GraphQLString>;
  accountId?: Nullable<string>;
  accessToken?: Nullable<GraphQLString>;
  refreshToken?: Nullable<GraphQLString>;
  accessTokenExpiresAt?: Nullable<GraphQLISODateTime>;
  impersonatedAccountId?: Nullable<string>;
  impersonationAccessToken?: Nullable<GraphQLString>;
  impersonationExpiresAt?: Nullable<GraphQLISODateTime>;
  identityKey?: Nullable<GraphQLString>;
  renewalLeaseExpiresAt?: Nullable<GraphQLISODateTime>;
  isRevoked?: Nullable<GraphQLBoolean>;
  expiresAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthCreateClientInput {
  id: string;
  grantType: OAuthClientGrantTypeEnum;
  applicationIds?: Nullable<string[]>;
  scopeOptions?: Nullable<GraphQLString[]>;
  name: GraphQLString;
  isMaster: GraphQLBoolean;
  authUrl?: Nullable<GraphQLString>;
  redirect?: Nullable<GraphQLString>;
  accessTokenLifetimeSeconds?: Nullable<GraphQLInt>;
  refreshTokenLifetimeSeconds?: Nullable<GraphQLInt>;
  isActive: GraphQLBoolean;
}

export interface OAuthUpdateClientByIdInput {
  id: string;
  grantType?: Nullable<OAuthClientGrantTypeEnum>;
  applicationIds?: Nullable<string[]>;
  scopeOptions?: Nullable<GraphQLString[]>;
  name?: Nullable<GraphQLString>;
  isMaster?: Nullable<GraphQLBoolean>;
  authUrl?: Nullable<GraphQLString>;
  redirect?: Nullable<GraphQLString>;
  accessTokenLifetimeSeconds?: Nullable<GraphQLInt>;
  refreshTokenLifetimeSeconds?: Nullable<GraphQLInt>;
  isActive?: Nullable<GraphQLBoolean>;
}

export interface OAuthUpdateClientsInput {
  id?: Nullable<string>;
  grantType?: Nullable<OAuthClientGrantTypeEnum>;
  applicationIds?: Nullable<string[]>;
  scopeOptions?: Nullable<GraphQLString[]>;
  name?: Nullable<GraphQLString>;
  isMaster?: Nullable<GraphQLBoolean>;
  authUrl?: Nullable<GraphQLString>;
  redirect?: Nullable<GraphQLString>;
  accessTokenLifetimeSeconds?: Nullable<GraphQLInt>;
  refreshTokenLifetimeSeconds?: Nullable<GraphQLInt>;
  isActive?: Nullable<GraphQLBoolean>;
}

export interface OAuthCreateCredentialInput {
  id: string;
  grantType: OAuthCredentialGrantTypeEnum;
  accountId: string;
  impersonatorAccountId?: Nullable<string>;
  accessTokenId?: Nullable<string>;
  refreshTokenId?: Nullable<string>;
  ipAddress?: Nullable<GraphQLString>;
  userAgent?: Nullable<GraphQLString>;
}

export interface OAuthUpdateCredentialByIdInput {
  id: string;
  grantType?: Nullable<OAuthCredentialGrantTypeEnum>;
  accountId?: Nullable<string>;
  impersonatorAccountId?: Nullable<string>;
  accessTokenId?: Nullable<string>;
  refreshTokenId?: Nullable<string>;
  ipAddress?: Nullable<GraphQLString>;
  userAgent?: Nullable<GraphQLString>;
}

export interface OAuthUpdateCredentialsInput {
  id?: Nullable<string>;
  grantType?: Nullable<OAuthCredentialGrantTypeEnum>;
  accountId?: Nullable<string>;
  impersonatorAccountId?: Nullable<string>;
  accessTokenId?: Nullable<string>;
  refreshTokenId?: Nullable<string>;
  ipAddress?: Nullable<GraphQLString>;
  userAgent?: Nullable<GraphQLString>;
}

export interface OAuthCreateImpersonateTokenInput {
  targetAccountId: string;
}

export interface OAuthCreateRefreshTokenInput {
  id: string;
  accessTokenId: string;
  tokenHash: GraphQLString;
  authorizationCodeId: string;
  isRevoked: GraphQLBoolean;
  expiresAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthUpdateRefreshTokenByIdInput {
  id: string;
  accessTokenId?: Nullable<string>;
  tokenHash?: Nullable<GraphQLString>;
  authorizationCodeId?: Nullable<string>;
  isRevoked?: Nullable<GraphQLBoolean>;
  expiresAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthUpdateRefreshTokensInput {
  id?: Nullable<string>;
  accessTokenId?: Nullable<string>;
  tokenHash?: Nullable<GraphQLString>;
  authorizationCodeId?: Nullable<string>;
  isRevoked?: Nullable<GraphQLBoolean>;
  expiresAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthCreateScopeInput {
  id: string;
  code: GraphQLString;
  name: GraphQLString;
  roleIds?: Nullable<string[]>;
}

export interface OAuthUpdateScopeByIdInput {
  id: string;
  code?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  roleIds?: Nullable<string[]>;
}

export interface OAuthUpdateScopesInput {
  id?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  roleIds?: Nullable<string[]>;
}

export interface OAuthCreateSessionInput {
  id: string;
  accountId: string;
  isRevoked: GraphQLBoolean;
  expiresAt: GraphQLISODateTime;
}

export interface OAuthUpdateSessionByIdInput {
  id: string;
  accountId?: Nullable<string>;
  isRevoked?: Nullable<GraphQLBoolean>;
  expiresAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthUpdateSessionsInput {
  id?: Nullable<string>;
  accountId?: Nullable<string>;
  isRevoked?: Nullable<GraphQLBoolean>;
  expiresAt?: Nullable<GraphQLISODateTime>;
}

export interface QueueManagerCreateQueueLoadSnapshotInput {
  id: string;
  queueName: GraphQLString;
  bucketStart: GraphQLISODateTime;
  bucketEnd: GraphQLISODateTime;
  completedJobs: GraphQLInt;
  failedJobs: GraphQLInt;
  completedBusyMs: GraphQLInt;
  failedBusyMs: GraphQLInt;
  maxJobDurationMs?: Nullable<GraphQLInt>;
  queueWaitMs: GraphQLInt;
  maxQueueWaitMs?: Nullable<GraphQLInt>;
  retriedJobs: GraphQLInt;
  retryAttempts: GraphQLInt;
  stalledJobs: GraphQLInt;
  hasPossibleRetentionLoss: GraphQLBoolean;
  waitingJobs: GraphQLInt;
  prioritizedJobs: GraphQLInt;
  activeJobs: GraphQLInt;
  delayedJobs: GraphQLInt;
  waitingChildrenJobs: GraphQLInt;
  pausedJobs: GraphQLInt;
  retainedCompletedJobs: GraphQLInt;
  retainedFailedJobs: GraphQLInt;
  isPaused: GraphQLBoolean;
  concurrency: GraphQLInt;
  workers: GraphQLInt;
  slots: GraphQLInt;
  capacityMs: GraphQLInt;
}

export interface QueueManagerUpdateQueueLoadSnapshotByIdInput {
  id: string;
  queueName?: Nullable<GraphQLString>;
  bucketStart?: Nullable<GraphQLISODateTime>;
  bucketEnd?: Nullable<GraphQLISODateTime>;
  completedJobs?: Nullable<GraphQLInt>;
  failedJobs?: Nullable<GraphQLInt>;
  completedBusyMs?: Nullable<GraphQLInt>;
  failedBusyMs?: Nullable<GraphQLInt>;
  maxJobDurationMs?: Nullable<GraphQLInt>;
  queueWaitMs?: Nullable<GraphQLInt>;
  maxQueueWaitMs?: Nullable<GraphQLInt>;
  retriedJobs?: Nullable<GraphQLInt>;
  retryAttempts?: Nullable<GraphQLInt>;
  stalledJobs?: Nullable<GraphQLInt>;
  hasPossibleRetentionLoss?: Nullable<GraphQLBoolean>;
  waitingJobs?: Nullable<GraphQLInt>;
  prioritizedJobs?: Nullable<GraphQLInt>;
  activeJobs?: Nullable<GraphQLInt>;
  delayedJobs?: Nullable<GraphQLInt>;
  waitingChildrenJobs?: Nullable<GraphQLInt>;
  pausedJobs?: Nullable<GraphQLInt>;
  retainedCompletedJobs?: Nullable<GraphQLInt>;
  retainedFailedJobs?: Nullable<GraphQLInt>;
  isPaused?: Nullable<GraphQLBoolean>;
  concurrency?: Nullable<GraphQLInt>;
  workers?: Nullable<GraphQLInt>;
  slots?: Nullable<GraphQLInt>;
  capacityMs?: Nullable<GraphQLInt>;
}

export interface QueueManagerUpdateQueueLoadSnapshotsInput {
  id?: Nullable<string>;
  queueName?: Nullable<GraphQLString>;
  bucketStart?: Nullable<GraphQLISODateTime>;
  bucketEnd?: Nullable<GraphQLISODateTime>;
  completedJobs?: Nullable<GraphQLInt>;
  failedJobs?: Nullable<GraphQLInt>;
  completedBusyMs?: Nullable<GraphQLInt>;
  failedBusyMs?: Nullable<GraphQLInt>;
  maxJobDurationMs?: Nullable<GraphQLInt>;
  queueWaitMs?: Nullable<GraphQLInt>;
  maxQueueWaitMs?: Nullable<GraphQLInt>;
  retriedJobs?: Nullable<GraphQLInt>;
  retryAttempts?: Nullable<GraphQLInt>;
  stalledJobs?: Nullable<GraphQLInt>;
  hasPossibleRetentionLoss?: Nullable<GraphQLBoolean>;
  waitingJobs?: Nullable<GraphQLInt>;
  prioritizedJobs?: Nullable<GraphQLInt>;
  activeJobs?: Nullable<GraphQLInt>;
  delayedJobs?: Nullable<GraphQLInt>;
  waitingChildrenJobs?: Nullable<GraphQLInt>;
  pausedJobs?: Nullable<GraphQLInt>;
  retainedCompletedJobs?: Nullable<GraphQLInt>;
  retainedFailedJobs?: Nullable<GraphQLInt>;
  isPaused?: Nullable<GraphQLBoolean>;
  concurrency?: Nullable<GraphQLInt>;
  workers?: Nullable<GraphQLInt>;
  slots?: Nullable<GraphQLInt>;
  capacityMs?: Nullable<GraphQLInt>;
}

export interface ReportingCreateReportCategoryInput {
  id: string;
  name: GraphQLString;
  color: GraphQLString;
}

export interface ReportingUpdateReportCategoryByIdInput {
  id: string;
  name?: Nullable<GraphQLString>;
  color?: Nullable<GraphQLString>;
}

export interface ReportingUpdateReportCategoriesInput {
  id?: Nullable<string>;
  name?: Nullable<GraphQLString>;
  color?: Nullable<GraphQLString>;
}

export interface ReportingCreateReportFavoriteInput {
  reportId: string;
  accountId: string;
  isFavorite: GraphQLBoolean;
}

export interface ReportingUpdateReportFavoriteByIdInput {
  reportId: string;
  accountId: string;
  isFavorite?: Nullable<GraphQLBoolean>;
}

export interface ReportingUpdateReportsFavoritesInput {
  reportId?: Nullable<string>;
  accountId?: Nullable<string>;
  isFavorite?: Nullable<GraphQLBoolean>;
}

export interface ReportingCreateReportInput {
  id: string;
  definitionKey: GraphQLString;
  name: GraphQLString;
  description?: Nullable<GraphQLString>;
  categoryId: string;
  owner?: Nullable<GraphQLString>;
  updateFrequency?: Nullable<GraphQLString>;
  selection: JSON;
  isSystem: GraphQLBoolean;
  tenantId?: Nullable<string>;
  favoriteIds?: Nullable<string[]>;
}

export interface ReportingUpdateReportByIdInput {
  id: string;
  description?: Nullable<GraphQLString>;
  categoryId?: Nullable<string>;
  owner?: Nullable<GraphQLString>;
  updateFrequency?: Nullable<GraphQLString>;
  tenantId?: Nullable<string>;
  favoriteIds?: Nullable<string[]>;
}

export interface ReportingUpdateReportsInput {
  id?: Nullable<string>;
  description?: Nullable<GraphQLString>;
  categoryId?: Nullable<string>;
  owner?: Nullable<GraphQLString>;
  updateFrequency?: Nullable<GraphQLString>;
  tenantId?: Nullable<string>;
  favoriteIds?: Nullable<string[]>;
}

export interface ReportingReportFilterValueInput {
  text?: Nullable<GraphQLString>;
  number?: Nullable<GraphQLFloat>;
  boolean?: Nullable<GraphQLBoolean>;
  from?: Nullable<GraphQLISODateTime>;
  to?: Nullable<GraphQLISODateTime>;
}

export interface ReportingReportFilterInput {
  id: GraphQLString;
  operator: ReportingReportFilterOperatorEnum;
  value: ReportingReportFilterValueInput;
}

export interface ReportingReportSortInput {
  id: GraphQLString;
  desc: GraphQLBoolean;
}

export interface ReportingReportPaginationInput {
  page: GraphQLInt;
  pageSize: GraphQLInt;
}

export interface ReportingExecuteReportInput {
  reportId: string;
  filters?: Nullable<ReportingReportFilterInput[]>;
  sort?: Nullable<ReportingReportSortInput[]>;
  pagination?: Nullable<ReportingReportPaginationInput>;
}

export interface SapIntegrationCreateSapEventLogInput {
  id: string;
  eventId: GraphQLString;
  type: GraphQLString;
  time: GraphQLISODateTime;
  source: GraphQLString;
  payload?: Nullable<JSON>;
  status: SapIntegrationSapEventLogStatusEnum;
  attempts: GraphQLInt;
  lastAttemptAt?: Nullable<GraphQLISODateTime>;
  connectionId?: Nullable<GraphQLString>;
}

export interface SapIntegrationUpdateSapEventLogByIdInput {
  id: string;
  eventId?: Nullable<GraphQLString>;
  type?: Nullable<GraphQLString>;
  time?: Nullable<GraphQLISODateTime>;
  source?: Nullable<GraphQLString>;
  payload?: Nullable<JSON>;
  status?: Nullable<SapIntegrationSapEventLogStatusEnum>;
  attempts?: Nullable<GraphQLInt>;
  lastAttemptAt?: Nullable<GraphQLISODateTime>;
  connectionId?: Nullable<GraphQLString>;
}

export interface SapIntegrationUpdateSapEventLogsInput {
  id?: Nullable<string>;
  eventId?: Nullable<GraphQLString>;
  type?: Nullable<GraphQLString>;
  time?: Nullable<GraphQLISODateTime>;
  source?: Nullable<GraphQLString>;
  payload?: Nullable<JSON>;
  status?: Nullable<SapIntegrationSapEventLogStatusEnum>;
  attempts?: Nullable<GraphQLInt>;
  lastAttemptAt?: Nullable<GraphQLISODateTime>;
  connectionId?: Nullable<GraphQLString>;
}

export interface SapIntegrationCreateSapPullRecordInput {
  id: string;
  businessObjectCode: GraphQLString;
  sapKey: GraphQLString;
  payload: JSON;
  status: SapIntegrationSapPullRecordStatusEnum;
  attempts: GraphQLInt;
  errorMessage?: Nullable<GraphQLString>;
  processedAt?: Nullable<GraphQLISODateTime>;
}

export interface SapIntegrationUpdateSapPullRecordByIdInput {
  id: string;
  businessObjectCode?: Nullable<GraphQLString>;
  sapKey?: Nullable<GraphQLString>;
  payload?: Nullable<JSON>;
  status?: Nullable<SapIntegrationSapPullRecordStatusEnum>;
  attempts?: Nullable<GraphQLInt>;
  errorMessage?: Nullable<GraphQLString>;
  processedAt?: Nullable<GraphQLISODateTime>;
}

export interface SapIntegrationUpdateSapPullRecordsInput {
  id?: Nullable<string>;
  businessObjectCode?: Nullable<GraphQLString>;
  sapKey?: Nullable<GraphQLString>;
  payload?: Nullable<JSON>;
  status?: Nullable<SapIntegrationSapPullRecordStatusEnum>;
  attempts?: Nullable<GraphQLInt>;
  errorMessage?: Nullable<GraphQLString>;
  processedAt?: Nullable<GraphQLISODateTime>;
}

export interface SapIntegrationCreateSapPullSourceInput {
  id: string;
  businessObjectCode: GraphQLString;
  service: GraphQLString;
  entitySet: GraphQLString;
  keyField: GraphQLString;
  expand?: Nullable<GraphQLString>;
  select?: Nullable<GraphQLString>;
  creationDateField: GraphQLString;
  creationTimeField: GraphQLString;
  changeDateField: GraphQLString;
  changeTimeField: GraphQLString;
  pageSize: GraphQLInt;
  intervalMinutes: GraphQLInt;
  overlapSeconds: GraphQLInt;
  maxAttempts: GraphQLInt;
  retentionDays: GraphQLInt;
  isActive: GraphQLBoolean;
  watermarkDate?: Nullable<GraphQLISODateTime>;
  watermarkTime?: Nullable<GraphQLString>;
  creationWatermarkDate?: Nullable<GraphQLISODateTime>;
  creationWatermarkTime?: Nullable<GraphQLString>;
}

export interface SapIntegrationUpdateSapPullSourceByIdInput {
  id: string;
  businessObjectCode?: Nullable<GraphQLString>;
  service?: Nullable<GraphQLString>;
  entitySet?: Nullable<GraphQLString>;
  keyField?: Nullable<GraphQLString>;
  expand?: Nullable<GraphQLString>;
  select?: Nullable<GraphQLString>;
  creationDateField?: Nullable<GraphQLString>;
  creationTimeField?: Nullable<GraphQLString>;
  changeDateField?: Nullable<GraphQLString>;
  changeTimeField?: Nullable<GraphQLString>;
  pageSize?: Nullable<GraphQLInt>;
  intervalMinutes?: Nullable<GraphQLInt>;
  overlapSeconds?: Nullable<GraphQLInt>;
  maxAttempts?: Nullable<GraphQLInt>;
  retentionDays?: Nullable<GraphQLInt>;
  isActive?: Nullable<GraphQLBoolean>;
  watermarkDate?: Nullable<GraphQLISODateTime>;
  watermarkTime?: Nullable<GraphQLString>;
  creationWatermarkDate?: Nullable<GraphQLISODateTime>;
  creationWatermarkTime?: Nullable<GraphQLString>;
}

export interface SapIntegrationUpdateSapPullSourcesInput {
  id?: Nullable<string>;
  businessObjectCode?: Nullable<GraphQLString>;
  service?: Nullable<GraphQLString>;
  entitySet?: Nullable<GraphQLString>;
  keyField?: Nullable<GraphQLString>;
  expand?: Nullable<GraphQLString>;
  select?: Nullable<GraphQLString>;
  creationDateField?: Nullable<GraphQLString>;
  creationTimeField?: Nullable<GraphQLString>;
  changeDateField?: Nullable<GraphQLString>;
  changeTimeField?: Nullable<GraphQLString>;
  pageSize?: Nullable<GraphQLInt>;
  intervalMinutes?: Nullable<GraphQLInt>;
  overlapSeconds?: Nullable<GraphQLInt>;
  maxAttempts?: Nullable<GraphQLInt>;
  retentionDays?: Nullable<GraphQLInt>;
  isActive?: Nullable<GraphQLBoolean>;
  watermarkDate?: Nullable<GraphQLISODateTime>;
  watermarkTime?: Nullable<GraphQLString>;
  creationWatermarkDate?: Nullable<GraphQLISODateTime>;
  creationWatermarkTime?: Nullable<GraphQLString>;
}

export interface SapIntegrationCreateSapSyncErrorInput {
  id: string;
  source: SapIntegrationSapSyncErrorSourceEnum;
  entityType: GraphQLString;
  entityKey?: Nullable<GraphQLString>;
  stage: SapIntegrationSapSyncErrorStageEnum;
  errorMessage: GraphQLString;
  payload?: Nullable<JSON>;
  eventId?: Nullable<GraphQLString>;
  connectionId?: Nullable<GraphQLString>;
  occurredAt: GraphQLISODateTime;
}

export interface SapIntegrationUpdateSapSyncErrorByIdInput {
  id: string;
  source?: Nullable<SapIntegrationSapSyncErrorSourceEnum>;
  entityType?: Nullable<GraphQLString>;
  entityKey?: Nullable<GraphQLString>;
  stage?: Nullable<SapIntegrationSapSyncErrorStageEnum>;
  errorMessage?: Nullable<GraphQLString>;
  payload?: Nullable<JSON>;
  eventId?: Nullable<GraphQLString>;
  connectionId?: Nullable<GraphQLString>;
  occurredAt?: Nullable<GraphQLISODateTime>;
}

export interface SapIntegrationUpdateSapSyncErrorsInput {
  id?: Nullable<string>;
  source?: Nullable<SapIntegrationSapSyncErrorSourceEnum>;
  entityType?: Nullable<GraphQLString>;
  entityKey?: Nullable<GraphQLString>;
  stage?: Nullable<SapIntegrationSapSyncErrorStageEnum>;
  errorMessage?: Nullable<GraphQLString>;
  payload?: Nullable<JSON>;
  eventId?: Nullable<GraphQLString>;
  connectionId?: Nullable<GraphQLString>;
  occurredAt?: Nullable<GraphQLISODateTime>;
}

export interface SapIntegrationCreateSapSyncStateInput {
  id: string;
  connectionId?: Nullable<GraphQLString>;
  entityType: GraphQLString;
  lastSyncAt?: Nullable<GraphQLISODateTime>;
  processedCount: GraphQLInt;
  failedCount: GraphQLInt;
}

export interface SapIntegrationUpdateSapSyncStateByIdInput {
  id: string;
  connectionId?: Nullable<GraphQLString>;
  entityType?: Nullable<GraphQLString>;
  lastSyncAt?: Nullable<GraphQLISODateTime>;
  processedCount?: Nullable<GraphQLInt>;
  failedCount?: Nullable<GraphQLInt>;
}

export interface SapIntegrationUpdateSapSyncStatesInput {
  id?: Nullable<string>;
  connectionId?: Nullable<GraphQLString>;
  entityType?: Nullable<GraphQLString>;
  lastSyncAt?: Nullable<GraphQLISODateTime>;
  processedCount?: Nullable<GraphQLInt>;
  failedCount?: Nullable<GraphQLInt>;
}

export interface StorageAccountFileManagerFileInput {
  filename: GraphQLString;
  relativePathSegments: GraphQLString[];
  containerName?: Nullable<GraphQLString>;
}

export interface StorageAccountFileManagerFileUploadedInput {
  id: string;
  file: Upload;
  relativePathSegments: GraphQLString[];
  containerName?: Nullable<GraphQLString>;
}

export interface ToolsCreateAgentActivationInput {
  id: string;
  versionId: string;
  previousVersionId?: Nullable<string>;
  accountId?: Nullable<string>;
  accountUsername?: Nullable<GraphQLString>;
  batteryRunId?: Nullable<string>;
  reason?: Nullable<GraphQLString>;
}

export interface ToolsUpdateAgentActivationByIdInput {
  id: string;
  versionId?: Nullable<string>;
  previousVersionId?: Nullable<string>;
  accountId?: Nullable<string>;
  accountUsername?: Nullable<GraphQLString>;
  batteryRunId?: Nullable<string>;
  reason?: Nullable<GraphQLString>;
}

export interface ToolsUpdateAgentActivationsInput {
  id?: Nullable<string>;
  versionId?: Nullable<string>;
  previousVersionId?: Nullable<string>;
  accountId?: Nullable<string>;
  accountUsername?: Nullable<GraphQLString>;
  batteryRunId?: Nullable<string>;
  reason?: Nullable<GraphQLString>;
}

export interface ToolsCreateAgentBatteryResultInput {
  id: string;
  batteryRunId: string;
  agentCaseId: string;
  versionId: string;
  repetition: GraphQLInt;
  output?: Nullable<JSON>;
  hits?: Nullable<JSON>;
  inputTokens: GraphQLInt;
  outputTokens: GraphQLInt;
  durationMs?: Nullable<GraphQLInt>;
  error?: Nullable<GraphQLString>;
}

export interface ToolsUpdateAgentBatteryResultByIdInput {
  id: string;
  batteryRunId?: Nullable<string>;
  agentCaseId?: Nullable<string>;
  versionId?: Nullable<string>;
  repetition?: Nullable<GraphQLInt>;
  output?: Nullable<JSON>;
  hits?: Nullable<JSON>;
  inputTokens?: Nullable<GraphQLInt>;
  outputTokens?: Nullable<GraphQLInt>;
  durationMs?: Nullable<GraphQLInt>;
  error?: Nullable<GraphQLString>;
}

export interface ToolsUpdateAgentBatteryResultsInput {
  id?: Nullable<string>;
  batteryRunId?: Nullable<string>;
  agentCaseId?: Nullable<string>;
  versionId?: Nullable<string>;
  repetition?: Nullable<GraphQLInt>;
  output?: Nullable<JSON>;
  hits?: Nullable<JSON>;
  inputTokens?: Nullable<GraphQLInt>;
  outputTokens?: Nullable<GraphQLInt>;
  durationMs?: Nullable<GraphQLInt>;
  error?: Nullable<GraphQLString>;
}

export interface ToolsCreateAgentBatteryRunInput {
  id: string;
  majorId: string;
  candidateVersionId: string;
  activeVersionId?: Nullable<string>;
  repetitions: GraphQLInt;
  threshold: GraphQLInt;
  status: ToolsAgentBatteryRunStatusEnum;
  hasPassed?: Nullable<GraphQLBoolean>;
  accountId?: Nullable<string>;
  accountUsername?: Nullable<GraphQLString>;
  finishedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsUpdateAgentBatteryRunByIdInput {
  id: string;
  majorId?: Nullable<string>;
  candidateVersionId?: Nullable<string>;
  activeVersionId?: Nullable<string>;
  repetitions?: Nullable<GraphQLInt>;
  threshold?: Nullable<GraphQLInt>;
  status?: Nullable<ToolsAgentBatteryRunStatusEnum>;
  hasPassed?: Nullable<GraphQLBoolean>;
  accountId?: Nullable<string>;
  accountUsername?: Nullable<GraphQLString>;
  finishedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsUpdateAgentBatteryRunsInput {
  id?: Nullable<string>;
  majorId?: Nullable<string>;
  candidateVersionId?: Nullable<string>;
  activeVersionId?: Nullable<string>;
  repetitions?: Nullable<GraphQLInt>;
  threshold?: Nullable<GraphQLInt>;
  status?: Nullable<ToolsAgentBatteryRunStatusEnum>;
  hasPassed?: Nullable<GraphQLBoolean>;
  accountId?: Nullable<string>;
  accountUsername?: Nullable<GraphQLString>;
  finishedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsStartAgentBatteryRunInput {
  id: string;
  candidateVersionId: string;
  repetitions?: Nullable<GraphQLInt>;
}

export interface ToolsCreateAgentCaseInput {
  id: string;
  majorId: string;
  name: GraphQLString;
  input?: Nullable<JSON>;
  startingData?: Nullable<JSON>;
  expectedValues: JSON;
  runId?: Nullable<string>;
}

export interface ToolsUpdateAgentCaseByIdInput {
  id: string;
  majorId?: Nullable<string>;
  name?: Nullable<GraphQLString>;
  input?: Nullable<JSON>;
  startingData?: Nullable<JSON>;
  expectedValues?: Nullable<JSON>;
  runId?: Nullable<string>;
}

export interface ToolsUpdateAgentCasesInput {
  id?: Nullable<string>;
  majorId?: Nullable<string>;
  name?: Nullable<GraphQLString>;
  input?: Nullable<JSON>;
  startingData?: Nullable<JSON>;
  expectedValues?: Nullable<JSON>;
  runId?: Nullable<string>;
}

export interface ToolsLoadAgentCaseInput {
  content: GraphQLString;
}

export interface ToolsCreateAgentCorrectionInput {
  id: string;
  runId: string;
  fieldPath: GraphQLString;
  answeredValue?: Nullable<JSON>;
  finalValue?: Nullable<JSON>;
  status: ToolsAgentCorrectionStatusEnum;
}

export interface ToolsUpdateAgentCorrectionByIdInput {
  id: string;
  runId?: Nullable<string>;
  fieldPath?: Nullable<GraphQLString>;
  answeredValue?: Nullable<JSON>;
  finalValue?: Nullable<JSON>;
  status?: Nullable<ToolsAgentCorrectionStatusEnum>;
}

export interface ToolsUpdateAgentCorrectionsInput {
  id?: Nullable<string>;
  runId?: Nullable<string>;
  fieldPath?: Nullable<GraphQLString>;
  answeredValue?: Nullable<JSON>;
  finalValue?: Nullable<JSON>;
  status?: Nullable<ToolsAgentCorrectionStatusEnum>;
}

export interface ToolsReviewAgentCorrectionInput {
  id: string;
  status: ToolsAgentCorrectionStatusEnum;
}

export interface ToolsCreateAgentMajorInput {
  id: string;
  agentId: string;
  number: GraphQLInt;
  inputDefinition: JSON;
  outputSchema: GraphQLString;
  comparators: JSON;
  notStored: JSON;
  shapeHash: GraphQLString;
  state?: Nullable<ToolsAgentMajorStateEnum>;
  stateMessage?: Nullable<GraphQLString>;
  checkedAt?: Nullable<GraphQLISODateTime>;
  modelRetiresAt?: Nullable<GraphQLISODateTime>;
  modelWarning?: Nullable<GraphQLString>;
}

export interface ToolsUpdateAgentMajorByIdInput {
  id: string;
  agentId?: Nullable<string>;
  number?: Nullable<GraphQLInt>;
  inputDefinition?: Nullable<JSON>;
  outputSchema?: Nullable<GraphQLString>;
  comparators?: Nullable<JSON>;
  notStored?: Nullable<JSON>;
  shapeHash?: Nullable<GraphQLString>;
  state?: Nullable<ToolsAgentMajorStateEnum>;
  stateMessage?: Nullable<GraphQLString>;
  checkedAt?: Nullable<GraphQLISODateTime>;
  modelRetiresAt?: Nullable<GraphQLISODateTime>;
  modelWarning?: Nullable<GraphQLString>;
}

export interface ToolsUpdateAgentMajorsInput {
  id?: Nullable<string>;
  agentId?: Nullable<string>;
  number?: Nullable<GraphQLInt>;
  inputDefinition?: Nullable<JSON>;
  outputSchema?: Nullable<GraphQLString>;
  comparators?: Nullable<JSON>;
  notStored?: Nullable<JSON>;
  shapeHash?: Nullable<GraphQLString>;
  state?: Nullable<ToolsAgentMajorStateEnum>;
  stateMessage?: Nullable<GraphQLString>;
  checkedAt?: Nullable<GraphQLISODateTime>;
  modelRetiresAt?: Nullable<GraphQLISODateTime>;
  modelWarning?: Nullable<GraphQLString>;
}

export interface ToolsCreateAgentRunInput {
  id: string;
  versionId: string;
  model?: Nullable<GraphQLString>;
  status: ToolsAgentRunStatusEnum;
  isPinned: GraphQLBoolean;
  isDeferred: GraphQLBoolean;
  input?: Nullable<JSON>;
  output?: Nullable<JSON>;
  finalValues?: Nullable<JSON>;
  inputTokens: GraphQLInt;
  outputTokens: GraphQLInt;
  durationMs?: Nullable<GraphQLInt>;
  error?: Nullable<GraphQLString>;
  deferredReference?: Nullable<GraphQLString>;
  erasedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsUpdateAgentRunByIdInput {
  id: string;
  versionId?: Nullable<string>;
  model?: Nullable<GraphQLString>;
  status?: Nullable<ToolsAgentRunStatusEnum>;
  isPinned?: Nullable<GraphQLBoolean>;
  isDeferred?: Nullable<GraphQLBoolean>;
  input?: Nullable<JSON>;
  output?: Nullable<JSON>;
  finalValues?: Nullable<JSON>;
  inputTokens?: Nullable<GraphQLInt>;
  outputTokens?: Nullable<GraphQLInt>;
  durationMs?: Nullable<GraphQLInt>;
  error?: Nullable<GraphQLString>;
  deferredReference?: Nullable<GraphQLString>;
  erasedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsUpdateAgentRunsInput {
  id?: Nullable<string>;
  versionId?: Nullable<string>;
  model?: Nullable<GraphQLString>;
  status?: Nullable<ToolsAgentRunStatusEnum>;
  isPinned?: Nullable<GraphQLBoolean>;
  isDeferred?: Nullable<GraphQLBoolean>;
  input?: Nullable<JSON>;
  output?: Nullable<JSON>;
  finalValues?: Nullable<JSON>;
  inputTokens?: Nullable<GraphQLInt>;
  outputTokens?: Nullable<GraphQLInt>;
  durationMs?: Nullable<GraphQLInt>;
  error?: Nullable<GraphQLString>;
  deferredReference?: Nullable<GraphQLString>;
  erasedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsCreateAgentVersionInput {
  id: string;
  majorId: string;
  minor: GraphQLInt;
  status: ToolsAgentVersionStatusEnum;
  provider: GraphQLString;
  model: GraphQLString;
  effort: GraphQLString;
  maxTokens: GraphQLInt;
  systemPrompt: GraphQLString;
  messageTemplate: GraphQLString;
  descriptions: JSON;
}

export interface ToolsUpdateAgentVersionByIdInput {
  id: string;
  majorId?: Nullable<string>;
  minor?: Nullable<GraphQLInt>;
  status?: Nullable<ToolsAgentVersionStatusEnum>;
  provider?: Nullable<GraphQLString>;
  model?: Nullable<GraphQLString>;
  effort?: Nullable<GraphQLString>;
  maxTokens?: Nullable<GraphQLInt>;
  systemPrompt?: Nullable<GraphQLString>;
  messageTemplate?: Nullable<GraphQLString>;
  descriptions?: Nullable<JSON>;
}

export interface ToolsUpdateAgentVersionsInput {
  id?: Nullable<string>;
  majorId?: Nullable<string>;
  minor?: Nullable<GraphQLInt>;
  status?: Nullable<ToolsAgentVersionStatusEnum>;
  provider?: Nullable<GraphQLString>;
  model?: Nullable<GraphQLString>;
  effort?: Nullable<GraphQLString>;
  maxTokens?: Nullable<GraphQLInt>;
  systemPrompt?: Nullable<GraphQLString>;
  messageTemplate?: Nullable<GraphQLString>;
  descriptions?: Nullable<JSON>;
}

export interface ToolsCreateDraftAgentVersionInput {
  id: string;
  sourceVersionId: string;
}

export interface ToolsUpdateDraftAgentVersionInput {
  id: string;
  provider?: Nullable<GraphQLString>;
  model?: Nullable<GraphQLString>;
  effort?: Nullable<GraphQLString>;
  maxTokens?: Nullable<GraphQLInt>;
  systemPrompt?: Nullable<GraphQLString>;
  messageTemplate?: Nullable<GraphQLString>;
  descriptions?: Nullable<JSON>;
}

export interface ToolsActivateAgentVersionInput {
  id: string;
  reason?: Nullable<GraphQLString>;
}

export interface ToolsImportAgentVersionInput {
  id: string;
  content: GraphQLString;
}

export interface ToolsCreateAgentInput {
  id: string;
  threshold: GraphQLInt;
  monthlyTokenLimit?: Nullable<GraphQLInt>;
}

export interface ToolsUpdateAgentByIdInput {
  id: string;
  threshold?: Nullable<GraphQLInt>;
  monthlyTokenLimit?: Nullable<GraphQLInt>;
}

export interface ToolsUpdateAgentsInput {
  id?: Nullable<string>;
  threshold?: Nullable<GraphQLInt>;
  monthlyTokenLimit?: Nullable<GraphQLInt>;
}

export interface ToolsCreateAssistantConversationInput {
  id: string;
  accountId: string;
  accountUsername?: Nullable<GraphQLString>;
  conversationId: string;
  lang: GraphQLString;
  question: GraphQLString;
  answer: GraphQLString;
  coverage: ToolsAssistantConversationCoverageEnum;
  sentSectionIds: GraphQLString[];
  citedSectionIds: GraphQLString[];
  inputTokens: GraphQLInt;
  outputTokens: GraphQLInt;
  model?: Nullable<GraphQLString>;
  agentVersion?: Nullable<GraphQLString>;
  modelHosting?: Nullable<ToolsAssistantConversationModelHostingEnum>;
  estimatedCost?: Nullable<GraphQLFloat>;
  offeredActionIds: GraphQLString[];
  openedActionId?: Nullable<GraphQLString>;
  isTourCompleted: GraphQLBoolean;
  feedback?: Nullable<ToolsAssistantConversationFeedbackEnum>;
  feedbackReason?: Nullable<ToolsAssistantConversationFeedbackReasonEnum>;
}

export interface ToolsUpdateAssistantConversationByIdInput {
  id: string;
  accountId?: Nullable<string>;
  accountUsername?: Nullable<GraphQLString>;
  conversationId?: Nullable<string>;
  lang?: Nullable<GraphQLString>;
  question?: Nullable<GraphQLString>;
  answer?: Nullable<GraphQLString>;
  coverage?: Nullable<ToolsAssistantConversationCoverageEnum>;
  sentSectionIds?: Nullable<GraphQLString[]>;
  citedSectionIds?: Nullable<GraphQLString[]>;
  inputTokens?: Nullable<GraphQLInt>;
  outputTokens?: Nullable<GraphQLInt>;
  model?: Nullable<GraphQLString>;
  agentVersion?: Nullable<GraphQLString>;
  modelHosting?: Nullable<ToolsAssistantConversationModelHostingEnum>;
  estimatedCost?: Nullable<GraphQLFloat>;
  offeredActionIds?: Nullable<GraphQLString[]>;
  openedActionId?: Nullable<GraphQLString>;
  isTourCompleted?: Nullable<GraphQLBoolean>;
  feedback?: Nullable<ToolsAssistantConversationFeedbackEnum>;
  feedbackReason?: Nullable<ToolsAssistantConversationFeedbackReasonEnum>;
}

export interface ToolsRateAssistantAnswerInput {
  id: string;
  feedback: ToolsAssistantConversationFeedbackEnum;
  feedbackReason?: Nullable<ToolsAssistantConversationFeedbackReasonEnum>;
}

export interface ToolsReportAssistantActionInput {
  id: string;
  openedActionId: GraphQLString;
  isTourCompleted?: Nullable<boolean>;
}

export interface ToolsCreateAssistantCaseInput {
  turnId: string;
  name: GraphQLString;
  question?: Nullable<GraphQLString>;
  route: GraphQLString;
  coverage: ToolsAssistantConversationCoverageEnum;
  citedSectionIds: GraphQLString[];
}

export interface ToolsUpdateAssistantConversationsInput {
  id?: Nullable<string>;
  accountId?: Nullable<string>;
  accountUsername?: Nullable<GraphQLString>;
  conversationId?: Nullable<string>;
  lang?: Nullable<GraphQLString>;
  question?: Nullable<GraphQLString>;
  answer?: Nullable<GraphQLString>;
  coverage?: Nullable<ToolsAssistantConversationCoverageEnum>;
  sentSectionIds?: Nullable<GraphQLString[]>;
  citedSectionIds?: Nullable<GraphQLString[]>;
  inputTokens?: Nullable<GraphQLInt>;
  outputTokens?: Nullable<GraphQLInt>;
  model?: Nullable<GraphQLString>;
  agentVersion?: Nullable<GraphQLString>;
  modelHosting?: Nullable<ToolsAssistantConversationModelHostingEnum>;
  estimatedCost?: Nullable<GraphQLFloat>;
  offeredActionIds?: Nullable<GraphQLString[]>;
  openedActionId?: Nullable<GraphQLString>;
  isTourCompleted?: Nullable<GraphQLBoolean>;
  feedback?: Nullable<ToolsAssistantConversationFeedbackEnum>;
  feedbackReason?: Nullable<ToolsAssistantConversationFeedbackReasonEnum>;
}

export interface ToolsCreateAssistantUsagePolicyInput {
  id: string;
  roleId: string;
  monthlyTokenLimit: GraphQLInt;
}

export interface ToolsUpdateAssistantUsagePolicyByIdInput {
  id: string;
  roleId?: Nullable<string>;
  monthlyTokenLimit?: Nullable<GraphQLInt>;
}

export interface ToolsUpdateAssistantUsagePoliciesInput {
  id?: Nullable<string>;
  roleId?: Nullable<string>;
  monthlyTokenLimit?: Nullable<GraphQLInt>;
}

export interface ToolsCreateAssistantUsageInput {
  id: string;
  accountId: string;
  accountUsername?: Nullable<GraphQLString>;
  period: GraphQLString;
  inputTokens: GraphQLInt;
  outputTokens: GraphQLInt;
}

export interface ToolsUpdateAssistantUsageByIdInput {
  id: string;
  accountId?: Nullable<string>;
  accountUsername?: Nullable<GraphQLString>;
  period?: Nullable<GraphQLString>;
  inputTokens?: Nullable<GraphQLInt>;
  outputTokens?: Nullable<GraphQLInt>;
}

export interface ToolsUpdateAssistantUsagesInput {
  id?: Nullable<string>;
  accountId?: Nullable<string>;
  accountUsername?: Nullable<GraphQLString>;
  period?: Nullable<GraphQLString>;
  inputTokens?: Nullable<GraphQLInt>;
  outputTokens?: Nullable<GraphQLInt>;
}

export interface ToolsAssistantFormOptionInput {
  value: GraphQLString;
  label: GraphQLString;
}

export interface ToolsAssistantFormFieldInput {
  name: GraphQLString;
  label: GraphQLString;
  kind: GraphQLString;
  options: ToolsAssistantFormOptionInput[];
  value?: Nullable<JSON>;
  isMasked: boolean;
  isDisabled: boolean;
  isRequired: boolean;
  isEmpty: boolean;
  errors: GraphQLString[];
}

export interface ToolsAssistantFormSnapshotInput {
  formId: GraphQLString;
  mode: GraphQLString;
  fields: ToolsAssistantFormFieldInput[];
}

export interface ToolsAssistantScreenStatusInput {
  label: GraphQLString;
}

export interface ToolsAssistantScreenActionInput {
  label: GraphQLString;
  available: boolean;
  missingConditions: GraphQLString[];
}

export interface ToolsAssistantScreenFactInput {
  label: GraphQLString;
  value: GraphQLString;
}

export interface ToolsAssistantScreenRowInput {
  label: GraphQLString;
  warnings: GraphQLString[];
}

export interface ToolsAssistantScreenTableInput {
  label: GraphQLString;
  count: GraphQLInt;
  rows: ToolsAssistantScreenRowInput[];
}

export interface ToolsAssistantScreenInput {
  screenId: GraphQLString;
  status?: Nullable<ToolsAssistantScreenStatusInput>;
  issues?: Nullable<GraphQLString[]>;
  actions?: Nullable<ToolsAssistantScreenActionInput[]>;
  facts?: Nullable<ToolsAssistantScreenFactInput[]>;
  rows?: Nullable<ToolsAssistantScreenTableInput[]>;
}

export interface ToolsAskAssistantInput {
  lang: GraphQLString;
  conversationId: string;
  question: GraphQLString;
  sectionIds: GraphQLString[];
  form?: Nullable<ToolsAssistantFormSnapshotInput>;
  screen?: Nullable<ToolsAssistantScreenInput>;
  route?: Nullable<GraphQLString>;
}

export interface ToolsCreateCustomFieldDefinitionInput {
  id: string;
  key: GraphQLString;
  groupId: string;
  labelI18n?: Nullable<JSON>;
  type: ToolsCustomFieldDefinitionTypeEnum;
  scale?: Nullable<GraphQLInt>;
  required: GraphQLBoolean;
  searchable: GraphQLBoolean;
  filterable: GraphQLBoolean;
  sort?: Nullable<GraphQLInt>;
  classes?: Nullable<GraphQLString>;
}

export interface ToolsUpdateCustomFieldDefinitionByIdInput {
  id: string;
  key?: Nullable<GraphQLString>;
  groupId?: Nullable<string>;
  labelI18n?: Nullable<JSON>;
  scale?: Nullable<GraphQLInt>;
  required?: Nullable<GraphQLBoolean>;
  searchable?: Nullable<GraphQLBoolean>;
  filterable?: Nullable<GraphQLBoolean>;
  sort?: Nullable<GraphQLInt>;
  classes?: Nullable<GraphQLString>;
}

export interface ToolsUpdateCustomFieldDefinitionsInput {
  id?: Nullable<string>;
  key?: Nullable<GraphQLString>;
  groupId?: Nullable<string>;
  labelI18n?: Nullable<JSON>;
  scale?: Nullable<GraphQLInt>;
  required?: Nullable<GraphQLBoolean>;
  searchable?: Nullable<GraphQLBoolean>;
  filterable?: Nullable<GraphQLBoolean>;
  sort?: Nullable<GraphQLInt>;
  classes?: Nullable<GraphQLString>;
}

export interface ToolsCreateCustomFieldEntityInput {
  id: string;
  entityType: GraphQLString;
  label?: Nullable<GraphQLString>;
  isActive: GraphQLBoolean;
}

export interface ToolsUpdateCustomFieldEntityByIdInput {
  id: string;
  entityType?: Nullable<GraphQLString>;
  label?: Nullable<GraphQLString>;
  isActive?: Nullable<GraphQLBoolean>;
}

export interface ToolsUpdateCustomFieldEntitiesInput {
  id?: Nullable<string>;
  entityType?: Nullable<GraphQLString>;
  label?: Nullable<GraphQLString>;
  isActive?: Nullable<GraphQLBoolean>;
}

export interface ToolsCreateCustomFieldGroupInput {
  id: string;
  code: GraphQLString;
  labelI18n?: Nullable<JSON>;
  sort?: Nullable<GraphQLInt>;
  icon?: Nullable<GraphQLString>;
  isTab: GraphQLBoolean;
  headerClasses?: Nullable<GraphQLString>;
  entityTypes?: Nullable<GraphQLString[]>;
}

export interface ToolsUpdateCustomFieldGroupByIdInput {
  id: string;
  code?: Nullable<GraphQLString>;
  labelI18n?: Nullable<JSON>;
  sort?: Nullable<GraphQLInt>;
  icon?: Nullable<GraphQLString>;
  isTab?: Nullable<GraphQLBoolean>;
  headerClasses?: Nullable<GraphQLString>;
  entityTypes?: Nullable<GraphQLString[]>;
}

export interface ToolsUpdateCustomFieldGroupsInput {
  id?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  labelI18n?: Nullable<JSON>;
  sort?: Nullable<GraphQLInt>;
  icon?: Nullable<GraphQLString>;
  isTab?: Nullable<GraphQLBoolean>;
  headerClasses?: Nullable<GraphQLString>;
  entityTypes?: Nullable<GraphQLString[]>;
}

export interface ToolsCreateCustomFieldOptionInput {
  id: string;
  definitionId: string;
  code: GraphQLString;
  labelI18n?: Nullable<JSON>;
}

export interface ToolsUpdateCustomFieldOptionByIdInput {
  id: string;
  definitionId?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  labelI18n?: Nullable<JSON>;
}

export interface ToolsUpdateCustomFieldOptionsInput {
  id?: Nullable<string>;
  definitionId?: Nullable<string>;
  code?: Nullable<GraphQLString>;
  labelI18n?: Nullable<JSON>;
}

export interface ToolsTestConnectionFileStorageInput {
  id: string;
}

export interface ToolsTestUnsavedConnectionFileStorageInput {
  provider: ToolsFileStorageProviderEnum;
  secret: GraphQLString;
}

export interface ToolsCreateFileStorageInput {
  id: string;
  name: GraphQLString;
  provider: ToolsFileStorageProviderEnum;
  secret: GraphQLString;
}

export interface ToolsUpdateFileStorageByIdInput {
  id: string;
  name?: Nullable<GraphQLString>;
  provider?: Nullable<ToolsFileStorageProviderEnum>;
  secret?: Nullable<GraphQLString>;
}

export interface ToolsUpdateFileStoragesInput {
  id?: Nullable<string>;
  name?: Nullable<GraphQLString>;
  provider?: Nullable<ToolsFileStorageProviderEnum>;
  secret?: Nullable<GraphQLString>;
}

export interface ToolsCreateKeyValueInput {
  id: string;
  key: GraphQLString;
  type: ToolsKeyValueTypeEnum;
  value?: Nullable<GraphQLString>;
  isCached: GraphQLBoolean;
  isActive: GraphQLBoolean;
  description?: Nullable<GraphQLString>;
}

export interface ToolsUpdateKeyValueByIdInput {
  id: string;
  key?: Nullable<GraphQLString>;
  type?: Nullable<ToolsKeyValueTypeEnum>;
  value?: Nullable<GraphQLString>;
  isCached?: Nullable<GraphQLBoolean>;
  isActive?: Nullable<GraphQLBoolean>;
  description?: Nullable<GraphQLString>;
}

export interface ToolsUpdateKeyValuesInput {
  id?: Nullable<string>;
  key?: Nullable<GraphQLString>;
  type?: Nullable<ToolsKeyValueTypeEnum>;
  value?: Nullable<GraphQLString>;
  isCached?: Nullable<GraphQLBoolean>;
  isActive?: Nullable<GraphQLBoolean>;
  description?: Nullable<GraphQLString>;
}

export interface ToolsTestInboundConnectionMailboxInput {
  id: string;
}

export interface ToolsTestOutboundConnectionMailboxInput {
  id: string;
  recipient: GraphQLString;
}

export interface ToolsTestUnsavedInboundConnectionMailboxInput {
  provider: ToolsMailboxInboundProviderEnum;
  secret: GraphQLString;
  address: GraphQLString;
}

export interface ToolsTestUnsavedOutboundConnectionMailboxInput {
  provider: ToolsMailboxOutboundProviderEnum;
  secret: GraphQLString;
  address: GraphQLString;
  recipient: GraphQLString;
}

export interface ToolsCreateMailboxInput {
  id: string;
  name: GraphQLString;
  address: GraphQLString;
  senderName?: Nullable<GraphQLString>;
  inboundProvider?: Nullable<ToolsMailboxInboundProviderEnum>;
  inboundSecret?: Nullable<GraphQLString>;
  outboundProvider?: Nullable<ToolsMailboxOutboundProviderEnum>;
  outboundSecret?: Nullable<GraphQLString>;
}

export interface ToolsUpdateMailboxByIdInput {
  id: string;
  name?: Nullable<GraphQLString>;
  address?: Nullable<GraphQLString>;
  senderName?: Nullable<GraphQLString>;
  inboundProvider?: Nullable<ToolsMailboxInboundProviderEnum>;
  inboundSecret?: Nullable<GraphQLString>;
  outboundProvider?: Nullable<ToolsMailboxOutboundProviderEnum>;
  outboundSecret?: Nullable<GraphQLString>;
}

export interface ToolsUpdateMailboxesInput {
  id?: Nullable<string>;
  name?: Nullable<GraphQLString>;
  address?: Nullable<GraphQLString>;
  senderName?: Nullable<GraphQLString>;
  inboundProvider?: Nullable<ToolsMailboxInboundProviderEnum>;
  inboundSecret?: Nullable<GraphQLString>;
  outboundProvider?: Nullable<ToolsMailboxOutboundProviderEnum>;
  outboundSecret?: Nullable<GraphQLString>;
}

export interface ToolsCreateMigrationInput {
  id: string;
  name: GraphQLString;
  isActive: GraphQLBoolean;
  isExecuted: GraphQLBoolean;
  executionOrder?: Nullable<GraphQLInt>;
  executedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsUpdateMigrationByIdInput {
  id: string;
  name?: Nullable<GraphQLString>;
  isActive?: Nullable<GraphQLBoolean>;
  isExecuted?: Nullable<GraphQLBoolean>;
  executionOrder?: Nullable<GraphQLInt>;
  executedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsUpdateMigrationsInput {
  id?: Nullable<string>;
  name?: Nullable<GraphQLString>;
  isActive?: Nullable<GraphQLBoolean>;
  isExecuted?: Nullable<GraphQLBoolean>;
  executionOrder?: Nullable<GraphQLInt>;
  executedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsCreateProcedureInput {
  id: string;
  name: GraphQLString;
  type: ToolsProcedureTypeEnum;
  version: GraphQLInt;
  isActive: GraphQLBoolean;
  isExecuted: GraphQLBoolean;
  isUpdated: GraphQLBoolean;
  sort?: Nullable<GraphQLInt>;
  hash?: Nullable<GraphQLString>;
  executedAt?: Nullable<GraphQLISODateTime>;
  checkedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsUpdateProcedureByIdInput {
  id: string;
  name?: Nullable<GraphQLString>;
  type?: Nullable<ToolsProcedureTypeEnum>;
  version?: Nullable<GraphQLInt>;
  isActive?: Nullable<GraphQLBoolean>;
  isExecuted?: Nullable<GraphQLBoolean>;
  isUpdated?: Nullable<GraphQLBoolean>;
  sort?: Nullable<GraphQLInt>;
  hash?: Nullable<GraphQLString>;
  executedAt?: Nullable<GraphQLISODateTime>;
  checkedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsUpdateProceduresInput {
  id?: Nullable<string>;
  name?: Nullable<GraphQLString>;
  type?: Nullable<ToolsProcedureTypeEnum>;
  version?: Nullable<GraphQLInt>;
  isActive?: Nullable<GraphQLBoolean>;
  isExecuted?: Nullable<GraphQLBoolean>;
  isUpdated?: Nullable<GraphQLBoolean>;
  sort?: Nullable<GraphQLInt>;
  hash?: Nullable<GraphQLString>;
  executedAt?: Nullable<GraphQLISODateTime>;
  checkedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsCreateTableViewInput {
  id: string;
  tableId: GraphQLString;
  name: GraphQLString;
  ownerAccountId?: Nullable<string>;
  isShared: GraphQLBoolean;
  tenantId?: Nullable<string>;
  isDefault: GraphQLBoolean;
  state: JSON;
  activeViewId?: Nullable<string>;
}

export interface ToolsUpdateTableViewByIdInput {
  id: string;
  tableId?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  ownerAccountId?: Nullable<string>;
  isShared?: Nullable<GraphQLBoolean>;
  tenantId?: Nullable<string>;
  isDefault?: Nullable<GraphQLBoolean>;
  state?: Nullable<JSON>;
  activeViewId?: Nullable<string>;
}

export interface ToolsCreateOwnTableViewInput {
  tableId: GraphQLString;
  name: GraphQLString;
  isShared?: Nullable<GraphQLBoolean>;
  tenantId?: Nullable<string>;
  state: JSON;
}

export interface ToolsUpdateOwnTableViewInput {
  id: string;
  name?: Nullable<GraphQLString>;
  isShared?: Nullable<GraphQLBoolean>;
  tenantId?: Nullable<string>;
  state?: Nullable<JSON>;
}

export interface ToolsSetActiveTableViewInput {
  tableId: GraphQLString;
  viewId?: Nullable<string>;
}

export interface ToolsUpdateTableViewsInput {
  id?: Nullable<string>;
  tableId?: Nullable<GraphQLString>;
  name?: Nullable<GraphQLString>;
  ownerAccountId?: Nullable<string>;
  isShared?: Nullable<GraphQLBoolean>;
  tenantId?: Nullable<string>;
  isDefault?: Nullable<GraphQLBoolean>;
  state?: Nullable<JSON>;
  activeViewId?: Nullable<string>;
}

export interface QueryStatementInput {
  where?: Nullable<JSON>;
  relations?: Nullable<JSON>;
  order?: Nullable<JSON>;
  aggregation?: Nullable<JSON>;
  limit?: Nullable<GraphQLInt>;
  offset?: Nullable<GraphQLInt>;
}

export interface AuditingDataChange {
  id: string;
  rowId: GraphQLInt;
  event: AuditingDataChangeEventEnum;
  modelPath: GraphQLString;
  modelName: GraphQLString;
  auditableId?: Nullable<string>;
  oldValue?: Nullable<JSON>;
  newValue?: Nullable<JSON>;
  actorKind?: Nullable<AuditingDataChangeActorKindEnum>;
  actorId?: Nullable<GraphQLString>;
  impersonatedBy?: Nullable<string>;
  tenantIds: string[];
  correlationId: GraphQLString;
  createdAt: GraphQLISODateTime;
}

export interface IQuery {
  auditingFindDataChange(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AuditingDataChange> | Promise<Nullable<AuditingDataChange>>;
  auditingFindDataChangeById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AuditingDataChange> | Promise<Nullable<AuditingDataChange>>;
  auditingGetDataChanges(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AuditingDataChange>[] | Promise<Nullable<AuditingDataChange>[]>;
  auditingPaginateDataChanges(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  auditingCountDataChange(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  auditingFindHttpCommunication(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AuditingHttpCommunication> | Promise<Nullable<AuditingHttpCommunication>>;
  auditingFindHttpCommunicationById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AuditingHttpCommunication> | Promise<Nullable<AuditingHttpCommunication>>;
  auditingGetHttpCommunications(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AuditingHttpCommunication>[] | Promise<Nullable<AuditingHttpCommunication>[]>;
  auditingPaginateHttpCommunications(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  auditingCountHttpCommunication(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  automationFindRulesEngineActionType(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineActionType> | Promise<Nullable<AutomationRulesEngineActionType>>;
  automationFindRulesEngineActionTypeById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineActionType> | Promise<Nullable<AutomationRulesEngineActionType>>;
  automationGetRulesEngineActionTypes(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationRulesEngineActionType>[]
    | Promise<Nullable<AutomationRulesEngineActionType>[]>;
  automationPaginateRulesEngineActionTypes(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  automationFindRulesEngineAction(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineAction> | Promise<Nullable<AutomationRulesEngineAction>>;
  automationFindRulesEngineActionById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineAction> | Promise<Nullable<AutomationRulesEngineAction>>;
  automationGetRulesEngineActions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineAction>[] | Promise<Nullable<AutomationRulesEngineAction>[]>;
  automationPaginateRulesEngineActions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  automationFindRulesEngineCondition(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineCondition> | Promise<Nullable<AutomationRulesEngineCondition>>;
  automationFindRulesEngineConditionById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineCondition> | Promise<Nullable<AutomationRulesEngineCondition>>;
  automationGetRulesEngineConditions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationRulesEngineCondition>[]
    | Promise<Nullable<AutomationRulesEngineCondition>[]>;
  automationPaginateRulesEngineConditions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  automationFindRulesEngineDecision(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineDecision> | Promise<Nullable<AutomationRulesEngineDecision>>;
  automationFindRulesEngineDecisionById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineDecision> | Promise<Nullable<AutomationRulesEngineDecision>>;
  automationGetRulesEngineDecisions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineDecision>[] | Promise<Nullable<AutomationRulesEngineDecision>[]>;
  automationPaginateRulesEngineDecisions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  automationFindRulesEngineDefinitionCell(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationRulesEngineDefinitionCell>
    | Promise<Nullable<AutomationRulesEngineDefinitionCell>>;
  automationFindRulesEngineDefinitionCellById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationRulesEngineDefinitionCell>
    | Promise<Nullable<AutomationRulesEngineDefinitionCell>>;
  automationGetRulesEngineDefinitionCells(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationRulesEngineDefinitionCell>[]
    | Promise<Nullable<AutomationRulesEngineDefinitionCell>[]>;
  automationPaginateRulesEngineDefinitionCells(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  automationFindRulesEngineDefinitionColumn(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationRulesEngineDefinitionColumn>
    | Promise<Nullable<AutomationRulesEngineDefinitionColumn>>;
  automationFindRulesEngineDefinitionColumnById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationRulesEngineDefinitionColumn>
    | Promise<Nullable<AutomationRulesEngineDefinitionColumn>>;
  automationGetRulesEngineDefinitionColumns(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationRulesEngineDefinitionColumn>[]
    | Promise<Nullable<AutomationRulesEngineDefinitionColumn>[]>;
  automationPaginateRulesEngineDefinitionColumns(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  automationFindRulesEngineDefinitionRow(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationRulesEngineDefinitionRow>
    | Promise<Nullable<AutomationRulesEngineDefinitionRow>>;
  automationFindRulesEngineDefinitionRowById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationRulesEngineDefinitionRow>
    | Promise<Nullable<AutomationRulesEngineDefinitionRow>>;
  automationGetRulesEngineDefinitionRows(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationRulesEngineDefinitionRow>[]
    | Promise<Nullable<AutomationRulesEngineDefinitionRow>[]>;
  automationPaginateRulesEngineDefinitionRows(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  automationFindRulesEngineDefinition(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineDefinition> | Promise<Nullable<AutomationRulesEngineDefinition>>;
  automationFindRulesEngineDefinitionById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineDefinition> | Promise<Nullable<AutomationRulesEngineDefinition>>;
  automationGetRulesEngineDefinitions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationRulesEngineDefinition>[]
    | Promise<Nullable<AutomationRulesEngineDefinition>[]>;
  automationPaginateRulesEngineDefinitions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  automationFindRulesEngineEntity(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineEntity> | Promise<Nullable<AutomationRulesEngineEntity>>;
  automationFindRulesEngineEntityById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineEntity> | Promise<Nullable<AutomationRulesEngineEntity>>;
  automationGetRulesEngineEntities(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineEntity>[] | Promise<Nullable<AutomationRulesEngineEntity>[]>;
  automationPaginateRulesEngineEntities(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  automationGetOptionsRulesEngineEntity(
    payload: AutomationGetOptionsRulesEngineEntityInput,
  ): AutomationRulesEngineOption[] | Promise<AutomationRulesEngineOption[]>;
  automationFindRulesEngineField(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineField> | Promise<Nullable<AutomationRulesEngineField>>;
  automationFindRulesEngineFieldById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineField> | Promise<Nullable<AutomationRulesEngineField>>;
  automationGetRulesEngineFields(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineField>[] | Promise<Nullable<AutomationRulesEngineField>[]>;
  automationPaginateRulesEngineFields(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  automationFindRulesEngineOperator(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineOperator> | Promise<Nullable<AutomationRulesEngineOperator>>;
  automationFindRulesEngineOperatorById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineOperator> | Promise<Nullable<AutomationRulesEngineOperator>>;
  automationGetRulesEngineOperators(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineOperator>[] | Promise<Nullable<AutomationRulesEngineOperator>[]>;
  automationPaginateRulesEngineOperators(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  automationFindRulesEngineRule(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineRule> | Promise<Nullable<AutomationRulesEngineRule>>;
  automationFindRulesEngineRuleById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineRule> | Promise<Nullable<AutomationRulesEngineRule>>;
  automationGetRulesEngineRules(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineRule>[] | Promise<Nullable<AutomationRulesEngineRule>[]>;
  automationPaginateRulesEngineRules(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  automationFindStateMachineCategory(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationStateMachineCategory> | Promise<Nullable<AutomationStateMachineCategory>>;
  automationFindStateMachineCategoryById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationStateMachineCategory> | Promise<Nullable<AutomationStateMachineCategory>>;
  automationGetStateMachineCategories(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationStateMachineCategory>[]
    | Promise<Nullable<AutomationStateMachineCategory>[]>;
  automationPaginateStateMachineCategories(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  automationFindStateMachineHistory(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationStateMachineHistory> | Promise<Nullable<AutomationStateMachineHistory>>;
  automationFindStateMachineHistoryById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationStateMachineHistory> | Promise<Nullable<AutomationStateMachineHistory>>;
  automationGetStateMachineHistories(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationStateMachineHistory>[] | Promise<Nullable<AutomationStateMachineHistory>[]>;
  automationPaginateStateMachineHistories(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  automationFindStateMachineMachine(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationStateMachineMachine> | Promise<Nullable<AutomationStateMachineMachine>>;
  automationFindStateMachineMachineById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationStateMachineMachine> | Promise<Nullable<AutomationStateMachineMachine>>;
  automationGetStateMachineMachines(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationStateMachineMachine>[] | Promise<Nullable<AutomationStateMachineMachine>[]>;
  automationPaginateStateMachineMachines(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  automationFindStateMachineState(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationStateMachineState> | Promise<Nullable<AutomationStateMachineState>>;
  automationFindStateMachineStateById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationStateMachineState> | Promise<Nullable<AutomationStateMachineState>>;
  automationGetStateMachineStates(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationStateMachineState>[] | Promise<Nullable<AutomationStateMachineState>[]>;
  automationPaginateStateMachineStates(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  automationFindStateMachineTransitionRole(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationStateMachineTransitionRole>
    | Promise<Nullable<AutomationStateMachineTransitionRole>>;
  automationFindStateMachineTransitionRoleById(
    stateMachineTransitionId?: Nullable<string>,
    roleId?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationStateMachineTransitionRole>
    | Promise<Nullable<AutomationStateMachineTransitionRole>>;
  automationGetStateMachineTransitionRoles(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationStateMachineTransitionRole>[]
    | Promise<Nullable<AutomationStateMachineTransitionRole>[]>;
  automationPaginateStateMachineTransitionRoles(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  automationFindStateMachineTransition(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationStateMachineTransition>
    | Promise<Nullable<AutomationStateMachineTransition>>;
  automationFindStateMachineTransitionById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationStateMachineTransition>
    | Promise<Nullable<AutomationStateMachineTransition>>;
  automationGetStateMachineTransitions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationStateMachineTransition>[]
    | Promise<Nullable<AutomationStateMachineTransition>[]>;
  automationPaginateStateMachineTransitions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  businessPartnerPortalFindBusinessPartnerLegalEntity(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalBusinessPartnerLegalEntity>
    | Promise<Nullable<BusinessPartnerPortalBusinessPartnerLegalEntity>>;
  businessPartnerPortalFindBusinessPartnerLegalEntityById(
    businessPartnerId?: Nullable<string>,
    legalEntityId?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalBusinessPartnerLegalEntity>
    | Promise<Nullable<BusinessPartnerPortalBusinessPartnerLegalEntity>>;
  businessPartnerPortalGetBusinessPartnersLegalEntities(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalBusinessPartnerLegalEntity>[]
    | Promise<Nullable<BusinessPartnerPortalBusinessPartnerLegalEntity>[]>;
  businessPartnerPortalPaginateBusinessPartnersLegalEntities(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  businessPartnerPortalFindBusinessPartner(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalBusinessPartner>
    | Promise<Nullable<BusinessPartnerPortalBusinessPartner>>;
  businessPartnerPortalFindBusinessPartnerById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalBusinessPartner>
    | Promise<Nullable<BusinessPartnerPortalBusinessPartner>>;
  businessPartnerPortalGetBusinessPartners(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalBusinessPartner>[]
    | Promise<Nullable<BusinessPartnerPortalBusinessPartner>[]>;
  businessPartnerPortalPaginateBusinessPartners(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  businessPartnerPortalFindExtractionField(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalExtractionField>
    | Promise<Nullable<BusinessPartnerPortalExtractionField>>;
  businessPartnerPortalFindExtractionFieldById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalExtractionField>
    | Promise<Nullable<BusinessPartnerPortalExtractionField>>;
  businessPartnerPortalGetExtractionFields(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalExtractionField>[]
    | Promise<Nullable<BusinessPartnerPortalExtractionField>[]>;
  businessPartnerPortalPaginateExtractionFields(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  businessPartnerPortalFindExtractionTemplateField(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalExtractionTemplateField>
    | Promise<Nullable<BusinessPartnerPortalExtractionTemplateField>>;
  businessPartnerPortalFindExtractionTemplateFieldById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalExtractionTemplateField>
    | Promise<Nullable<BusinessPartnerPortalExtractionTemplateField>>;
  businessPartnerPortalGetExtractionTemplateFields(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalExtractionTemplateField>[]
    | Promise<Nullable<BusinessPartnerPortalExtractionTemplateField>[]>;
  businessPartnerPortalPaginateExtractionTemplateFields(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  businessPartnerPortalFindLegalEntityContact(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalLegalEntityContact>
    | Promise<Nullable<BusinessPartnerPortalLegalEntityContact>>;
  businessPartnerPortalFindLegalEntityContactById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalLegalEntityContact>
    | Promise<Nullable<BusinessPartnerPortalLegalEntityContact>>;
  businessPartnerPortalGetLegalEntityContacts(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalLegalEntityContact>[]
    | Promise<Nullable<BusinessPartnerPortalLegalEntityContact>[]>;
  businessPartnerPortalPaginateLegalEntityContacts(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  businessPartnerPortalFindLegalEntityExtractionField(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalLegalEntityExtractionField>
    | Promise<Nullable<BusinessPartnerPortalLegalEntityExtractionField>>;
  businessPartnerPortalFindLegalEntityExtractionFieldById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalLegalEntityExtractionField>
    | Promise<Nullable<BusinessPartnerPortalLegalEntityExtractionField>>;
  businessPartnerPortalGetLegalEntityExtractionFields(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalLegalEntityExtractionField>[]
    | Promise<Nullable<BusinessPartnerPortalLegalEntityExtractionField>[]>;
  businessPartnerPortalPaginateLegalEntityExtractionFields(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  businessPartnerPortalFindLegalEntity(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalLegalEntity>
    | Promise<Nullable<BusinessPartnerPortalLegalEntity>>;
  businessPartnerPortalFindLegalEntityById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalLegalEntity>
    | Promise<Nullable<BusinessPartnerPortalLegalEntity>>;
  businessPartnerPortalGetLegalEntities(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalLegalEntity>[]
    | Promise<Nullable<BusinessPartnerPortalLegalEntity>[]>;
  businessPartnerPortalPaginateLegalEntities(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  businessPartnerPortalGetArchivingStatusLegalEntity():
    BusinessPartnerPortalArchivingStatus | Promise<BusinessPartnerPortalArchivingStatus>;
  businessPartnerPortalFindPartnerAddress(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerAddress>
    | Promise<Nullable<BusinessPartnerPortalPartnerAddress>>;
  businessPartnerPortalFindPartnerAddressById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerAddress>
    | Promise<Nullable<BusinessPartnerPortalPartnerAddress>>;
  businessPartnerPortalGetPartnerAddresses(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerAddress>[]
    | Promise<Nullable<BusinessPartnerPortalPartnerAddress>[]>;
  businessPartnerPortalPaginatePartnerAddresses(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  businessPartnerPortalPaginatePartnerAddressTenant(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerAddress>[]
    | Promise<Nullable<BusinessPartnerPortalPartnerAddress>[]>;
  businessPartnerPortalFindByIdPartnerAddressTenant(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerAddress>[]
    | Promise<Nullable<BusinessPartnerPortalPartnerAddress>[]>;
  businessPartnerPortalFindPartnerContact(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerContact>
    | Promise<Nullable<BusinessPartnerPortalPartnerContact>>;
  businessPartnerPortalFindPartnerContactById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerContact>
    | Promise<Nullable<BusinessPartnerPortalPartnerContact>>;
  businessPartnerPortalGetPartnerContacts(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerContact>[]
    | Promise<Nullable<BusinessPartnerPortalPartnerContact>[]>;
  businessPartnerPortalPaginatePartnerContacts(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  businessPartnerPortalFindPartnerExtractionField(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerExtractionField>
    | Promise<Nullable<BusinessPartnerPortalPartnerExtractionField>>;
  businessPartnerPortalFindPartnerExtractionFieldById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerExtractionField>
    | Promise<Nullable<BusinessPartnerPortalPartnerExtractionField>>;
  businessPartnerPortalGetPartnerExtractionFields(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerExtractionField>[]
    | Promise<Nullable<BusinessPartnerPortalPartnerExtractionField>[]>;
  businessPartnerPortalPaginatePartnerExtractionFields(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  businessPartnerPortalFindPartnerPaymentMethod(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerPaymentMethod>
    | Promise<Nullable<BusinessPartnerPortalPartnerPaymentMethod>>;
  businessPartnerPortalFindPartnerPaymentMethodById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerPaymentMethod>
    | Promise<Nullable<BusinessPartnerPortalPartnerPaymentMethod>>;
  businessPartnerPortalGetPartnerPaymentMethods(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerPaymentMethod>[]
    | Promise<Nullable<BusinessPartnerPortalPartnerPaymentMethod>[]>;
  businessPartnerPortalPaginatePartnerPaymentMethods(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  businessPartnerPortalFindPaymentMethod(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPaymentMethod>
    | Promise<Nullable<BusinessPartnerPortalPaymentMethod>>;
  businessPartnerPortalFindPaymentMethodById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPaymentMethod>
    | Promise<Nullable<BusinessPartnerPortalPaymentMethod>>;
  businessPartnerPortalGetPaymentMethods(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPaymentMethod>[]
    | Promise<Nullable<BusinessPartnerPortalPaymentMethod>[]>;
  businessPartnerPortalPaginatePaymentMethods(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  businessPartnerPortalFindPurchaseInvoiceHeader(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>>;
  businessPartnerPortalFindPurchaseInvoiceHeaderById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>>;
  businessPartnerPortalGetPurchaseInvoiceHeaders(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>[]
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>[]>;
  businessPartnerPortalPaginatePurchaseInvoiceHeaders(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  businessPartnerPortalPreviewPurchaseInvoiceHeader(
    payload: BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput,
  ):
    | BusinessPartnerPortalPurchaseInvoiceHeaderPreview
    | Promise<BusinessPartnerPortalPurchaseInvoiceHeaderPreview>;
  businessPartnerPortalFindPurchaseInvoicePositionTax(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoicePositionTax>
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoicePositionTax>>;
  businessPartnerPortalFindPurchaseInvoicePositionTaxById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoicePositionTax>
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoicePositionTax>>;
  businessPartnerPortalGetPurchaseInvoicePositionTaxes(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoicePositionTax>[]
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoicePositionTax>[]>;
  businessPartnerPortalPaginatePurchaseInvoicePositionTaxes(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  businessPartnerPortalFindPurchaseInvoicePosition(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoicePosition>
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoicePosition>>;
  businessPartnerPortalFindPurchaseInvoicePositionById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoicePosition>
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoicePosition>>;
  businessPartnerPortalGetPurchaseInvoicePositions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoicePosition>[]
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoicePosition>[]>;
  businessPartnerPortalPaginatePurchaseInvoicePositions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  businessPartnerPortalFindPurchaseInvoiceTaxBreakdown(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown>
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown>>;
  businessPartnerPortalFindPurchaseInvoiceTaxBreakdownById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown>
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown>>;
  businessPartnerPortalGetPurchaseInvoiceTaxBreakdowns(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown>[]
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown>[]>;
  businessPartnerPortalPaginatePurchaseInvoiceTaxBreakdowns(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  businessPartnerPortalFindPurchaseInvoiceTrace(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoiceTrace>
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceTrace>>;
  businessPartnerPortalFindPurchaseInvoiceTraceById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoiceTrace>
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceTrace>>;
  businessPartnerPortalGetPurchaseInvoiceTraces(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoiceTrace>[]
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceTrace>[]>;
  businessPartnerPortalPaginatePurchaseInvoiceTraces(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  businessPartnerPortalFindSupplierDocument(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalSupplierDocument>
    | Promise<Nullable<BusinessPartnerPortalSupplierDocument>>;
  businessPartnerPortalFindSupplierDocumentById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalSupplierDocument>
    | Promise<Nullable<BusinessPartnerPortalSupplierDocument>>;
  businessPartnerPortalGetSupplierDocuments(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalSupplierDocument>[]
    | Promise<Nullable<BusinessPartnerPortalSupplierDocument>[]>;
  businessPartnerPortalPaginateSupplierDocuments(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  businessPartnerPortalPaginateSupplierDocumentTenant(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  businessPartnerPortalFindByIdSupplierDocumentTenant(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalSupplierDocument>
    | Promise<Nullable<BusinessPartnerPortalSupplierDocument>>;
  commonFindAdministrativeAreaLevel1(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonAdministrativeAreaLevel1> | Promise<Nullable<CommonAdministrativeAreaLevel1>>;
  commonFindAdministrativeAreaLevel1ById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonAdministrativeAreaLevel1> | Promise<Nullable<CommonAdministrativeAreaLevel1>>;
  commonGetAdministrativeAreasLevel1(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<CommonAdministrativeAreaLevel1>[]
    | Promise<Nullable<CommonAdministrativeAreaLevel1>[]>;
  commonPaginateAdministrativeAreasLevel1(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  commonFindAdministrativeAreaLevel2(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonAdministrativeAreaLevel2> | Promise<Nullable<CommonAdministrativeAreaLevel2>>;
  commonFindAdministrativeAreaLevel2ById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonAdministrativeAreaLevel2> | Promise<Nullable<CommonAdministrativeAreaLevel2>>;
  commonGetAdministrativeAreasLevel2(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<CommonAdministrativeAreaLevel2>[]
    | Promise<Nullable<CommonAdministrativeAreaLevel2>[]>;
  commonPaginateAdministrativeAreasLevel2(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  commonFindAdministrativeAreaLevel3(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonAdministrativeAreaLevel3> | Promise<Nullable<CommonAdministrativeAreaLevel3>>;
  commonFindAdministrativeAreaLevel3ById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonAdministrativeAreaLevel3> | Promise<Nullable<CommonAdministrativeAreaLevel3>>;
  commonGetAdministrativeAreasLevel3(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<CommonAdministrativeAreaLevel3>[]
    | Promise<Nullable<CommonAdministrativeAreaLevel3>[]>;
  commonPaginateAdministrativeAreasLevel3(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  commonFindCountry(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonCountry> | Promise<Nullable<CommonCountry>>;
  commonFindCountryById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonCountry> | Promise<Nullable<CommonCountry>>;
  commonGetCountries(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonCountry>[] | Promise<Nullable<CommonCountry>[]>;
  commonPaginateCountries(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  commonFindLang(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonLang> | Promise<Nullable<CommonLang>>;
  commonFindLangById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonLang> | Promise<Nullable<CommonLang>>;
  commonGetLangs(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonLang>[] | Promise<Nullable<CommonLang>[]>;
  commonPaginateLangs(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  dashboardMyLayoutLayout(): Nullable<DashboardLayout> | Promise<Nullable<DashboardLayout>>;
  fiscalFindPosition(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalPosition> | Promise<Nullable<FiscalPosition>>;
  fiscalFindPositionById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalPosition> | Promise<Nullable<FiscalPosition>>;
  fiscalGetPositions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalPosition>[] | Promise<Nullable<FiscalPosition>[]>;
  fiscalPaginatePositions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  fiscalFindTaxGroup(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalTaxGroup> | Promise<Nullable<FiscalTaxGroup>>;
  fiscalFindTaxGroupById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalTaxGroup> | Promise<Nullable<FiscalTaxGroup>>;
  fiscalGetTaxGroups(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalTaxGroup>[] | Promise<Nullable<FiscalTaxGroup>[]>;
  fiscalPaginateTaxGroups(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  fiscalFindTaxPosition(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalTaxPosition> | Promise<Nullable<FiscalTaxPosition>>;
  fiscalFindTaxPositionById(
    taxId?: Nullable<string>,
    positionId?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalTaxPosition> | Promise<Nullable<FiscalTaxPosition>>;
  fiscalGetTaxesPositions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalTaxPosition>[] | Promise<Nullable<FiscalTaxPosition>[]>;
  fiscalPaginateTaxesPositions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  fiscalFindTax(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalTax> | Promise<Nullable<FiscalTax>>;
  fiscalFindTaxById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalTax> | Promise<Nullable<FiscalTax>>;
  fiscalGetTaxes(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalTax>[] | Promise<Nullable<FiscalTax>[]>;
  fiscalPaginateTaxes(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  fixtureFindCustomFieldChild(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureCustomFieldChild> | Promise<Nullable<FixtureCustomFieldChild>>;
  fixtureFindCustomFieldChildById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureCustomFieldChild> | Promise<Nullable<FixtureCustomFieldChild>>;
  fixtureGetCustomFieldChildren(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureCustomFieldChild>[] | Promise<Nullable<FixtureCustomFieldChild>[]>;
  fixturePaginateCustomFieldChildren(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  fixtureCountCustomFieldChild(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureSumCustomFieldChild(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureMaxCustomFieldChild(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureMinCustomFieldChild(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureFindCustomFieldParent(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureCustomFieldParent> | Promise<Nullable<FixtureCustomFieldParent>>;
  fixtureFindCustomFieldParentById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureCustomFieldParent> | Promise<Nullable<FixtureCustomFieldParent>>;
  fixtureGetCustomFieldParents(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureCustomFieldParent>[] | Promise<Nullable<FixtureCustomFieldParent>[]>;
  fixturePaginateCustomFieldParents(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  fixtureCountCustomFieldParent(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureSumCustomFieldParent(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureMaxCustomFieldParent(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureMinCustomFieldParent(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureFindLargeCatalogItem(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureLargeCatalogItem> | Promise<Nullable<FixtureLargeCatalogItem>>;
  fixtureFindLargeCatalogItemById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureLargeCatalogItem> | Promise<Nullable<FixtureLargeCatalogItem>>;
  fixtureGetLargeCatalogItems(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureLargeCatalogItem>[] | Promise<Nullable<FixtureLargeCatalogItem>[]>;
  fixturePaginateLargeCatalogItems(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  fixtureCountLargeCatalogItem(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureSumLargeCatalogItem(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureMaxLargeCatalogItem(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureMinLargeCatalogItem(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureFindRelationHostDialog(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureRelationHostDialog> | Promise<Nullable<FixtureRelationHostDialog>>;
  fixtureFindRelationHostDialogById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureRelationHostDialog> | Promise<Nullable<FixtureRelationHostDialog>>;
  fixtureGetRelationHostDialogs(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureRelationHostDialog>[] | Promise<Nullable<FixtureRelationHostDialog>[]>;
  fixturePaginateRelationHostDialogs(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  fixtureCountRelationHostDialog(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureSumRelationHostDialog(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureMaxRelationHostDialog(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureMinRelationHostDialog(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureGetRelationHostViewGridMultipleItems(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<FixtureRelationHostViewGridMultipleItem>[]
    | Promise<Nullable<FixtureRelationHostViewGridMultipleItem>[]>;
  fixtureFindRelationHostView(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureRelationHostView> | Promise<Nullable<FixtureRelationHostView>>;
  fixtureFindRelationHostViewById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureRelationHostView> | Promise<Nullable<FixtureRelationHostView>>;
  fixtureGetRelationHostViews(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureRelationHostView>[] | Promise<Nullable<FixtureRelationHostView>[]>;
  fixturePaginateRelationHostViews(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  fixtureCountRelationHostView(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureSumRelationHostView(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureMaxRelationHostView(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureMinRelationHostView(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureFindSmallCatalogItem(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureSmallCatalogItem> | Promise<Nullable<FixtureSmallCatalogItem>>;
  fixtureFindSmallCatalogItemById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureSmallCatalogItem> | Promise<Nullable<FixtureSmallCatalogItem>>;
  fixtureGetSmallCatalogItems(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureSmallCatalogItem>[] | Promise<Nullable<FixtureSmallCatalogItem>[]>;
  fixturePaginateSmallCatalogItems(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  fixtureCountSmallCatalogItem(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureSumSmallCatalogItem(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureMaxSmallCatalogItem(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureMinSmallCatalogItem(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  fixtureFindStatefulItem(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureStatefulItem> | Promise<Nullable<FixtureStatefulItem>>;
  fixtureFindStatefulItemById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureStatefulItem> | Promise<Nullable<FixtureStatefulItem>>;
  fixtureGetStatefulItems(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureStatefulItem>[] | Promise<Nullable<FixtureStatefulItem>[]>;
  fixturePaginateStatefulItems(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  hubFindApp(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<HubApp> | Promise<Nullable<HubApp>>;
  hubFindAppById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<HubApp> | Promise<Nullable<HubApp>>;
  hubGetApps(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<HubApp>[] | Promise<Nullable<HubApp>[]>;
  hubPaginateApps(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  hubMyPreferencesApp(): HubAppPreference[] | Promise<HubAppPreference[]>;
  iamFindAccountById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamAccount> | Promise<Nullable<IamAccount>>;
  iamGetAccounts(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamAccount>[] | Promise<Nullable<IamAccount>[]>;
  iamPaginateAccounts(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  iamCountAccount(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  iamMeAccount(): IamAccount | Promise<IamAccount>;
  iamMeAvatarAccount(): Nullable<string> | Promise<Nullable<string>>;
  iamCheckUniqueUsernameAccount(
    username: string,
    avoidUsernames?: Nullable<string[]>,
  ): boolean | Promise<boolean>;
  iamCheckUniqueEmailAccount(
    email: string,
    avoidEmails?: Nullable<string[]>,
  ): boolean | Promise<boolean>;
  iamMeTwoFactorAccount(): IamTwoFactorStatus | Promise<IamTwoFactorStatus>;
  iamFindBoundedContextById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamBoundedContext> | Promise<Nullable<IamBoundedContext>>;
  iamGetBoundedContexts(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamBoundedContext>[] | Promise<Nullable<IamBoundedContext>[]>;
  iamPaginateBoundedContexts(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  iamGetPermissionsRoles(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamPermissionRole>[] | Promise<Nullable<IamPermissionRole>[]>;
  iamFindPermissionById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamPermission> | Promise<Nullable<IamPermission>>;
  iamPaginatePermissions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  iamFindRoleById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamRole> | Promise<Nullable<IamRole>>;
  iamPaginateRoles(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  iamFindTagById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamTag> | Promise<Nullable<IamTag>>;
  iamPaginateTags(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  iamFindTenantById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamTenant> | Promise<Nullable<IamTenant>>;
  iamGetTenants(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamTenant>[] | Promise<Nullable<IamTenant>[]>;
  iamPaginateTenants(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  oAuthGetAccessTokens(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<OAuthAccessToken>[] | Promise<Nullable<OAuthAccessToken>[]>;
  oAuthPaginateAccessTokens(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  oAuthCountAccessToken(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  oAuthFindApplicationById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<OAuthApplication> | Promise<Nullable<OAuthApplication>>;
  oAuthGetApplications(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<OAuthApplication>[] | Promise<Nullable<OAuthApplication>[]>;
  oAuthPaginateApplications(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  oAuthFindAuthorizationCodeById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<OAuthAuthorizationCode> | Promise<Nullable<OAuthAuthorizationCode>>;
  oAuthPaginateAuthorizationCodes(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  oAuthFindClientById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<OAuthClient> | Promise<Nullable<OAuthClient>>;
  oAuthGetClients(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<OAuthClient>[] | Promise<Nullable<OAuthClient>[]>;
  oAuthPaginateClients(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  oAuthPaginateRefreshTokens(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  oAuthFindScopeById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<OAuthScope> | Promise<Nullable<OAuthScope>>;
  oAuthPaginateScopes(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  queueManagerGetQueueLoad():
    QueueManagerQueueLoadOverview | Promise<QueueManagerQueueLoadOverview>;
  queueManagerGetQueueLoadHistory(
    range: QueueManagerQueueLoadHistoryRange,
  ): QueueManagerQueueLoadHistorySeries[] | Promise<QueueManagerQueueLoadHistorySeries[]>;
  queueManagerGetQueues(): QueueManagerQueueSummary[] | Promise<QueueManagerQueueSummary[]>;
  queueManagerFindQueue(
    name: string,
  ): Nullable<QueueManagerQueueSummary> | Promise<Nullable<QueueManagerQueueSummary>>;
  queueManagerPaginateJobs(
    queueName: string,
    status: string,
    page: number,
    pageSize: number,
  ): QueueManagerPaginatedJobs | Promise<QueueManagerPaginatedJobs>;
  queueManagerFindJob(
    queueName: string,
    jobId: string,
  ): Nullable<QueueManagerJob> | Promise<Nullable<QueueManagerJob>>;
  queueManagerGetRedisStats(): QueueManagerRedisStats | Promise<QueueManagerRedisStats>;
  queueManagerGetMetrics(
    queueName: string,
    type: string,
    start?: Nullable<number>,
    end?: Nullable<number>,
  ): QueueManagerMetrics | Promise<QueueManagerMetrics>;
  reportingFindReportCategory(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ReportingReportCategory> | Promise<Nullable<ReportingReportCategory>>;
  reportingFindReportCategoryById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ReportingReportCategory> | Promise<Nullable<ReportingReportCategory>>;
  reportingGetReportCategories(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ReportingReportCategory>[] | Promise<Nullable<ReportingReportCategory>[]>;
  reportingPaginateReportCategories(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  reportingFindReport(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ReportingReport> | Promise<Nullable<ReportingReport>>;
  reportingFindReportById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ReportingReport> | Promise<Nullable<ReportingReport>>;
  reportingGetReports(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ReportingReport>[] | Promise<Nullable<ReportingReport>[]>;
  reportingPaginateReports(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  reportingGetReportingCatalogReport(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ReportingCatalogReport>[] | Promise<Nullable<ReportingCatalogReport>[]>;
  sapIntegrationFindSapEventLog(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapEventLog> | Promise<Nullable<SapIntegrationSapEventLog>>;
  sapIntegrationFindSapEventLogById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapEventLog> | Promise<Nullable<SapIntegrationSapEventLog>>;
  sapIntegrationGetSapEventLogs(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapEventLog>[] | Promise<Nullable<SapIntegrationSapEventLog>[]>;
  sapIntegrationPaginateSapEventLogs(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  sapIntegrationFindSapPullRecord(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapPullRecord> | Promise<Nullable<SapIntegrationSapPullRecord>>;
  sapIntegrationFindSapPullRecordById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapPullRecord> | Promise<Nullable<SapIntegrationSapPullRecord>>;
  sapIntegrationGetSapPullRecords(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapPullRecord>[] | Promise<Nullable<SapIntegrationSapPullRecord>[]>;
  sapIntegrationPaginateSapPullRecords(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  sapIntegrationFindSapPullSource(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapPullSource> | Promise<Nullable<SapIntegrationSapPullSource>>;
  sapIntegrationFindSapPullSourceById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapPullSource> | Promise<Nullable<SapIntegrationSapPullSource>>;
  sapIntegrationGetSapPullSources(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapPullSource>[] | Promise<Nullable<SapIntegrationSapPullSource>[]>;
  sapIntegrationPaginateSapPullSources(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  sapIntegrationFindSapSyncError(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapSyncError> | Promise<Nullable<SapIntegrationSapSyncError>>;
  sapIntegrationFindSapSyncErrorById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapSyncError> | Promise<Nullable<SapIntegrationSapSyncError>>;
  sapIntegrationGetSapSyncErrors(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapSyncError>[] | Promise<Nullable<SapIntegrationSapSyncError>[]>;
  sapIntegrationPaginateSapSyncErrors(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  sapIntegrationFindSapSyncState(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapSyncState> | Promise<Nullable<SapIntegrationSapSyncState>>;
  sapIntegrationFindSapSyncStateById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapSyncState> | Promise<Nullable<SapIntegrationSapSyncState>>;
  sapIntegrationGetSapSyncStates(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapSyncState>[] | Promise<Nullable<SapIntegrationSapSyncState>[]>;
  sapIntegrationPaginateSapSyncStates(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  storageAccountGetBase64FileFileManager(
    file: StorageAccountFileManagerFileInput,
  ): Nullable<StorageAccountFileManagerBase64> | Promise<Nullable<StorageAccountFileManagerBase64>>;
  storageAccountGetBase64FilesFileManager(
    files: StorageAccountFileManagerFileInput[],
  ):
    | Nullable<Nullable<StorageAccountFileManagerBase64>[]>
    | Promise<Nullable<Nullable<StorageAccountFileManagerBase64>[]>>;
  toolsFindAgentActivation(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentActivation> | Promise<Nullable<ToolsAgentActivation>>;
  toolsFindAgentActivationById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentActivation> | Promise<Nullable<ToolsAgentActivation>>;
  toolsGetAgentActivations(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentActivation>[] | Promise<Nullable<ToolsAgentActivation>[]>;
  toolsPaginateAgentActivations(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  toolsFindAgentBatteryResult(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentBatteryResult> | Promise<Nullable<ToolsAgentBatteryResult>>;
  toolsFindAgentBatteryResultById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentBatteryResult> | Promise<Nullable<ToolsAgentBatteryResult>>;
  toolsGetAgentBatteryResults(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentBatteryResult>[] | Promise<Nullable<ToolsAgentBatteryResult>[]>;
  toolsGetComparisonAgentBatteryResult(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): ToolsAgentBatteryComparison | Promise<ToolsAgentBatteryComparison>;
  toolsPaginateAgentBatteryResults(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  toolsFindAgentBatteryRun(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentBatteryRun> | Promise<Nullable<ToolsAgentBatteryRun>>;
  toolsFindAgentBatteryRunById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentBatteryRun> | Promise<Nullable<ToolsAgentBatteryRun>>;
  toolsGetAgentBatteryRuns(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentBatteryRun>[] | Promise<Nullable<ToolsAgentBatteryRun>[]>;
  toolsPaginateAgentBatteryRuns(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  toolsFindAgentCase(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentCase> | Promise<Nullable<ToolsAgentCase>>;
  toolsFindAgentCaseById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentCase> | Promise<Nullable<ToolsAgentCase>>;
  toolsGetAgentCases(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentCase>[] | Promise<Nullable<ToolsAgentCase>[]>;
  toolsPaginateAgentCases(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  toolsFindAgentCorrection(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentCorrection> | Promise<Nullable<ToolsAgentCorrection>>;
  toolsFindAgentCorrectionById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentCorrection> | Promise<Nullable<ToolsAgentCorrection>>;
  toolsGetAgentCorrections(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentCorrection>[] | Promise<Nullable<ToolsAgentCorrection>[]>;
  toolsPaginateAgentCorrections(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  toolsFindAgentMajor(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentMajor> | Promise<Nullable<ToolsAgentMajor>>;
  toolsFindAgentMajorById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentMajor> | Promise<Nullable<ToolsAgentMajor>>;
  toolsGetAgentMajors(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentMajor>[] | Promise<Nullable<ToolsAgentMajor>[]>;
  toolsPaginateAgentMajors(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  toolsFindAgentRun(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentRun> | Promise<Nullable<ToolsAgentRun>>;
  toolsFindAgentRunById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentRun> | Promise<Nullable<ToolsAgentRun>>;
  toolsGetAgentRuns(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentRun>[] | Promise<Nullable<ToolsAgentRun>[]>;
  toolsPaginateAgentRuns(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  toolsFindAgentVersion(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentVersion> | Promise<Nullable<ToolsAgentVersion>>;
  toolsFindAgentVersionById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentVersion> | Promise<Nullable<ToolsAgentVersion>>;
  toolsGetAgentVersions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentVersion>[] | Promise<Nullable<ToolsAgentVersion>[]>;
  toolsPaginateAgentVersions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  toolsExportAgentVersion(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): ToolsAgentVersionFile | Promise<ToolsAgentVersionFile>;
  toolsFindAgent(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgent> | Promise<Nullable<ToolsAgent>>;
  toolsFindAgentById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgent> | Promise<Nullable<ToolsAgent>>;
  toolsGetAgents(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgent>[] | Promise<Nullable<ToolsAgent>[]>;
  toolsPaginateAgents(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  toolsGetUsageAgent(
    id: string,
    from: GraphQLISODateTime,
    to: GraphQLISODateTime,
    constraint?: Nullable<QueryStatementInput>,
  ): ToolsAgentUsageFigures | Promise<ToolsAgentUsageFigures>;
  toolsFindAssistantConversation(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAssistantConversation> | Promise<Nullable<ToolsAssistantConversation>>;
  toolsFindAssistantConversationById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAssistantConversation> | Promise<Nullable<ToolsAssistantConversation>>;
  toolsGetAssistantConversations(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAssistantConversation>[] | Promise<Nullable<ToolsAssistantConversation>[]>;
  toolsPaginateAssistantConversations(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  toolsCountAssistantConversation(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  toolsSumAssistantConversation(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  toolsMaxAssistantConversation(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  toolsMinAssistantConversation(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  toolsFindAssistantUsagePolicy(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAssistantUsagePolicy> | Promise<Nullable<ToolsAssistantUsagePolicy>>;
  toolsFindAssistantUsagePolicyById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAssistantUsagePolicy> | Promise<Nullable<ToolsAssistantUsagePolicy>>;
  toolsGetAssistantUsagePolicies(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAssistantUsagePolicy>[] | Promise<Nullable<ToolsAssistantUsagePolicy>[]>;
  toolsPaginateAssistantUsagePolicies(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  toolsFindAssistantUsage(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAssistantUsage> | Promise<Nullable<ToolsAssistantUsage>>;
  toolsFindAssistantUsageById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAssistantUsage> | Promise<Nullable<ToolsAssistantUsage>>;
  toolsGetAssistantUsages(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAssistantUsage>[] | Promise<Nullable<ToolsAssistantUsage>[]>;
  toolsPaginateAssistantUsages(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  toolsCountAssistantUsage(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  toolsSumAssistantUsage(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  toolsMaxAssistantUsage(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  toolsMinAssistantUsage(
    field: string,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<number> | Promise<Nullable<number>>;
  toolsGetAssistantStatusAssistantUsage(): ToolsAssistantStatus | Promise<ToolsAssistantStatus>;
  toolsFindCustomFieldDefinition(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldDefinition> | Promise<Nullable<ToolsCustomFieldDefinition>>;
  toolsFindCustomFieldDefinitionById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldDefinition> | Promise<Nullable<ToolsCustomFieldDefinition>>;
  toolsGetCustomFieldDefinitions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldDefinition>[] | Promise<Nullable<ToolsCustomFieldDefinition>[]>;
  toolsPaginateCustomFieldDefinitions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  toolsFindCustomFieldEntity(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldEntity> | Promise<Nullable<ToolsCustomFieldEntity>>;
  toolsFindCustomFieldEntityById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldEntity> | Promise<Nullable<ToolsCustomFieldEntity>>;
  toolsGetCustomFieldEntities(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldEntity>[] | Promise<Nullable<ToolsCustomFieldEntity>[]>;
  toolsPaginateCustomFieldEntities(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  toolsFindCustomFieldGroup(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldGroup> | Promise<Nullable<ToolsCustomFieldGroup>>;
  toolsFindCustomFieldGroupById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldGroup> | Promise<Nullable<ToolsCustomFieldGroup>>;
  toolsGetCustomFieldGroups(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldGroup>[] | Promise<Nullable<ToolsCustomFieldGroup>[]>;
  toolsPaginateCustomFieldGroups(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  toolsFindCustomFieldOption(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldOption> | Promise<Nullable<ToolsCustomFieldOption>>;
  toolsFindCustomFieldOptionById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldOption> | Promise<Nullable<ToolsCustomFieldOption>>;
  toolsGetCustomFieldOptions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldOption>[] | Promise<Nullable<ToolsCustomFieldOption>[]>;
  toolsPaginateCustomFieldOptions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  toolsFindFileStorage(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsFileStorage> | Promise<Nullable<ToolsFileStorage>>;
  toolsFindFileStorageById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsFileStorage> | Promise<Nullable<ToolsFileStorage>>;
  toolsGetFileStorages(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsFileStorage>[] | Promise<Nullable<ToolsFileStorage>[]>;
  toolsPaginateFileStorages(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  toolsGetSecretTemplateFileStorage(
    provider: GraphQLString,
  ): ToolsFileStorageSecretTemplate | Promise<ToolsFileStorageSecretTemplate>;
  toolsFindKeyValue(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsKeyValue> | Promise<Nullable<ToolsKeyValue>>;
  toolsFindKeyValueById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsKeyValue> | Promise<Nullable<ToolsKeyValue>>;
  toolsGetKeyValues(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsKeyValue>[] | Promise<Nullable<ToolsKeyValue>[]>;
  toolsPaginateKeyValues(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  toolsFindMailbox(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsMailbox> | Promise<Nullable<ToolsMailbox>>;
  toolsFindMailboxById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsMailbox> | Promise<Nullable<ToolsMailbox>>;
  toolsGetMailboxes(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsMailbox>[] | Promise<Nullable<ToolsMailbox>[]>;
  toolsPaginateMailboxes(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  toolsGetSecretTemplateMailbox(
    direction: ToolsMailboxDirectionEnum,
    provider: GraphQLString,
  ): ToolsMailboxSecretTemplate | Promise<ToolsMailboxSecretTemplate>;
  toolsFindMigration(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsMigration> | Promise<Nullable<ToolsMigration>>;
  toolsFindMigrationById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsMigration> | Promise<Nullable<ToolsMigration>>;
  toolsGetMigrations(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsMigration>[] | Promise<Nullable<ToolsMigration>[]>;
  toolsPaginateMigrations(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  toolsFindProcedure(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsProcedure> | Promise<Nullable<ToolsProcedure>>;
  toolsFindProcedureById(
    id?: Nullable<string>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsProcedure> | Promise<Nullable<ToolsProcedure>>;
  toolsGetProcedures(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsProcedure>[] | Promise<Nullable<ToolsProcedure>[]>;
  toolsPaginateProcedures(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Pagination | Promise<Pagination>;
  toolsGetVisibleTableView(
    tableId: GraphQLString,
  ): Nullable<ToolsTableView>[] | Promise<Nullable<ToolsTableView>[]>;
  coreGetLangs(): Nullable<CoreLang>[] | Promise<Nullable<CoreLang>[]>;
  coreGetFallbackLang(): Nullable<CoreLang> | Promise<Nullable<CoreLang>>;
  coreGetSearchKeyLang(): Nullable<CoreSearchKeyLang> | Promise<Nullable<CoreSearchKeyLang>>;
  coreGetBase64FromFile(
    relativePathSegments: GraphQLString[],
    filename: GraphQLString,
  ): Nullable<GraphQLString> | Promise<Nullable<GraphQLString>>;
  hello(): Nullable<string> | Promise<Nullable<string>>;
  manualSearch(
    lang: string,
    query: string,
    isFailureLogged?: Nullable<boolean>,
    route?: Nullable<string>,
  ): ManualSearchResult[] | Promise<ManualSearchResult[]>;
  manualIndex(lang: string): ManualIndexChapter[] | Promise<ManualIndexChapter[]>;
  manualChapter(lang: string, id: string): ManualChapter | Promise<ManualChapter>;
}

export interface AuditingHttpCommunication {
  id: string;
  rowId: GraphQLInt;
  system: GraphQLString;
  captureLevel: AuditingHttpCommunicationCaptureLevelEnum;
  method: GraphQLString;
  url: GraphQLString;
  status?: Nullable<GraphQLInt>;
  durationMs: GraphQLInt;
  error?: Nullable<GraphQLString>;
  actorKind?: Nullable<AuditingHttpCommunicationActorKindEnum>;
  actorId?: Nullable<GraphQLString>;
  impersonatedBy?: Nullable<string>;
  tenantIds: string[];
  correlationId: GraphQLString;
  businessKey?: Nullable<GraphQLString>;
  requestHeaders?: Nullable<JSON>;
  responseHeaders?: Nullable<JSON>;
  requestBody?: Nullable<GraphQLString>;
  responseBody?: Nullable<GraphQLString>;
  requestBodySize?: Nullable<GraphQLInt>;
  responseBodySize?: Nullable<GraphQLInt>;
  requestBodyTruncated: GraphQLBoolean;
  responseBodyTruncated: GraphQLBoolean;
  startedAt: GraphQLISODateTime;
  createdAt: GraphQLISODateTime;
}

export interface AutomationRulesEngineActionType {
  id: string;
  rowId: GraphQLInt;
  entityId: string;
  entity?: Nullable<AutomationRulesEngineEntity>;
  code: GraphQLString;
  label: GraphQLString;
  parameters?: Nullable<JSON>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface IMutation {
  automationUpdateRulesEngineActionTypeById(
    payload: AutomationUpdateRulesEngineActionTypeByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineActionType> | Promise<Nullable<AutomationRulesEngineActionType>>;
  automationReorderRulesEngineDefinitionRow(
    payload: AutomationReorderRulesEngineDefinitionRowInput,
  ): boolean | Promise<boolean>;
  automationDeleteRulesEngineDefinitionById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineDefinition> | Promise<Nullable<AutomationRulesEngineDefinition>>;
  automationSaveRulesEngineDefinition(
    payload: AutomationSaveRulesEngineDefinitionInput,
  ): Nullable<AutomationRulesEngineDefinition> | Promise<Nullable<AutomationRulesEngineDefinition>>;
  automationReorderRulesEngineDefinition(
    payload: AutomationReorderRulesEngineDefinitionInput,
  ): boolean | Promise<boolean>;
  automationUpdateRulesEngineEntityById(
    payload: AutomationUpdateRulesEngineEntityByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineEntity> | Promise<Nullable<AutomationRulesEngineEntity>>;
  automationUpdateRulesEngineFieldById(
    payload: AutomationUpdateRulesEngineFieldByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineField> | Promise<Nullable<AutomationRulesEngineField>>;
  automationUpdateRulesEngineOperatorById(
    payload: AutomationUpdateRulesEngineOperatorByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationRulesEngineOperator> | Promise<Nullable<AutomationRulesEngineOperator>>;
  automationUpdateStateMachineCategoryById(
    payload: AutomationUpdateStateMachineCategoryByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationStateMachineCategory> | Promise<Nullable<AutomationStateMachineCategory>>;
  automationUpdateStateMachineMachineById(
    payload: AutomationUpdateStateMachineMachineByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationStateMachineMachine> | Promise<Nullable<AutomationStateMachineMachine>>;
  automationCreateStateMachineState(
    payload: AutomationCreateStateMachineStateInput,
  ): Nullable<AutomationStateMachineState> | Promise<Nullable<AutomationStateMachineState>>;
  automationUpdateStateMachineStateById(
    payload: AutomationUpdateStateMachineStateByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationStateMachineState> | Promise<Nullable<AutomationStateMachineState>>;
  automationDeleteStateMachineStateById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<AutomationStateMachineState> | Promise<Nullable<AutomationStateMachineState>>;
  automationCreateStateMachineTransitionRole(
    payload: AutomationCreateStateMachineTransitionRoleInput,
  ):
    | Nullable<AutomationStateMachineTransitionRole>
    | Promise<Nullable<AutomationStateMachineTransitionRole>>;
  automationCreateStateMachineTransitionRoles(
    payload: Nullable<AutomationCreateStateMachineTransitionRoleInput>[],
  ): boolean | Promise<boolean>;
  automationUpdateStateMachineTransitionRoleById(
    payload: AutomationUpdateStateMachineTransitionRoleByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationStateMachineTransitionRole>
    | Promise<Nullable<AutomationStateMachineTransitionRole>>;
  automationUpdateStateMachineTransitionRoles(
    payload: AutomationUpdateStateMachineTransitionRolesInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationStateMachineTransitionRole>[]
    | Promise<Nullable<AutomationStateMachineTransitionRole>[]>;
  automationDeleteStateMachineTransitionRoleById(
    stateMachineTransitionId: string,
    roleId: string,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationStateMachineTransitionRole>
    | Promise<Nullable<AutomationStateMachineTransitionRole>>;
  automationDeleteStateMachineTransitionRoles(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationStateMachineTransitionRole>[]
    | Promise<Nullable<AutomationStateMachineTransitionRole>[]>;
  automationCreateStateMachineTransition(
    payload: AutomationCreateStateMachineTransitionInput,
  ):
    | Nullable<AutomationStateMachineTransition>
    | Promise<Nullable<AutomationStateMachineTransition>>;
  automationUpdateStateMachineTransitionById(
    payload: AutomationUpdateStateMachineTransitionByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationStateMachineTransition>
    | Promise<Nullable<AutomationStateMachineTransition>>;
  automationDeleteStateMachineTransitionById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<AutomationStateMachineTransition>
    | Promise<Nullable<AutomationStateMachineTransition>>;
  businessPartnerPortalCreateBusinessPartnerLegalEntity(
    payload: BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput,
  ):
    | Nullable<BusinessPartnerPortalBusinessPartnerLegalEntity>
    | Promise<Nullable<BusinessPartnerPortalBusinessPartnerLegalEntity>>;
  businessPartnerPortalCreateBusinessPartnersLegalEntities(
    payload: Nullable<BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput>[],
  ): boolean | Promise<boolean>;
  businessPartnerPortalUpdateBusinessPartnerLegalEntityById(
    payload: BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalBusinessPartnerLegalEntity>
    | Promise<Nullable<BusinessPartnerPortalBusinessPartnerLegalEntity>>;
  businessPartnerPortalUpdateBusinessPartnersLegalEntities(
    payload: BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalBusinessPartnerLegalEntity>[]
    | Promise<Nullable<BusinessPartnerPortalBusinessPartnerLegalEntity>[]>;
  businessPartnerPortalDeleteBusinessPartnerLegalEntityById(
    businessPartnerId: string,
    legalEntityId: string,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalBusinessPartnerLegalEntity>
    | Promise<Nullable<BusinessPartnerPortalBusinessPartnerLegalEntity>>;
  businessPartnerPortalDeleteBusinessPartnersLegalEntities(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalBusinessPartnerLegalEntity>[]
    | Promise<Nullable<BusinessPartnerPortalBusinessPartnerLegalEntity>[]>;
  businessPartnerPortalCreateBusinessPartner(
    payload: BusinessPartnerPortalCreateBusinessPartnerInput,
  ):
    | Nullable<BusinessPartnerPortalBusinessPartner>
    | Promise<Nullable<BusinessPartnerPortalBusinessPartner>>;
  businessPartnerPortalUpdateBusinessPartnerById(
    payload: BusinessPartnerPortalUpdateBusinessPartnerByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalBusinessPartner>
    | Promise<Nullable<BusinessPartnerPortalBusinessPartner>>;
  businessPartnerPortalDeleteBusinessPartnerById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalBusinessPartner>
    | Promise<Nullable<BusinessPartnerPortalBusinessPartner>>;
  businessPartnerPortalUpdateExtractionFieldById(
    payload: BusinessPartnerPortalUpdateExtractionFieldByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalExtractionField>
    | Promise<Nullable<BusinessPartnerPortalExtractionField>>;
  businessPartnerPortalCreateExtractionTemplateField(
    payload: BusinessPartnerPortalCreateExtractionTemplateFieldInput,
  ):
    | Nullable<BusinessPartnerPortalExtractionTemplateField>
    | Promise<Nullable<BusinessPartnerPortalExtractionTemplateField>>;
  businessPartnerPortalUpdateExtractionTemplateFieldById(
    payload: BusinessPartnerPortalUpdateExtractionTemplateFieldByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalExtractionTemplateField>
    | Promise<Nullable<BusinessPartnerPortalExtractionTemplateField>>;
  businessPartnerPortalUpdateExtractionTemplateFields(
    payload: BusinessPartnerPortalUpdateExtractionTemplateFieldsInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalExtractionTemplateField>[]
    | Promise<Nullable<BusinessPartnerPortalExtractionTemplateField>[]>;
  businessPartnerPortalDeleteExtractionTemplateFieldById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalExtractionTemplateField>
    | Promise<Nullable<BusinessPartnerPortalExtractionTemplateField>>;
  businessPartnerPortalCreateLegalEntityContact(
    payload: BusinessPartnerPortalCreateLegalEntityContactInput,
  ):
    | Nullable<BusinessPartnerPortalLegalEntityContact>
    | Promise<Nullable<BusinessPartnerPortalLegalEntityContact>>;
  businessPartnerPortalUpdateLegalEntityContactById(
    payload: BusinessPartnerPortalUpdateLegalEntityContactByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalLegalEntityContact>
    | Promise<Nullable<BusinessPartnerPortalLegalEntityContact>>;
  businessPartnerPortalUpdateLegalEntityContacts(
    payload: BusinessPartnerPortalUpdateLegalEntityContactsInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalLegalEntityContact>[]
    | Promise<Nullable<BusinessPartnerPortalLegalEntityContact>[]>;
  businessPartnerPortalDeleteLegalEntityContactById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalLegalEntityContact>
    | Promise<Nullable<BusinessPartnerPortalLegalEntityContact>>;
  businessPartnerPortalCreateLegalEntityExtractionField(
    payload: BusinessPartnerPortalCreateLegalEntityExtractionFieldInput,
  ):
    | Nullable<BusinessPartnerPortalLegalEntityExtractionField>
    | Promise<Nullable<BusinessPartnerPortalLegalEntityExtractionField>>;
  businessPartnerPortalUpdateLegalEntityExtractionFieldById(
    payload: BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalLegalEntityExtractionField>
    | Promise<Nullable<BusinessPartnerPortalLegalEntityExtractionField>>;
  businessPartnerPortalUpdateLegalEntityExtractionFields(
    payload: BusinessPartnerPortalUpdateLegalEntityExtractionFieldsInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalLegalEntityExtractionField>[]
    | Promise<Nullable<BusinessPartnerPortalLegalEntityExtractionField>[]>;
  businessPartnerPortalDeleteLegalEntityExtractionFieldById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalLegalEntityExtractionField>
    | Promise<Nullable<BusinessPartnerPortalLegalEntityExtractionField>>;
  businessPartnerPortalCreateLegalEntity(
    payload: BusinessPartnerPortalCreateLegalEntityInput,
  ):
    | Nullable<BusinessPartnerPortalLegalEntity>
    | Promise<Nullable<BusinessPartnerPortalLegalEntity>>;
  businessPartnerPortalUpdateLegalEntityById(
    payload: BusinessPartnerPortalUpdateLegalEntityByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalLegalEntity>
    | Promise<Nullable<BusinessPartnerPortalLegalEntity>>;
  businessPartnerPortalDeleteLegalEntityById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalLegalEntity>
    | Promise<Nullable<BusinessPartnerPortalLegalEntity>>;
  businessPartnerPortalTestMailboxConnectionLegalEntity(
    payload: BusinessPartnerPortalUpdateLegalEntityByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | BusinessPartnerPortalTestMailboxConnectionResult
    | Promise<BusinessPartnerPortalTestMailboxConnectionResult>;
  businessPartnerPortalTestArchiveConnectionLegalEntity(
    payload: BusinessPartnerPortalUpdateLegalEntityByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | BusinessPartnerPortalTestArchiveConnectionResult
    | Promise<BusinessPartnerPortalTestArchiveConnectionResult>;
  businessPartnerPortalCreatePartnerAddress(
    payload: BusinessPartnerPortalCreatePartnerAddressInput,
  ):
    | Nullable<BusinessPartnerPortalPartnerAddress>
    | Promise<Nullable<BusinessPartnerPortalPartnerAddress>>;
  businessPartnerPortalUpdatePartnerAddressById(
    payload: BusinessPartnerPortalUpdatePartnerAddressByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerAddress>
    | Promise<Nullable<BusinessPartnerPortalPartnerAddress>>;
  businessPartnerPortalDeletePartnerAddressById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerAddress>
    | Promise<Nullable<BusinessPartnerPortalPartnerAddress>>;
  businessPartnerPortalCreatePartnerAddressTenant(
    payload: BusinessPartnerPortalUpdatePartnerAddressByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): boolean | Promise<boolean>;
  businessPartnerPortalUpdateByIdPartnerAddressTenant(
    payload: BusinessPartnerPortalUpdatePartnerAddressByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): boolean | Promise<boolean>;
  businessPartnerPortalDeleteByIdPartnerAddressTenant(
    payload: BusinessPartnerPortalUpdatePartnerAddressByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): boolean | Promise<boolean>;
  businessPartnerPortalCreatePartnerContact(
    payload: BusinessPartnerPortalCreatePartnerContactInput,
  ):
    | Nullable<BusinessPartnerPortalPartnerContact>
    | Promise<Nullable<BusinessPartnerPortalPartnerContact>>;
  businessPartnerPortalUpdatePartnerContactById(
    payload: BusinessPartnerPortalUpdatePartnerContactByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerContact>
    | Promise<Nullable<BusinessPartnerPortalPartnerContact>>;
  businessPartnerPortalUpdatePartnerContacts(
    payload: BusinessPartnerPortalUpdatePartnerContactsInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerContact>[]
    | Promise<Nullable<BusinessPartnerPortalPartnerContact>[]>;
  businessPartnerPortalDeletePartnerContactById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerContact>
    | Promise<Nullable<BusinessPartnerPortalPartnerContact>>;
  businessPartnerPortalCreatePartnerExtractionField(
    payload: BusinessPartnerPortalCreatePartnerExtractionFieldInput,
  ):
    | Nullable<BusinessPartnerPortalPartnerExtractionField>
    | Promise<Nullable<BusinessPartnerPortalPartnerExtractionField>>;
  businessPartnerPortalUpdatePartnerExtractionFieldById(
    payload: BusinessPartnerPortalUpdatePartnerExtractionFieldByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerExtractionField>
    | Promise<Nullable<BusinessPartnerPortalPartnerExtractionField>>;
  businessPartnerPortalUpdatePartnerExtractionFields(
    payload: BusinessPartnerPortalUpdatePartnerExtractionFieldsInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerExtractionField>[]
    | Promise<Nullable<BusinessPartnerPortalPartnerExtractionField>[]>;
  businessPartnerPortalDeletePartnerExtractionFieldById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerExtractionField>
    | Promise<Nullable<BusinessPartnerPortalPartnerExtractionField>>;
  businessPartnerPortalCreatePartnerPaymentMethod(
    payload: BusinessPartnerPortalCreatePartnerPaymentMethodInput,
  ):
    | Nullable<BusinessPartnerPortalPartnerPaymentMethod>
    | Promise<Nullable<BusinessPartnerPortalPartnerPaymentMethod>>;
  businessPartnerPortalUpdatePartnerPaymentMethodById(
    payload: BusinessPartnerPortalUpdatePartnerPaymentMethodByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerPaymentMethod>
    | Promise<Nullable<BusinessPartnerPortalPartnerPaymentMethod>>;
  businessPartnerPortalDeletePartnerPaymentMethodById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPartnerPaymentMethod>
    | Promise<Nullable<BusinessPartnerPortalPartnerPaymentMethod>>;
  businessPartnerPortalCreatePaymentMethod(
    payload: BusinessPartnerPortalCreatePaymentMethodInput,
  ):
    | Nullable<BusinessPartnerPortalPaymentMethod>
    | Promise<Nullable<BusinessPartnerPortalPaymentMethod>>;
  businessPartnerPortalUpdatePaymentMethodById(
    payload: BusinessPartnerPortalUpdatePaymentMethodByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPaymentMethod>
    | Promise<Nullable<BusinessPartnerPortalPaymentMethod>>;
  businessPartnerPortalDeletePaymentMethodById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPaymentMethod>
    | Promise<Nullable<BusinessPartnerPortalPaymentMethod>>;
  businessPartnerPortalCreatePurchaseInvoiceHeader(
    payload: BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>>;
  businessPartnerPortalUpdatePurchaseInvoiceHeaderById(
    payload: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>>;
  businessPartnerPortalDeletePurchaseInvoiceHeaderById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>>;
  businessPartnerPortalTransitionPurchaseInvoiceHeader(
    payload: BusinessPartnerPortalTransitionPurchaseInvoiceHeaderInput,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>>;
  businessPartnerPortalForceDuplicatePurchaseInvoiceHeader(
    payload: BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderInput,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>>;
  businessPartnerPortalAcceptReviewPurchaseInvoiceHeader(
    payload: BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderInput,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>>;
  businessPartnerPortalReprocessPurchaseInvoiceHeader(
    payload: BusinessPartnerPortalReprocessPurchaseInvoiceHeaderInput,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>>;
  businessPartnerPortalReleaseHoldPurchaseInvoiceHeader(
    payload: BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderInput,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>>;
  businessPartnerPortalSavePurchaseInvoiceHeader(
    payload: BusinessPartnerPortalSavePurchaseInvoiceHeaderInput,
  ):
    | Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>
    | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>>;
  businessPartnerPortalCreateSupplierDocument(
    payload: BusinessPartnerPortalCreateSupplierDocumentInput,
  ):
    | Nullable<BusinessPartnerPortalSupplierDocument>
    | Promise<Nullable<BusinessPartnerPortalSupplierDocument>>;
  businessPartnerPortalUpdateSupplierDocumentById(
    payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalSupplierDocument>
    | Promise<Nullable<BusinessPartnerPortalSupplierDocument>>;
  businessPartnerPortalDeleteSupplierDocumentById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<BusinessPartnerPortalSupplierDocument>
    | Promise<Nullable<BusinessPartnerPortalSupplierDocument>>;
  businessPartnerPortalUploadFilesSupplierDocumentTenant(
    payload: BusinessPartnerPortalUploadFilesSupplierDocumentTenantInput,
  ):
    | Nullable<BusinessPartnerPortalSupplierDocument>
    | Promise<Nullable<BusinessPartnerPortalSupplierDocument>>;
  businessPartnerPortalUploadFilesSupplierDocument(
    payload: BusinessPartnerPortalUploadFilesSupplierDocumentInput,
  ):
    | Nullable<BusinessPartnerPortalSupplierDocument>
    | Promise<Nullable<BusinessPartnerPortalSupplierDocument>>;
  businessPartnerPortalRejectSupplierDocument(
    payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): boolean | Promise<boolean>;
  businessPartnerPortalValidateSupplierDocument(
    payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): boolean | Promise<boolean>;
  businessPartnerPortalRecoverSupplierDocument(
    payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): boolean | Promise<boolean>;
  commonCreateAdministrativeAreaLevel1(
    payload: CommonCreateAdministrativeAreaLevel1Input,
  ): Nullable<CommonAdministrativeAreaLevel1> | Promise<Nullable<CommonAdministrativeAreaLevel1>>;
  commonCreateAdministrativeAreasLevel1(
    payload: Nullable<CommonCreateAdministrativeAreaLevel1Input>[],
  ): boolean | Promise<boolean>;
  commonUpdateAdministrativeAreaLevel1ById(
    payload: CommonUpdateAdministrativeAreaLevel1ByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonAdministrativeAreaLevel1> | Promise<Nullable<CommonAdministrativeAreaLevel1>>;
  commonDeleteAdministrativeAreaLevel1ById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonAdministrativeAreaLevel1> | Promise<Nullable<CommonAdministrativeAreaLevel1>>;
  commonCreateAdministrativeAreaLevel2(
    payload: CommonCreateAdministrativeAreaLevel2Input,
  ): Nullable<CommonAdministrativeAreaLevel2> | Promise<Nullable<CommonAdministrativeAreaLevel2>>;
  commonCreateAdministrativeAreasLevel2(
    payload: Nullable<CommonCreateAdministrativeAreaLevel2Input>[],
  ): boolean | Promise<boolean>;
  commonUpdateAdministrativeAreaLevel2ById(
    payload: CommonUpdateAdministrativeAreaLevel2ByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonAdministrativeAreaLevel2> | Promise<Nullable<CommonAdministrativeAreaLevel2>>;
  commonDeleteAdministrativeAreaLevel2ById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonAdministrativeAreaLevel2> | Promise<Nullable<CommonAdministrativeAreaLevel2>>;
  commonCreateAdministrativeAreaLevel3(
    payload: CommonCreateAdministrativeAreaLevel3Input,
  ): Nullable<CommonAdministrativeAreaLevel3> | Promise<Nullable<CommonAdministrativeAreaLevel3>>;
  commonCreateAdministrativeAreasLevel3(
    payload: Nullable<CommonCreateAdministrativeAreaLevel3Input>[],
  ): boolean | Promise<boolean>;
  commonUpdateAdministrativeAreaLevel3ById(
    payload: CommonUpdateAdministrativeAreaLevel3ByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonAdministrativeAreaLevel3> | Promise<Nullable<CommonAdministrativeAreaLevel3>>;
  commonDeleteAdministrativeAreaLevel3ById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonAdministrativeAreaLevel3> | Promise<Nullable<CommonAdministrativeAreaLevel3>>;
  commonCreateCountry(
    payload: CommonCreateCountryInput,
  ): Nullable<CommonCountry> | Promise<Nullable<CommonCountry>>;
  commonCreateCountries(payload: Nullable<CommonCreateCountryInput>[]): boolean | Promise<boolean>;
  commonUpdateCountryById(
    payload: CommonUpdateCountryByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonCountry> | Promise<Nullable<CommonCountry>>;
  commonUpdateCountries(
    payload: CommonUpdateCountriesInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonCountry>[] | Promise<Nullable<CommonCountry>[]>;
  commonDeleteCountryById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonCountry> | Promise<Nullable<CommonCountry>>;
  commonDeleteCountries(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonCountry>[] | Promise<Nullable<CommonCountry>[]>;
  commonCreateLang(
    payload: CommonCreateLangInput,
  ): Nullable<CommonLang> | Promise<Nullable<CommonLang>>;
  commonCreateLangs(payload: Nullable<CommonCreateLangInput>[]): boolean | Promise<boolean>;
  commonUpdateLangById(
    payload: CommonUpdateLangByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonLang> | Promise<Nullable<CommonLang>>;
  commonDeleteLangById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<CommonLang> | Promise<Nullable<CommonLang>>;
  dashboardSaveMyLayoutLayout(payload: DashboardSaveMyLayoutInput): boolean | Promise<boolean>;
  fiscalCreatePosition(
    payload: FiscalCreatePositionInput,
  ): Nullable<FiscalPosition> | Promise<Nullable<FiscalPosition>>;
  fiscalUpdatePositionById(
    payload: FiscalUpdatePositionByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalPosition> | Promise<Nullable<FiscalPosition>>;
  fiscalUpdatePositions(
    payload: FiscalUpdatePositionsInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalPosition>[] | Promise<Nullable<FiscalPosition>[]>;
  fiscalDeletePositionById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalPosition> | Promise<Nullable<FiscalPosition>>;
  fiscalDeletePositions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalPosition>[] | Promise<Nullable<FiscalPosition>[]>;
  fiscalCreateTaxGroup(
    payload: FiscalCreateTaxGroupInput,
  ): Nullable<FiscalTaxGroup> | Promise<Nullable<FiscalTaxGroup>>;
  fiscalUpdateTaxGroupById(
    payload: FiscalUpdateTaxGroupByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalTaxGroup> | Promise<Nullable<FiscalTaxGroup>>;
  fiscalUpdateTaxGroups(
    payload: FiscalUpdateTaxGroupsInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalTaxGroup>[] | Promise<Nullable<FiscalTaxGroup>[]>;
  fiscalDeleteTaxGroupById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalTaxGroup> | Promise<Nullable<FiscalTaxGroup>>;
  fiscalDeleteTaxGroups(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalTaxGroup>[] | Promise<Nullable<FiscalTaxGroup>[]>;
  fiscalCreateTaxPosition(
    payload: FiscalCreateTaxPositionInput,
  ): Nullable<FiscalTaxPosition> | Promise<Nullable<FiscalTaxPosition>>;
  fiscalCreateTaxesPositions(
    payload: Nullable<FiscalCreateTaxPositionInput>[],
  ): boolean | Promise<boolean>;
  fiscalUpdateTaxPositionById(
    payload: FiscalUpdateTaxPositionByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalTaxPosition> | Promise<Nullable<FiscalTaxPosition>>;
  fiscalUpdateTaxesPositions(
    payload: FiscalUpdateTaxesPositionsInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalTaxPosition>[] | Promise<Nullable<FiscalTaxPosition>[]>;
  fiscalDeleteTaxPositionById(
    taxId: string,
    positionId: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalTaxPosition> | Promise<Nullable<FiscalTaxPosition>>;
  fiscalDeleteTaxesPositions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalTaxPosition>[] | Promise<Nullable<FiscalTaxPosition>[]>;
  fiscalCreateTax(
    payload: FiscalCreateTaxInput,
  ): Nullable<FiscalTax> | Promise<Nullable<FiscalTax>>;
  fiscalUpdateTaxById(
    payload: FiscalUpdateTaxByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalTax> | Promise<Nullable<FiscalTax>>;
  fiscalUpdateTaxes(
    payload: FiscalUpdateTaxesInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalTax>[] | Promise<Nullable<FiscalTax>[]>;
  fiscalDeleteTaxById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalTax> | Promise<Nullable<FiscalTax>>;
  fiscalDeleteTaxes(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FiscalTax>[] | Promise<Nullable<FiscalTax>[]>;
  fixtureCreateCustomFieldChild(
    payload: FixtureCreateCustomFieldChildInput,
  ): Nullable<FixtureCustomFieldChild> | Promise<Nullable<FixtureCustomFieldChild>>;
  fixtureCreateCustomFieldChildren(
    payload: Nullable<FixtureCreateCustomFieldChildInput>[],
  ): boolean | Promise<boolean>;
  fixtureUpdateCustomFieldChildById(
    payload: FixtureUpdateCustomFieldChildByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureCustomFieldChild> | Promise<Nullable<FixtureCustomFieldChild>>;
  fixtureUpdateCustomFieldChildren(
    payload: FixtureUpdateCustomFieldChildrenInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureCustomFieldChild>[] | Promise<Nullable<FixtureCustomFieldChild>[]>;
  fixtureUpsertCustomFieldChild(
    payload: FixtureUpdateCustomFieldChildByIdInput,
  ): Nullable<FixtureCustomFieldChild> | Promise<Nullable<FixtureCustomFieldChild>>;
  fixtureDeleteCustomFieldChildById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureCustomFieldChild> | Promise<Nullable<FixtureCustomFieldChild>>;
  fixtureDeleteCustomFieldChildren(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureCustomFieldChild>[] | Promise<Nullable<FixtureCustomFieldChild>[]>;
  fixtureCreateCustomFieldParent(
    payload: FixtureCreateCustomFieldParentInput,
  ): Nullable<FixtureCustomFieldParent> | Promise<Nullable<FixtureCustomFieldParent>>;
  fixtureCreateCustomFieldParents(
    payload: Nullable<FixtureCreateCustomFieldParentInput>[],
  ): boolean | Promise<boolean>;
  fixtureUpdateCustomFieldParentById(
    payload: FixtureUpdateCustomFieldParentByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureCustomFieldParent> | Promise<Nullable<FixtureCustomFieldParent>>;
  fixtureUpdateCustomFieldParents(
    payload: FixtureUpdateCustomFieldParentsInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureCustomFieldParent>[] | Promise<Nullable<FixtureCustomFieldParent>[]>;
  fixtureDeleteCustomFieldParentById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureCustomFieldParent> | Promise<Nullable<FixtureCustomFieldParent>>;
  fixtureDeleteCustomFieldParents(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureCustomFieldParent>[] | Promise<Nullable<FixtureCustomFieldParent>[]>;
  fixtureCreateLargeCatalogItem(
    payload: FixtureCreateLargeCatalogItemInput,
  ): Nullable<FixtureLargeCatalogItem> | Promise<Nullable<FixtureLargeCatalogItem>>;
  fixtureCreateLargeCatalogItems(
    payload: Nullable<FixtureCreateLargeCatalogItemInput>[],
  ): boolean | Promise<boolean>;
  fixtureUpdateLargeCatalogItemById(
    payload: FixtureUpdateLargeCatalogItemByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureLargeCatalogItem> | Promise<Nullable<FixtureLargeCatalogItem>>;
  fixtureUpdateLargeCatalogItems(
    payload: FixtureUpdateLargeCatalogItemsInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureLargeCatalogItem>[] | Promise<Nullable<FixtureLargeCatalogItem>[]>;
  fixtureDeleteLargeCatalogItemById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureLargeCatalogItem> | Promise<Nullable<FixtureLargeCatalogItem>>;
  fixtureDeleteLargeCatalogItems(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureLargeCatalogItem>[] | Promise<Nullable<FixtureLargeCatalogItem>[]>;
  fixtureCreateRelationHostDialog(
    payload: FixtureCreateRelationHostDialogInput,
  ): Nullable<FixtureRelationHostDialog> | Promise<Nullable<FixtureRelationHostDialog>>;
  fixtureCreateRelationHostDialogs(
    payload: Nullable<FixtureCreateRelationHostDialogInput>[],
  ): boolean | Promise<boolean>;
  fixtureUpdateRelationHostDialogById(
    payload: FixtureUpdateRelationHostDialogByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureRelationHostDialog> | Promise<Nullable<FixtureRelationHostDialog>>;
  fixtureUpdateRelationHostDialogs(
    payload: FixtureUpdateRelationHostDialogsInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureRelationHostDialog>[] | Promise<Nullable<FixtureRelationHostDialog>[]>;
  fixtureDeleteRelationHostDialogById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureRelationHostDialog> | Promise<Nullable<FixtureRelationHostDialog>>;
  fixtureDeleteRelationHostDialogs(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureRelationHostDialog>[] | Promise<Nullable<FixtureRelationHostDialog>[]>;
  fixtureCreateRelationHostViewGridMultipleItems(
    payload: Nullable<FixtureCreateRelationHostViewGridMultipleItemInput>[],
  ): boolean | Promise<boolean>;
  fixtureDeleteRelationHostViewGridMultipleItems(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ):
    | Nullable<FixtureRelationHostViewGridMultipleItem>[]
    | Promise<Nullable<FixtureRelationHostViewGridMultipleItem>[]>;
  fixtureCreateRelationHostView(
    payload: FixtureCreateRelationHostViewInput,
  ): Nullable<FixtureRelationHostView> | Promise<Nullable<FixtureRelationHostView>>;
  fixtureCreateRelationHostViews(
    payload: Nullable<FixtureCreateRelationHostViewInput>[],
  ): boolean | Promise<boolean>;
  fixtureUpdateRelationHostViewById(
    payload: FixtureUpdateRelationHostViewByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureRelationHostView> | Promise<Nullable<FixtureRelationHostView>>;
  fixtureUpdateRelationHostViews(
    payload: FixtureUpdateRelationHostViewsInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureRelationHostView>[] | Promise<Nullable<FixtureRelationHostView>[]>;
  fixtureDeleteRelationHostViewById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureRelationHostView> | Promise<Nullable<FixtureRelationHostView>>;
  fixtureDeleteRelationHostViews(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureRelationHostView>[] | Promise<Nullable<FixtureRelationHostView>[]>;
  fixtureCreateSmallCatalogItem(
    payload: FixtureCreateSmallCatalogItemInput,
  ): Nullable<FixtureSmallCatalogItem> | Promise<Nullable<FixtureSmallCatalogItem>>;
  fixtureCreateSmallCatalogItems(
    payload: Nullable<FixtureCreateSmallCatalogItemInput>[],
  ): boolean | Promise<boolean>;
  fixtureUpdateSmallCatalogItemById(
    payload: FixtureUpdateSmallCatalogItemByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureSmallCatalogItem> | Promise<Nullable<FixtureSmallCatalogItem>>;
  fixtureUpdateSmallCatalogItems(
    payload: FixtureUpdateSmallCatalogItemsInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureSmallCatalogItem>[] | Promise<Nullable<FixtureSmallCatalogItem>[]>;
  fixtureDeleteSmallCatalogItemById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureSmallCatalogItem> | Promise<Nullable<FixtureSmallCatalogItem>>;
  fixtureDeleteSmallCatalogItems(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureSmallCatalogItem>[] | Promise<Nullable<FixtureSmallCatalogItem>[]>;
  fixtureCreateStatefulItem(
    payload: FixtureCreateStatefulItemInput,
  ): Nullable<FixtureStatefulItem> | Promise<Nullable<FixtureStatefulItem>>;
  fixtureUpdateStatefulItemById(
    payload: FixtureUpdateStatefulItemByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureStatefulItem> | Promise<Nullable<FixtureStatefulItem>>;
  fixtureDeleteStatefulItemById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<FixtureStatefulItem> | Promise<Nullable<FixtureStatefulItem>>;
  fixtureTransitionStatefulItem(
    payload: FixtureTransitionStatefulItemInput,
  ): Nullable<FixtureStatefulItem> | Promise<Nullable<FixtureStatefulItem>>;
  fixtureResolveStatefulItem(
    payload: FixtureResolveStatefulItemInput,
  ): Nullable<FixtureStatefulItem> | Promise<Nullable<FixtureStatefulItem>>;
  hubCreateApp(payload: HubCreateAppInput): Nullable<HubApp> | Promise<Nullable<HubApp>>;
  hubUpdateAppById(
    payload: HubUpdateAppByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<HubApp> | Promise<Nullable<HubApp>>;
  hubDeleteAppById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<HubApp> | Promise<Nullable<HubApp>>;
  hubToggleFavoriteApp(
    payload: HubToggleFavoriteAppInput,
  ): HubToggleFavoriteResult | Promise<HubToggleFavoriteResult>;
  hubSaveMyLaunchpadLayoutApp(
    payload: HubSaveMyLaunchpadLayoutInput,
  ): GraphQLBoolean | Promise<GraphQLBoolean>;
  iamCreateAccount(
    payload: IamCreateAccountInput,
  ): Nullable<IamAccount> | Promise<Nullable<IamAccount>>;
  iamUpdateAccountById(
    payload: IamUpdateAccountByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamAccount> | Promise<Nullable<IamAccount>>;
  iamDeleteAccountById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamAccount> | Promise<Nullable<IamAccount>>;
  iamUpdateMeAccount(payload: IamUpdateMeAccountInput): IamAccount | Promise<IamAccount>;
  iamChangePasswordMeAccount(
    currentPassword: string,
    newPassword: string,
  ): boolean | Promise<boolean>;
  iamAddMeMetaItems(payload: IamMeMetaItemsInput): JSON | Promise<JSON>;
  iamRemoveMeMetaItems(payload: IamMeMetaItemsInput): JSON | Promise<JSON>;
  iamEnrollTwoFactorMeAccount(): IamTwoFactorEnrollment | Promise<IamTwoFactorEnrollment>;
  iamActivateTwoFactorMeAccount(
    code: string,
  ): IamTwoFactorRecoveryCodes | Promise<IamTwoFactorRecoveryCodes>;
  iamDisableTwoFactorMeAccount(
    code?: Nullable<string>,
    recoveryCode?: Nullable<string>,
  ): boolean | Promise<boolean>;
  iamRegenerateTwoFactorRecoveryCodesMeAccount(
    code: string,
  ): IamTwoFactorRecoveryCodes | Promise<IamTwoFactorRecoveryCodes>;
  iamResetTwoFactorAccount(id: string): boolean | Promise<boolean>;
  iamCreateBoundedContext(
    payload: IamCreateBoundedContextInput,
  ): Nullable<IamBoundedContext> | Promise<Nullable<IamBoundedContext>>;
  iamUpdateBoundedContextById(
    payload: IamUpdateBoundedContextByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamBoundedContext> | Promise<Nullable<IamBoundedContext>>;
  iamDeleteBoundedContextById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamBoundedContext> | Promise<Nullable<IamBoundedContext>>;
  iamCreatePermissionsRoles(
    payload: Nullable<IamCreatePermissionRoleInput>[],
  ): boolean | Promise<boolean>;
  iamDeletePermissionsRoles(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamPermissionRole>[] | Promise<Nullable<IamPermissionRole>[]>;
  iamCreatePermission(
    payload: IamCreatePermissionInput,
  ): Nullable<IamPermission> | Promise<Nullable<IamPermission>>;
  iamUpdatePermissionById(
    payload: IamUpdatePermissionByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamPermission> | Promise<Nullable<IamPermission>>;
  iamDeletePermissionById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamPermission> | Promise<Nullable<IamPermission>>;
  iamCreateRole(payload: IamCreateRoleInput): Nullable<IamRole> | Promise<Nullable<IamRole>>;
  iamUpdateRoleById(
    payload: IamUpdateRoleByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamRole> | Promise<Nullable<IamRole>>;
  iamDeleteRoleById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamRole> | Promise<Nullable<IamRole>>;
  iamCreateTag(payload: IamCreateTagInput): Nullable<IamTag> | Promise<Nullable<IamTag>>;
  iamUpdateTagById(
    payload: IamUpdateTagByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamTag> | Promise<Nullable<IamTag>>;
  iamDeleteTagById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamTag> | Promise<Nullable<IamTag>>;
  iamCreateTenant(
    payload: IamCreateTenantInput,
  ): Nullable<IamTenant> | Promise<Nullable<IamTenant>>;
  iamUpdateTenantById(
    payload: IamUpdateTenantByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamTenant> | Promise<Nullable<IamTenant>>;
  iamDeleteTenantById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamTenant> | Promise<Nullable<IamTenant>>;
  iamDeleteUserById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<IamUser> | Promise<Nullable<IamUser>>;
  oAuthDeleteAccessTokenById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<OAuthAccessToken> | Promise<Nullable<OAuthAccessToken>>;
  oAuthCreateApplication(
    payload: OAuthCreateApplicationInput,
  ): Nullable<OAuthApplication> | Promise<Nullable<OAuthApplication>>;
  oAuthUpdateApplicationById(
    payload: OAuthUpdateApplicationByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<OAuthApplication> | Promise<Nullable<OAuthApplication>>;
  oAuthDeleteApplicationById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<OAuthApplication> | Promise<Nullable<OAuthApplication>>;
  oAuthDeleteAuthorizationCodeById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<OAuthAuthorizationCode> | Promise<Nullable<OAuthAuthorizationCode>>;
  oAuthCreateClient(
    payload: OAuthCreateClientInput,
  ): Nullable<OAuthClient> | Promise<Nullable<OAuthClient>>;
  oAuthUpdateClientById(
    payload: OAuthUpdateClientByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<OAuthClient> | Promise<Nullable<OAuthClient>>;
  oAuthDeleteClientById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<OAuthClient> | Promise<Nullable<OAuthClient>>;
  oAuthCreateImpersonateToken(
    payload: OAuthCreateImpersonateTokenInput,
  ): OAuthImpersonateTokens | Promise<OAuthImpersonateTokens>;
  oAuthDeleteRefreshTokenById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<OAuthRefreshToken> | Promise<Nullable<OAuthRefreshToken>>;
  oAuthCreateScope(
    payload: OAuthCreateScopeInput,
  ): Nullable<OAuthScope> | Promise<Nullable<OAuthScope>>;
  oAuthUpdateScopeById(
    payload: OAuthUpdateScopeByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<OAuthScope> | Promise<Nullable<OAuthScope>>;
  oAuthDeleteScopeById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<OAuthScope> | Promise<Nullable<OAuthScope>>;
  queueManagerRetryJob(queueName: string, jobId: string): boolean | Promise<boolean>;
  queueManagerRetryAllJobs(queueName: string): boolean | Promise<boolean>;
  queueManagerPromoteJob(queueName: string, jobId: string): boolean | Promise<boolean>;
  queueManagerPromoteAllJobs(queueName: string): boolean | Promise<boolean>;
  queueManagerPauseQueue(queueName: string): boolean | Promise<boolean>;
  queueManagerResumeQueue(queueName: string): boolean | Promise<boolean>;
  queueManagerAddJob(
    queueName: string,
    name: string,
    data: JSON,
    opts?: Nullable<JSON>,
  ): QueueManagerJobJson | Promise<QueueManagerJobJson>;
  queueManagerDuplicateJob(
    queueName: string,
    jobId: string,
    name: string,
    data: JSON,
    opts?: Nullable<JSON>,
  ): QueueManagerJobJson | Promise<QueueManagerJobJson>;
  queueManagerUpdateJobData(
    queueName: string,
    jobId: string,
    data: JSON,
  ): boolean | Promise<boolean>;
  queueManagerCleanQueue(
    queueName: string,
    status: string,
    graceMs: number,
  ): boolean | Promise<boolean>;
  queueManagerEmptyQueue(queueName: string): boolean | Promise<boolean>;
  queueManagerObliterateQueue(queueName: string): boolean | Promise<boolean>;
  reportingCreateReportCategory(
    payload: ReportingCreateReportCategoryInput,
  ): Nullable<ReportingReportCategory> | Promise<Nullable<ReportingReportCategory>>;
  reportingUpdateReportCategoryById(
    payload: ReportingUpdateReportCategoryByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ReportingReportCategory> | Promise<Nullable<ReportingReportCategory>>;
  reportingUpdateReportCategories(
    payload: ReportingUpdateReportCategoriesInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ReportingReportCategory>[] | Promise<Nullable<ReportingReportCategory>[]>;
  reportingDeleteReportCategoryById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ReportingReportCategory> | Promise<Nullable<ReportingReportCategory>>;
  reportingDeleteReportCategories(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ReportingReportCategory>[] | Promise<Nullable<ReportingReportCategory>[]>;
  reportingCreateReport(
    payload: ReportingCreateReportInput,
  ): Nullable<ReportingReport> | Promise<Nullable<ReportingReport>>;
  reportingUpdateReportById(
    payload: ReportingUpdateReportByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ReportingReport> | Promise<Nullable<ReportingReport>>;
  reportingUpdateReports(
    payload: ReportingUpdateReportsInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ReportingReport>[] | Promise<Nullable<ReportingReport>[]>;
  reportingDeleteReportById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ReportingReport> | Promise<Nullable<ReportingReport>>;
  reportingDeleteReports(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ReportingReport>[] | Promise<Nullable<ReportingReport>[]>;
  reportingExecuteReportReport(
    payload: ReportingExecuteReportInput,
  ): ReportingReportResult | Promise<ReportingReportResult>;
  reportingToggleReportFavoriteReport(
    payload: ReportingUpdateReportByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): boolean | Promise<boolean>;
  sapIntegrationCreateSapEventLog(
    payload: SapIntegrationCreateSapEventLogInput,
  ): Nullable<SapIntegrationSapEventLog> | Promise<Nullable<SapIntegrationSapEventLog>>;
  sapIntegrationUpdateSapEventLogs(
    payload: SapIntegrationUpdateSapEventLogsInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapEventLog>[] | Promise<Nullable<SapIntegrationSapEventLog>[]>;
  sapIntegrationUpsertSapEventLog(
    payload: SapIntegrationUpdateSapEventLogByIdInput,
  ): Nullable<SapIntegrationSapEventLog> | Promise<Nullable<SapIntegrationSapEventLog>>;
  sapIntegrationDeleteSapEventLogById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapEventLog> | Promise<Nullable<SapIntegrationSapEventLog>>;
  sapIntegrationDeleteSapEventLogs(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapEventLog>[] | Promise<Nullable<SapIntegrationSapEventLog>[]>;
  sapIntegrationCreateSapPullRecord(
    payload: SapIntegrationCreateSapPullRecordInput,
  ): Nullable<SapIntegrationSapPullRecord> | Promise<Nullable<SapIntegrationSapPullRecord>>;
  sapIntegrationCreateSapPullRecords(
    payload: Nullable<SapIntegrationCreateSapPullRecordInput>[],
  ): boolean | Promise<boolean>;
  sapIntegrationUpdateSapPullRecordById(
    payload: SapIntegrationUpdateSapPullRecordByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapPullRecord> | Promise<Nullable<SapIntegrationSapPullRecord>>;
  sapIntegrationUpdateSapPullRecords(
    payload: SapIntegrationUpdateSapPullRecordsInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapPullRecord>[] | Promise<Nullable<SapIntegrationSapPullRecord>[]>;
  sapIntegrationUpsertSapPullRecord(
    payload: SapIntegrationUpdateSapPullRecordByIdInput,
  ): Nullable<SapIntegrationSapPullRecord> | Promise<Nullable<SapIntegrationSapPullRecord>>;
  sapIntegrationDeleteSapPullRecordById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapPullRecord> | Promise<Nullable<SapIntegrationSapPullRecord>>;
  sapIntegrationDeleteSapPullRecords(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapPullRecord>[] | Promise<Nullable<SapIntegrationSapPullRecord>[]>;
  sapIntegrationCreateSapPullSource(
    payload: SapIntegrationCreateSapPullSourceInput,
  ): Nullable<SapIntegrationSapPullSource> | Promise<Nullable<SapIntegrationSapPullSource>>;
  sapIntegrationUpdateSapPullSourceById(
    payload: SapIntegrationUpdateSapPullSourceByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapPullSource> | Promise<Nullable<SapIntegrationSapPullSource>>;
  sapIntegrationUpdateSapPullSources(
    payload: SapIntegrationUpdateSapPullSourcesInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapPullSource>[] | Promise<Nullable<SapIntegrationSapPullSource>[]>;
  sapIntegrationUpsertSapPullSource(
    payload: SapIntegrationUpdateSapPullSourceByIdInput,
  ): Nullable<SapIntegrationSapPullSource> | Promise<Nullable<SapIntegrationSapPullSource>>;
  sapIntegrationDeleteSapPullSourceById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapPullSource> | Promise<Nullable<SapIntegrationSapPullSource>>;
  sapIntegrationDeleteSapPullSources(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapPullSource>[] | Promise<Nullable<SapIntegrationSapPullSource>[]>;
  sapIntegrationCreateSapSyncError(
    payload: SapIntegrationCreateSapSyncErrorInput,
  ): Nullable<SapIntegrationSapSyncError> | Promise<Nullable<SapIntegrationSapSyncError>>;
  sapIntegrationUpdateSapSyncErrors(
    payload: SapIntegrationUpdateSapSyncErrorsInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapSyncError>[] | Promise<Nullable<SapIntegrationSapSyncError>[]>;
  sapIntegrationUpsertSapSyncError(
    payload: SapIntegrationUpdateSapSyncErrorByIdInput,
  ): Nullable<SapIntegrationSapSyncError> | Promise<Nullable<SapIntegrationSapSyncError>>;
  sapIntegrationDeleteSapSyncErrorById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapSyncError> | Promise<Nullable<SapIntegrationSapSyncError>>;
  sapIntegrationDeleteSapSyncErrors(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapSyncError>[] | Promise<Nullable<SapIntegrationSapSyncError>[]>;
  sapIntegrationCreateSapSyncState(
    payload: SapIntegrationCreateSapSyncStateInput,
  ): Nullable<SapIntegrationSapSyncState> | Promise<Nullable<SapIntegrationSapSyncState>>;
  sapIntegrationUpdateSapSyncStateById(
    payload: SapIntegrationUpdateSapSyncStateByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapSyncState> | Promise<Nullable<SapIntegrationSapSyncState>>;
  sapIntegrationUpdateSapSyncStates(
    payload: SapIntegrationUpdateSapSyncStatesInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapSyncState>[] | Promise<Nullable<SapIntegrationSapSyncState>[]>;
  sapIntegrationUpsertSapSyncState(
    payload: SapIntegrationUpdateSapSyncStateByIdInput,
  ): Nullable<SapIntegrationSapSyncState> | Promise<Nullable<SapIntegrationSapSyncState>>;
  sapIntegrationDeleteSapSyncStateById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapSyncState> | Promise<Nullable<SapIntegrationSapSyncState>>;
  sapIntegrationDeleteSapSyncStates(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<SapIntegrationSapSyncState>[] | Promise<Nullable<SapIntegrationSapSyncState>[]>;
  storageAccountCopyFileManager(
    src: StorageAccountFileManagerFileInput,
    dest: StorageAccountFileManagerFileInput,
  ): Nullable<StorageAccountFileManagerFile> | Promise<Nullable<StorageAccountFileManagerFile>>;
  storageAccountUploadFileFileManager(
    file: StorageAccountFileManagerFileUploadedInput,
  ): Nullable<StorageAccountFileManagerFile> | Promise<Nullable<StorageAccountFileManagerFile>>;
  storageAccountUploadFilesFileManager(
    files: StorageAccountFileManagerFileUploadedInput[],
  ): Nullable<StorageAccountFileManagerFile>[] | Promise<Nullable<StorageAccountFileManagerFile>[]>;
  toolsStartAgentBatteryRun(
    payload: ToolsStartAgentBatteryRunInput,
    constraint?: Nullable<QueryStatementInput>,
  ): boolean | Promise<boolean>;
  toolsDeleteAgentCaseById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgentCase> | Promise<Nullable<ToolsAgentCase>>;
  toolsLoadAgentCase(payload: ToolsLoadAgentCaseInput): boolean | Promise<boolean>;
  toolsReviewAgentCorrection(
    payload: ToolsReviewAgentCorrectionInput,
    constraint?: Nullable<QueryStatementInput>,
  ): boolean | Promise<boolean>;
  toolsCheckStateAgentMajor(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): ToolsAgentMajor | Promise<ToolsAgentMajor>;
  toolsCreateDraftAgentVersion(
    payload: ToolsCreateDraftAgentVersionInput,
    constraint?: Nullable<QueryStatementInput>,
  ): ToolsAgentVersion | Promise<ToolsAgentVersion>;
  toolsUpdateDraftAgentVersion(
    payload: ToolsUpdateDraftAgentVersionInput,
    constraint?: Nullable<QueryStatementInput>,
  ): boolean | Promise<boolean>;
  toolsActivateAgentVersion(
    payload: ToolsActivateAgentVersionInput,
    constraint?: Nullable<QueryStatementInput>,
  ): boolean | Promise<boolean>;
  toolsDeleteDraftAgentVersion(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): boolean | Promise<boolean>;
  toolsImportAgentVersion(
    payload: ToolsImportAgentVersionInput,
  ): ToolsAgentVersion | Promise<ToolsAgentVersion>;
  toolsUpdateAgentById(
    payload: ToolsUpdateAgentByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAgent> | Promise<Nullable<ToolsAgent>>;
  toolsRateAssistantAnswerAssistantConversation(
    payload: ToolsRateAssistantAnswerInput,
  ): boolean | Promise<boolean>;
  toolsReportAssistantActionAssistantConversation(
    payload: ToolsReportAssistantActionInput,
  ): boolean | Promise<boolean>;
  toolsCreateAssistantCaseAssistantConversation(
    payload: ToolsCreateAssistantCaseInput,
  ): string | Promise<string>;
  toolsCreateAssistantUsagePolicy(
    payload: ToolsCreateAssistantUsagePolicyInput,
  ): Nullable<ToolsAssistantUsagePolicy> | Promise<Nullable<ToolsAssistantUsagePolicy>>;
  toolsCreateAssistantUsagePolicies(
    payload: Nullable<ToolsCreateAssistantUsagePolicyInput>[],
  ): boolean | Promise<boolean>;
  toolsUpdateAssistantUsagePolicyById(
    payload: ToolsUpdateAssistantUsagePolicyByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAssistantUsagePolicy> | Promise<Nullable<ToolsAssistantUsagePolicy>>;
  toolsUpdateAssistantUsagePolicies(
    payload: ToolsUpdateAssistantUsagePoliciesInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAssistantUsagePolicy>[] | Promise<Nullable<ToolsAssistantUsagePolicy>[]>;
  toolsDeleteAssistantUsagePolicyById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAssistantUsagePolicy> | Promise<Nullable<ToolsAssistantUsagePolicy>>;
  toolsDeleteAssistantUsagePolicies(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsAssistantUsagePolicy>[] | Promise<Nullable<ToolsAssistantUsagePolicy>[]>;
  toolsAskAssistantAssistantUsage(
    payload: ToolsAskAssistantInput,
  ): ToolsAssistantAnswer | Promise<ToolsAssistantAnswer>;
  toolsCreateCustomFieldDefinition(
    payload: ToolsCreateCustomFieldDefinitionInput,
  ): Nullable<ToolsCustomFieldDefinition> | Promise<Nullable<ToolsCustomFieldDefinition>>;
  toolsCreateCustomFieldDefinitions(
    payload: Nullable<ToolsCreateCustomFieldDefinitionInput>[],
  ): boolean | Promise<boolean>;
  toolsUpdateCustomFieldDefinitionById(
    payload: ToolsUpdateCustomFieldDefinitionByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldDefinition> | Promise<Nullable<ToolsCustomFieldDefinition>>;
  toolsDeleteCustomFieldDefinitionById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldDefinition> | Promise<Nullable<ToolsCustomFieldDefinition>>;
  toolsDeleteCustomFieldDefinitions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldDefinition>[] | Promise<Nullable<ToolsCustomFieldDefinition>[]>;
  toolsCreateCustomFieldEntity(
    payload: ToolsCreateCustomFieldEntityInput,
  ): Nullable<ToolsCustomFieldEntity> | Promise<Nullable<ToolsCustomFieldEntity>>;
  toolsCreateCustomFieldEntities(
    payload: Nullable<ToolsCreateCustomFieldEntityInput>[],
  ): boolean | Promise<boolean>;
  toolsUpdateCustomFieldEntityById(
    payload: ToolsUpdateCustomFieldEntityByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldEntity> | Promise<Nullable<ToolsCustomFieldEntity>>;
  toolsDeleteCustomFieldEntityById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldEntity> | Promise<Nullable<ToolsCustomFieldEntity>>;
  toolsDeleteCustomFieldEntities(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldEntity>[] | Promise<Nullable<ToolsCustomFieldEntity>[]>;
  toolsCreateCustomFieldGroup(
    payload: ToolsCreateCustomFieldGroupInput,
  ): Nullable<ToolsCustomFieldGroup> | Promise<Nullable<ToolsCustomFieldGroup>>;
  toolsCreateCustomFieldGroups(
    payload: Nullable<ToolsCreateCustomFieldGroupInput>[],
  ): boolean | Promise<boolean>;
  toolsUpdateCustomFieldGroupById(
    payload: ToolsUpdateCustomFieldGroupByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldGroup> | Promise<Nullable<ToolsCustomFieldGroup>>;
  toolsDeleteCustomFieldGroupById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldGroup> | Promise<Nullable<ToolsCustomFieldGroup>>;
  toolsDeleteCustomFieldGroups(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldGroup>[] | Promise<Nullable<ToolsCustomFieldGroup>[]>;
  toolsCreateCustomFieldOption(
    payload: ToolsCreateCustomFieldOptionInput,
  ): Nullable<ToolsCustomFieldOption> | Promise<Nullable<ToolsCustomFieldOption>>;
  toolsCreateCustomFieldOptions(
    payload: Nullable<ToolsCreateCustomFieldOptionInput>[],
  ): boolean | Promise<boolean>;
  toolsUpdateCustomFieldOptionById(
    payload: ToolsUpdateCustomFieldOptionByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldOption> | Promise<Nullable<ToolsCustomFieldOption>>;
  toolsDeleteCustomFieldOptionById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldOption> | Promise<Nullable<ToolsCustomFieldOption>>;
  toolsDeleteCustomFieldOptions(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsCustomFieldOption>[] | Promise<Nullable<ToolsCustomFieldOption>[]>;
  toolsCreateFileStorage(
    payload: ToolsCreateFileStorageInput,
  ): Nullable<ToolsFileStorage> | Promise<Nullable<ToolsFileStorage>>;
  toolsUpdateFileStorageById(
    payload: ToolsUpdateFileStorageByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsFileStorage> | Promise<Nullable<ToolsFileStorage>>;
  toolsDeleteFileStorageById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsFileStorage> | Promise<Nullable<ToolsFileStorage>>;
  toolsDeleteFileStorages(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsFileStorage>[] | Promise<Nullable<ToolsFileStorage>[]>;
  toolsTestConnectionFileStorage(
    payload: ToolsTestConnectionFileStorageInput,
    constraint?: Nullable<QueryStatementInput>,
  ): ToolsFileStorageConnectionTestResult | Promise<ToolsFileStorageConnectionTestResult>;
  toolsTestUnsavedConnectionFileStorage(
    payload: ToolsTestUnsavedConnectionFileStorageInput,
    constraint?: Nullable<QueryStatementInput>,
  ): ToolsFileStorageConnectionTestResult | Promise<ToolsFileStorageConnectionTestResult>;
  toolsCreateKeyValue(
    payload: ToolsCreateKeyValueInput,
  ): Nullable<ToolsKeyValue> | Promise<Nullable<ToolsKeyValue>>;
  toolsCreateKeyValues(payload: Nullable<ToolsCreateKeyValueInput>[]): boolean | Promise<boolean>;
  toolsUpdateKeyValueById(
    payload: ToolsUpdateKeyValueByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsKeyValue> | Promise<Nullable<ToolsKeyValue>>;
  toolsDeleteKeyValueById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsKeyValue> | Promise<Nullable<ToolsKeyValue>>;
  toolsDeleteKeyValues(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsKeyValue>[] | Promise<Nullable<ToolsKeyValue>[]>;
  toolsCreateMailbox(
    payload: ToolsCreateMailboxInput,
  ): Nullable<ToolsMailbox> | Promise<Nullable<ToolsMailbox>>;
  toolsUpdateMailboxById(
    payload: ToolsUpdateMailboxByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsMailbox> | Promise<Nullable<ToolsMailbox>>;
  toolsDeleteMailboxById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsMailbox> | Promise<Nullable<ToolsMailbox>>;
  toolsDeleteMailboxes(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsMailbox>[] | Promise<Nullable<ToolsMailbox>[]>;
  toolsTestInboundConnectionMailbox(
    payload: ToolsTestInboundConnectionMailboxInput,
    constraint?: Nullable<QueryStatementInput>,
  ): ToolsMailboxConnectionTestResult | Promise<ToolsMailboxConnectionTestResult>;
  toolsTestOutboundConnectionMailbox(
    payload: ToolsTestOutboundConnectionMailboxInput,
    constraint?: Nullable<QueryStatementInput>,
  ): ToolsMailboxConnectionTestResult | Promise<ToolsMailboxConnectionTestResult>;
  toolsTestUnsavedInboundConnectionMailbox(
    payload: ToolsTestUnsavedInboundConnectionMailboxInput,
    constraint?: Nullable<QueryStatementInput>,
  ): ToolsMailboxConnectionTestResult | Promise<ToolsMailboxConnectionTestResult>;
  toolsTestUnsavedOutboundConnectionMailbox(
    payload: ToolsTestUnsavedOutboundConnectionMailboxInput,
    constraint?: Nullable<QueryStatementInput>,
  ): ToolsMailboxConnectionTestResult | Promise<ToolsMailboxConnectionTestResult>;
  toolsUpdateMigrationById(
    payload: ToolsUpdateMigrationByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsMigration> | Promise<Nullable<ToolsMigration>>;
  toolsUpdateMigrations(
    payload: ToolsUpdateMigrationsInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsMigration>[] | Promise<Nullable<ToolsMigration>[]>;
  toolsDeleteMigrationById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsMigration> | Promise<Nullable<ToolsMigration>>;
  toolsDeleteMigrations(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsMigration>[] | Promise<Nullable<ToolsMigration>[]>;
  toolsUpScriptMigration(
    payload: ToolsUpdateMigrationByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): boolean | Promise<boolean>;
  toolsDownScriptMigration(
    payload: ToolsUpdateMigrationByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): boolean | Promise<boolean>;
  toolsRunScriptsMigration(
    payload: ToolsUpdateMigrationByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): boolean | Promise<boolean>;
  toolsUpdateProcedureById(
    payload: ToolsUpdateProcedureByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsProcedure> | Promise<Nullable<ToolsProcedure>>;
  toolsUpdateProcedures(
    payload: ToolsUpdateProceduresInput,
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsProcedure>[] | Promise<Nullable<ToolsProcedure>[]>;
  toolsDeleteProcedureById(
    id: string,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsProcedure> | Promise<Nullable<ToolsProcedure>>;
  toolsDeleteProcedures(
    query?: Nullable<QueryStatementInput>,
    constraint?: Nullable<QueryStatementInput>,
  ): Nullable<ToolsProcedure>[] | Promise<Nullable<ToolsProcedure>[]>;
  toolsUpScriptProcedure(
    payload: ToolsUpdateProcedureByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): boolean | Promise<boolean>;
  toolsDownScriptProcedure(
    payload: ToolsUpdateProcedureByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): boolean | Promise<boolean>;
  toolsCheckScriptProcedure(
    payload: ToolsUpdateProcedureByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): boolean | Promise<boolean>;
  toolsRunScriptsProcedure(
    payload: ToolsUpdateProcedureByIdInput,
    constraint?: Nullable<QueryStatementInput>,
  ): boolean | Promise<boolean>;
  toolsCreateOwnTableView(
    payload: ToolsCreateOwnTableViewInput,
  ): ToolsTableView | Promise<ToolsTableView>;
  toolsUpdateOwnTableView(
    payload: ToolsUpdateOwnTableViewInput,
  ): ToolsTableView | Promise<ToolsTableView>;
  toolsDeleteOwnTableView(id: string): boolean | Promise<boolean>;
  toolsSetActiveTableView(
    payload: ToolsSetActiveTableViewInput,
  ): ToolsTableView | Promise<ToolsTableView>;
  manualReportSearchNoClick(lang: string, query: string): boolean | Promise<boolean>;
}

export interface AutomationRulesEngineAction {
  id: string;
  rowId: GraphQLInt;
  ruleId: string;
  rule?: Nullable<AutomationRulesEngineRule>;
  actionTypeId: string;
  actionType?: Nullable<AutomationRulesEngineActionType>;
  parameters?: Nullable<JSON>;
  sort: GraphQLInt;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface AutomationRulesEngineCondition {
  id: string;
  rowId: GraphQLInt;
  ruleId: string;
  rule?: Nullable<AutomationRulesEngineRule>;
  fieldId: string;
  field?: Nullable<AutomationRulesEngineField>;
  operatorId: string;
  operator?: Nullable<AutomationRulesEngineOperator>;
  value?: Nullable<GraphQLString>;
  values?: Nullable<GraphQLString[]>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface AutomationRulesEngineDecision {
  id: string;
  rowId: GraphQLInt;
  entityId: string;
  entity?: Nullable<AutomationRulesEngineEntity>;
  itemId: string;
  accountId?: Nullable<string>;
  account?: Nullable<IamAccount>;
  contentHash: GraphQLString;
  stoppedAtRuleId?: Nullable<string>;
  facts: JSON;
  rules: JSON;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface AutomationRulesEngineDefinitionCell {
  id: string;
  rowId: GraphQLInt;
  definitionRowId: string;
  definitionRow?: Nullable<AutomationRulesEngineDefinitionRow>;
  columnId: string;
  column?: Nullable<AutomationRulesEngineDefinitionColumn>;
  value?: Nullable<GraphQLString>;
  values?: Nullable<GraphQLString[]>;
  parameters?: Nullable<JSON>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface AutomationRulesEngineDefinitionColumn {
  id: string;
  rowId: GraphQLInt;
  definitionId: string;
  definition?: Nullable<AutomationRulesEngineDefinition>;
  kind: AutomationRulesEngineDefinitionColumnKindEnum;
  sort: GraphQLInt;
  fieldId?: Nullable<string>;
  field?: Nullable<AutomationRulesEngineField>;
  operatorId?: Nullable<string>;
  operator?: Nullable<AutomationRulesEngineOperator>;
  actionTypeId?: Nullable<string>;
  actionType?: Nullable<AutomationRulesEngineActionType>;
  allowedValues?: Nullable<GraphQLString[]>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface AutomationRulesEngineDefinitionRow {
  id: string;
  rowId: GraphQLInt;
  definitionId: string;
  definition?: Nullable<AutomationRulesEngineDefinition>;
  sort: GraphQLInt;
  isActive: GraphQLBoolean;
  isStopsEvaluation: GraphQLBoolean;
  cells?: Nullable<Nullable<AutomationRulesEngineDefinitionCell>[]>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface AutomationRulesEngineDefinition {
  id: string;
  rowId: GraphQLInt;
  entityId: string;
  entity?: Nullable<AutomationRulesEngineEntity>;
  name: GraphQLString;
  description?: Nullable<GraphQLString>;
  sort: GraphQLInt;
  columns?: Nullable<Nullable<AutomationRulesEngineDefinitionColumn>[]>;
  rows?: Nullable<Nullable<AutomationRulesEngineDefinitionRow>[]>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface AutomationRulesEngineEntity {
  id: string;
  rowId: GraphQLInt;
  entityType: GraphQLString;
  label: GraphQLString;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface AutomationRulesEngineOption {
  code: GraphQLString;
  label: GraphQLString;
}

export interface AutomationRulesEngineField {
  id: string;
  rowId: GraphQLInt;
  entityId: string;
  entity?: Nullable<AutomationRulesEngineEntity>;
  code: GraphQLString;
  label: GraphQLString;
  valueType: AutomationRulesEngineFieldValueTypeEnum;
  isLine: GraphQLBoolean;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface AutomationRulesEngineOperator {
  id: string;
  rowId: GraphQLInt;
  code: GraphQLString;
  label: GraphQLString;
  valueKind: AutomationRulesEngineOperatorValueKindEnum;
  valueTypes: GraphQLString[];
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface AutomationRulesEngineRule {
  id: string;
  rowId: GraphQLInt;
  entityId: string;
  entity?: Nullable<AutomationRulesEngineEntity>;
  definitionId: string;
  definition?: Nullable<AutomationRulesEngineDefinition>;
  definitionRowId: string;
  definitionRow?: Nullable<AutomationRulesEngineDefinitionRow>;
  name: GraphQLString;
  priority: GraphQLInt;
  isActive: GraphQLBoolean;
  isStopsEvaluation: GraphQLBoolean;
  conditions?: Nullable<Nullable<AutomationRulesEngineCondition>[]>;
  actions?: Nullable<Nullable<AutomationRulesEngineAction>[]>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface AutomationStateMachineCategory {
  id: string;
  rowId: GraphQLInt;
  machineId: string;
  machine?: Nullable<AutomationStateMachineMachine>;
  code: GraphQLString;
  label: GraphQLString;
  sort?: Nullable<GraphQLInt>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface AutomationStateMachineHistory {
  id: string;
  rowId: GraphQLInt;
  machineId: string;
  machine?: Nullable<AutomationStateMachineMachine>;
  itemId: string;
  fromStateId?: Nullable<string>;
  fromState?: Nullable<AutomationStateMachineState>;
  toStateId: string;
  toState?: Nullable<AutomationStateMachineState>;
  accountId?: Nullable<string>;
  account?: Nullable<IamAccount>;
  isAutomatic: GraphQLBoolean;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface AutomationStateMachineMachine {
  id: string;
  rowId: GraphQLInt;
  entityType: GraphQLString;
  field: GraphQLString;
  label: GraphQLString;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface AutomationStateMachineState {
  id: string;
  rowId: GraphQLInt;
  machineId: string;
  machine?: Nullable<AutomationStateMachineMachine>;
  categoryId: string;
  category?: Nullable<AutomationStateMachineCategory>;
  code: GraphQLString;
  nameI18n: JSON;
  color?: Nullable<GraphQLString>;
  isInitial: GraphQLBoolean;
  isMinimum: GraphQLBoolean;
  sort?: Nullable<GraphQLInt>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
  translatedLocales?: Nullable<GraphQLString[]>;
}

export interface AutomationStateMachineTransitionRole {
  stateMachineTransitionId: string;
  stateMachineTransition?: Nullable<AutomationStateMachineTransition>;
  roleId: string;
  role?: Nullable<IamRole>;
}

export interface AutomationStateMachineTransition {
  id: string;
  rowId: GraphQLInt;
  machineId: string;
  machine?: Nullable<AutomationStateMachineMachine>;
  fromStateId: string;
  fromState?: Nullable<AutomationStateMachineState>;
  toStateId: string;
  toState?: Nullable<AutomationStateMachineState>;
  isAutomatic: GraphQLBoolean;
  roles?: Nullable<Nullable<IamRole>[]>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BusinessPartnerPortalBusinessPartnerLegalEntity {
  businessPartnerId: string;
  businessPartner?: Nullable<BusinessPartnerPortalBusinessPartner>;
  legalEntityId: string;
  legalEntity?: Nullable<BusinessPartnerPortalLegalEntity>;
}

export interface BusinessPartnerPortalBusinessPartner {
  id: string;
  tenantId: string;
  tenant?: Nullable<IamTenant>;
  rowId: GraphQLInt;
  externalId?: Nullable<GraphQLString>;
  type: GraphQLString[];
  tin?: Nullable<GraphQLString>;
  tinKeys?: Nullable<GraphQLString[]>;
  purchasesFiscalPositionId?: Nullable<string>;
  purchasesFiscalPosition?: Nullable<FiscalPosition>;
  email?: Nullable<GraphQLString>;
  website?: Nullable<GraphQLString>;
  phone?: Nullable<GraphQLString>;
  phoneCountryPrefix?: Nullable<GraphQLString>;
  phoneSanitized?: Nullable<GraphQLString>;
  contacts?: Nullable<Nullable<BusinessPartnerPortalPartnerContact>[]>;
  extractionFields?: Nullable<Nullable<BusinessPartnerPortalPartnerExtractionField>[]>;
  addresses?: Nullable<Nullable<BusinessPartnerPortalPartnerAddress>[]>;
  partnerPaymentMethods?: Nullable<Nullable<BusinessPartnerPortalPartnerPaymentMethod>[]>;
  legalEntities?: Nullable<Nullable<BusinessPartnerPortalLegalEntity>[]>;
  meta?: Nullable<JSON>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BusinessPartnerPortalExtractionField {
  id: string;
  rowId: GraphQLInt;
  scope: BusinessPartnerPortalExtractionFieldScopeEnum;
  code: GraphQLString;
  origin: BusinessPartnerPortalExtractionFieldOriginEnum;
  context?: Nullable<GraphQLString>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BusinessPartnerPortalExtractionTemplateField {
  id: string;
  rowId: GraphQLInt;
  extractionFieldId: string;
  extractionField?: Nullable<BusinessPartnerPortalExtractionField>;
  isRequired: GraphQLBoolean;
  context?: Nullable<GraphQLString>;
  admittedValues?: Nullable<GraphQLString[]>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BusinessPartnerPortalLegalEntityContact {
  id: string;
  rowId: GraphQLInt;
  legalEntityId: string;
  legalEntity?: Nullable<BusinessPartnerPortalLegalEntity>;
  name: GraphQLString;
  email: GraphQLString;
  langId?: Nullable<string>;
  lang?: Nullable<CommonLang>;
  notificationTypes?: Nullable<GraphQLString[]>;
  isActive: GraphQLBoolean;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BusinessPartnerPortalLegalEntityExtractionField {
  id: string;
  rowId: GraphQLInt;
  legalEntityId: string;
  legalEntity?: Nullable<BusinessPartnerPortalLegalEntity>;
  extractionFieldId: string;
  extractionField?: Nullable<BusinessPartnerPortalExtractionField>;
  isRequired: GraphQLBoolean;
  context?: Nullable<GraphQLString>;
  admittedValues?: Nullable<GraphQLString[]>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BusinessPartnerPortalTestArchiveConnectionResult {
  success: GraphQLBoolean;
  errorCode?: Nullable<GraphQLString>;
}

export interface BusinessPartnerPortalArchivingStatus {
  isEnabled: GraphQLBoolean;
}

export interface BusinessPartnerPortalTestMailboxConnectionResult {
  success: GraphQLBoolean;
  errorCode?: Nullable<GraphQLString>;
  createdFolders: GraphQLString[];
}

export interface BusinessPartnerPortalLegalEntity {
  id: string;
  rowId: GraphQLInt;
  code: GraphQLString;
  externalId?: Nullable<GraphQLString>;
  name: GraphQLString;
  legalName?: Nullable<GraphQLString>;
  tin: GraphQLString;
  registrationNumber?: Nullable<GraphQLString>;
  addressLine1?: Nullable<GraphQLString>;
  addressLine2?: Nullable<GraphQLString>;
  city?: Nullable<GraphQLString>;
  postalCode?: Nullable<GraphQLString>;
  countryId: string;
  country?: Nullable<CommonCountry>;
  administrativeAreaLevel1Id?: Nullable<string>;
  administrativeAreaLevel1?: Nullable<CommonAdministrativeAreaLevel1>;
  administrativeAreaLevel2Id?: Nullable<string>;
  administrativeAreaLevel2?: Nullable<CommonAdministrativeAreaLevel2>;
  administrativeAreaLevel3Id?: Nullable<string>;
  administrativeAreaLevel3?: Nullable<CommonAdministrativeAreaLevel3>;
  mailboxId?: Nullable<string>;
  mailbox?: Nullable<ToolsMailbox>;
  archiveFileStorageId?: Nullable<string>;
  archiveFileStorage?: Nullable<ToolsFileStorage>;
  sendWithUnmatchedTaxes: GraphQLBoolean;
  sendWithAmbiguousTaxes: GraphQLBoolean;
  rowAmountTolerance: GraphQLFloat;
  totalAmountTolerance: GraphQLFloat;
  isActive: GraphQLBoolean;
  businessPartners?: Nullable<Nullable<BusinessPartnerPortalBusinessPartner>[]>;
  meta?: Nullable<JSON>;
  contacts?: Nullable<Nullable<BusinessPartnerPortalLegalEntityContact>[]>;
  extractionFields?: Nullable<Nullable<BusinessPartnerPortalLegalEntityExtractionField>[]>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
  customFieldValues?: Nullable<Nullable<BusinessPartnerPortalLegalEntityCustomFieldValue>[]>;
}

export interface BusinessPartnerPortalLegalEntityCustomFieldValue {
  id: string;
  rowId: GraphQLInt;
  legalEntityId: string;
  definitionId: string;
  valueText?: Nullable<GraphQLString>;
  valueNumber?: Nullable<GraphQLFloat>;
  valueDate?: Nullable<GraphQLISODateTime>;
  valueBoolean?: Nullable<GraphQLBoolean>;
  valueOptionId?: Nullable<string>;
  valueOptionIds?: Nullable<string[]>;
  valueEncrypted?: Nullable<GraphQLString>;
  createdAt?: Nullable<GraphQLTimestamp>;
  updatedAt?: Nullable<GraphQLTimestamp>;
}

export interface BusinessPartnerPortalPartnerAddress {
  id: string;
  rowId: GraphQLInt;
  externalId?: Nullable<GraphQLString>;
  tenantId: string;
  tenant?: Nullable<IamTenant>;
  businessPartnerId: string;
  businessPartner?: Nullable<BusinessPartnerPortalBusinessPartner>;
  type: BusinessPartnerPortalPartnerAddressTypeEnum;
  label?: Nullable<GraphQLString>;
  addressLine1: GraphQLString;
  addressLine2?: Nullable<GraphQLString>;
  city: GraphQLString;
  postalCode?: Nullable<GraphQLString>;
  countryId: string;
  country?: Nullable<CommonCountry>;
  administrativeAreaLevel1Id?: Nullable<string>;
  administrativeAreaLevel1?: Nullable<CommonAdministrativeAreaLevel1>;
  administrativeAreaLevel2Id?: Nullable<string>;
  administrativeAreaLevel2?: Nullable<CommonAdministrativeAreaLevel2>;
  administrativeAreaLevel3Id?: Nullable<string>;
  administrativeAreaLevel3?: Nullable<CommonAdministrativeAreaLevel3>;
  latitude?: Nullable<GraphQLFloat>;
  longitude?: Nullable<GraphQLFloat>;
  isPrimary: GraphQLBoolean;
  isActive: GraphQLBoolean;
  notes?: Nullable<GraphQLString>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BusinessPartnerPortalPartnerContact {
  id: string;
  rowId: GraphQLInt;
  tenantId: string;
  tenant?: Nullable<IamTenant>;
  businessPartnerId: string;
  businessPartner?: Nullable<BusinessPartnerPortalBusinessPartner>;
  firstName: GraphQLString;
  lastName: GraphQLString;
  position?: Nullable<GraphQLString>;
  department?: Nullable<GraphQLString>;
  email: GraphQLString;
  phone?: Nullable<GraphQLString>;
  phoneCountryPrefix?: Nullable<GraphQLString>;
  phoneSanitized?: Nullable<GraphQLString>;
  mobile?: Nullable<GraphQLString>;
  mobileCountryPrefix?: Nullable<GraphQLString>;
  mobileSanitized?: Nullable<GraphQLString>;
  isPrincipal: GraphQLBoolean;
  isActive: GraphQLBoolean;
  isUser: GraphQLBoolean;
  accountId?: Nullable<string>;
  account?: Nullable<IamAccount>;
  notes?: Nullable<GraphQLString>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BusinessPartnerPortalPartnerExtractionField {
  id: string;
  rowId: GraphQLInt;
  businessPartnerId: string;
  businessPartner?: Nullable<BusinessPartnerPortalBusinessPartner>;
  extractionFieldId: string;
  extractionField?: Nullable<BusinessPartnerPortalExtractionField>;
  isRequired: GraphQLBoolean;
  context?: Nullable<GraphQLString>;
  admittedValues?: Nullable<GraphQLString[]>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BusinessPartnerPortalPartnerPaymentMethod {
  id: string;
  rowId: GraphQLInt;
  businessPartnerId: string;
  businessPartner?: Nullable<BusinessPartnerPortalBusinessPartner>;
  paymentMethodId: string;
  paymentMethod?: Nullable<BusinessPartnerPortalPaymentMethod>;
  label?: Nullable<GraphQLString>;
  accountNumber?: Nullable<GraphQLString>;
  accountHolderName?: Nullable<GraphQLString>;
  bankName?: Nullable<GraphQLString>;
  routingNumber?: Nullable<GraphQLString>;
  iban?: Nullable<GraphQLString>;
  swiftCode?: Nullable<GraphQLString>;
  currencyCode?: Nullable<GraphQLString>;
  expirationDate?: Nullable<GraphQLISODateTime>;
  isPrimary: GraphQLBoolean;
  isActive: GraphQLBoolean;
  notes?: Nullable<GraphQLString>;
  lastUsedAt?: Nullable<GraphQLISODateTime>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BusinessPartnerPortalPaymentMethod {
  id: string;
  rowId: GraphQLInt;
  externalId?: Nullable<GraphQLString>;
  code?: Nullable<GraphQLString>;
  name: GraphQLString;
  description?: Nullable<GraphQLString>;
  type: BusinessPartnerPortalPaymentMethodTypeEnum;
  direction: BusinessPartnerPortalPaymentMethodDirectionEnum;
  isAccountNumberRequired: GraphQLBoolean;
  isRoutingInfoRequired: GraphQLBoolean;
  isRecurringSupported: GraphQLBoolean;
  sort?: Nullable<GraphQLInt>;
  isActive: GraphQLBoolean;
  meta?: Nullable<JSON>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BusinessPartnerPortalPurchaseInvoiceHeader {
  id: string;
  rowId: GraphQLInt;
  invoiceNumber: GraphQLString;
  supplierInvoiceNumber?: Nullable<GraphQLString>;
  originalSupplierInvoiceNumber?: Nullable<GraphQLString>;
  externalId?: Nullable<GraphQLString>;
  businessPartnerId?: Nullable<string>;
  businessPartner?: Nullable<BusinessPartnerPortalBusinessPartner>;
  legalEntityId?: Nullable<string>;
  legalEntity?: Nullable<BusinessPartnerPortalLegalEntity>;
  fiscalPositionId?: Nullable<string>;
  fiscalPosition?: Nullable<FiscalPosition>;
  supplierLegalName?: Nullable<GraphQLString>;
  supplierTin?: Nullable<GraphQLString>;
  supplierAddressLine1?: Nullable<GraphQLString>;
  supplierAddressLine2?: Nullable<GraphQLString>;
  supplierCity?: Nullable<GraphQLString>;
  supplierPostalCode?: Nullable<GraphQLString>;
  supplierProvince?: Nullable<GraphQLString>;
  supplierCountryCode?: Nullable<GraphQLString>;
  legalEntityLegalName?: Nullable<GraphQLString>;
  legalEntityTin?: Nullable<GraphQLString>;
  invoiceDate?: Nullable<GraphQLISODateTime>;
  registrationDate?: Nullable<GraphQLISODateTime>;
  receivedDate?: Nullable<GraphQLISODateTime>;
  dueDate?: Nullable<GraphQLISODateTime>;
  stateId: string;
  state?: Nullable<AutomationStateMachineState>;
  erpStatusId?: Nullable<string>;
  erpStatus?: Nullable<AutomationStateMachineState>;
  isDuplicateForced: GraphQLBoolean;
  isDoubtResolved: GraphQLBoolean;
  issues: GraphQLString[];
  stepTwoDiscrepancies: JSON;
  subtotal: GraphQLFloat;
  taxAmount: GraphQLFloat;
  hasManualTaxAmounts: GraphQLBoolean;
  totalAmount: GraphQLFloat;
  paidAmount: GraphQLFloat;
  currencyCode?: Nullable<GraphQLString>;
  paymentMethodLabel?: Nullable<GraphQLString>;
  paymentMethodId?: Nullable<string>;
  paymentMethod?: Nullable<BusinessPartnerPortalPaymentMethod>;
  paymentTermDays?: Nullable<GraphQLInt>;
  notes?: Nullable<GraphQLString>;
  approvalNotes?: Nullable<GraphQLString>;
  positions?: Nullable<Nullable<BusinessPartnerPortalPurchaseInvoicePosition>[]>;
  taxBreakdowns?: Nullable<Nullable<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown>[]>;
  traces?: Nullable<Nullable<BusinessPartnerPortalPurchaseInvoiceTrace>[]>;
  stateHistories?: Nullable<Nullable<AutomationStateMachineHistory>[]>;
  decisions?: Nullable<Nullable<AutomationRulesEngineDecision>[]>;
  supplierDocument?: Nullable<BusinessPartnerPortalSupplierDocument>;
  extractedData?: Nullable<JSON>;
  meta?: Nullable<JSON>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
  customFieldValues?: Nullable<
    Nullable<BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValue>[]
  >;
}

export interface BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValue {
  id: string;
  rowId: GraphQLInt;
  purchaseInvoiceHeaderId: string;
  definitionId: string;
  valueText?: Nullable<GraphQLString>;
  valueNumber?: Nullable<GraphQLFloat>;
  valueDate?: Nullable<GraphQLISODateTime>;
  valueBoolean?: Nullable<GraphQLBoolean>;
  valueOptionId?: Nullable<string>;
  valueOptionIds?: Nullable<string[]>;
  valueEncrypted?: Nullable<GraphQLString>;
  createdAt?: Nullable<GraphQLTimestamp>;
  updatedAt?: Nullable<GraphQLTimestamp>;
}

export interface BusinessPartnerPortalPurchaseInvoiceHeaderPreviewPositionTax {
  id: string;
  taxId?: Nullable<string>;
  label?: Nullable<GraphQLString>;
  percentage?: Nullable<GraphQLFloat>;
  amount: GraphQLFloat;
}

export interface BusinessPartnerPortalPurchaseInvoiceHeaderPreviewPosition {
  id: string;
  quantity: GraphQLFloat;
  unitPrice: GraphQLFloat;
  subtotal: GraphQLFloat;
  discountPercent: GraphQLFloat;
  discountAmount: GraphQLFloat;
  positionTotal: GraphQLFloat;
  taxes: BusinessPartnerPortalPurchaseInvoiceHeaderPreviewPositionTax[];
}

export interface BusinessPartnerPortalPurchaseInvoiceHeaderPreviewTaxBreakdown {
  key: GraphQLString;
  taxId?: Nullable<string>;
  label?: Nullable<GraphQLString>;
  percentage?: Nullable<GraphQLFloat>;
  base: GraphQLFloat;
  amount: GraphQLFloat;
}

export interface BusinessPartnerPortalPurchaseInvoiceHeaderPreviewUnassignedReadTaxBreakdown {
  label?: Nullable<GraphQLString>;
  percentage?: Nullable<GraphQLFloat>;
  base?: Nullable<GraphQLFloat>;
  amount?: Nullable<GraphQLFloat>;
}

export interface BusinessPartnerPortalPurchaseInvoiceHeaderPreviewWarning {
  code: BusinessPartnerPortalPurchaseInvoiceReviewWarningCodeEnum;
  rowKind?: Nullable<GraphQLString>;
  rowId?: Nullable<string>;
  detail?: Nullable<JSON>;
}

export interface BusinessPartnerPortalPurchaseInvoiceHeaderPreviewTinVerdict {
  verdict: BusinessPartnerPortalPurchaseInvoiceHeaderPreviewTinVerdictEnum;
  readTin?: Nullable<GraphQLString>;
  masterTin?: Nullable<GraphQLString>;
}

export interface BusinessPartnerPortalPurchaseInvoiceHeaderPreviewLegalEntityTinVerdict {
  verdict: BusinessPartnerPortalPurchaseInvoiceHeaderPreviewLegalEntityTinVerdictEnum;
  readTin?: Nullable<GraphQLString>;
  masterTin?: Nullable<GraphQLString>;
}

export interface BusinessPartnerPortalPurchaseInvoiceHeaderPreview {
  positions: BusinessPartnerPortalPurchaseInvoiceHeaderPreviewPosition[];
  taxBreakdowns: BusinessPartnerPortalPurchaseInvoiceHeaderPreviewTaxBreakdown[];
  subtotal: GraphQLFloat;
  taxAmount: GraphQLFloat;
  totalAmount: GraphQLFloat;
  unassignedReadTaxBreakdowns: BusinessPartnerPortalPurchaseInvoiceHeaderPreviewUnassignedReadTaxBreakdown[];
  warnings: BusinessPartnerPortalPurchaseInvoiceHeaderPreviewWarning[];
  supplierTin: BusinessPartnerPortalPurchaseInvoiceHeaderPreviewTinVerdict;
  legalEntityTin: BusinessPartnerPortalPurchaseInvoiceHeaderPreviewLegalEntityTinVerdict;
}

export interface BusinessPartnerPortalPurchaseInvoicePositionTax {
  id: string;
  rowId: GraphQLInt;
  purchaseInvoicePositionId: string;
  purchaseInvoicePosition?: Nullable<BusinessPartnerPortalPurchaseInvoicePosition>;
  taxId?: Nullable<string>;
  tax?: Nullable<FiscalTax>;
  label?: Nullable<GraphQLString>;
  percentage?: Nullable<GraphQLFloat>;
  amount?: Nullable<GraphQLFloat>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
}

export interface BusinessPartnerPortalPurchaseInvoicePosition {
  id: string;
  rowId: GraphQLInt;
  purchaseInvoiceHeaderId: string;
  purchaseInvoiceHeader?: Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>;
  positionNumber: GraphQLInt;
  description: GraphQLString;
  productCode?: Nullable<GraphQLString>;
  quantity: GraphQLFloat;
  unitPrice: GraphQLFloat;
  discountPercent: GraphQLFloat;
  discountAmount: GraphQLFloat;
  subtotal: GraphQLFloat;
  positionTotal: GraphQLFloat;
  expenseCategory?: Nullable<GraphQLString>;
  notes?: Nullable<GraphQLString>;
  taxes?: Nullable<Nullable<BusinessPartnerPortalPurchaseInvoicePositionTax>[]>;
  meta?: Nullable<JSON>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
  customFieldValues?: Nullable<
    Nullable<BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValue>[]
  >;
}

export interface BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValue {
  id: string;
  rowId: GraphQLInt;
  purchaseInvoicePositionId: string;
  definitionId: string;
  valueText?: Nullable<GraphQLString>;
  valueNumber?: Nullable<GraphQLFloat>;
  valueDate?: Nullable<GraphQLISODateTime>;
  valueBoolean?: Nullable<GraphQLBoolean>;
  valueOptionId?: Nullable<string>;
  valueOptionIds?: Nullable<string[]>;
  valueEncrypted?: Nullable<GraphQLString>;
  createdAt?: Nullable<GraphQLTimestamp>;
  updatedAt?: Nullable<GraphQLTimestamp>;
}

export interface BusinessPartnerPortalPurchaseInvoiceTaxBreakdown {
  id: string;
  rowId: GraphQLInt;
  purchaseInvoiceHeaderId: string;
  purchaseInvoiceHeader?: Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>;
  taxId?: Nullable<string>;
  tax?: Nullable<FiscalTax>;
  label?: Nullable<GraphQLString>;
  percentage?: Nullable<GraphQLFloat>;
  base?: Nullable<GraphQLFloat>;
  amount?: Nullable<GraphQLFloat>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
}

export interface BusinessPartnerPortalPurchaseInvoiceTrace {
  id: string;
  rowId: GraphQLInt;
  purchaseInvoiceHeaderId: string;
  purchaseInvoiceHeader?: Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>;
  eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum;
  accountId?: Nullable<string>;
  account?: Nullable<IamAccount>;
  detail: JSON;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BusinessPartnerPortalSupplierDocument {
  id: string;
  rowId: GraphQLInt;
  tenantId?: Nullable<string>;
  tenant?: Nullable<IamTenant>;
  businessPartnerId?: Nullable<string>;
  businessPartner?: Nullable<BusinessPartnerPortalBusinessPartner>;
  legalEntityId?: Nullable<string>;
  legalEntity?: Nullable<BusinessPartnerPortalLegalEntity>;
  receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
  documentNumber?: Nullable<GraphQLString>;
  documentType?: Nullable<BusinessPartnerPortalSupplierDocumentDocumentTypeEnum>;
  status: BusinessPartnerPortalSupplierDocumentStatusEnum;
  classification?: Nullable<BusinessPartnerPortalSupplierDocumentClassificationEnum>;
  file?: Nullable<JSON>;
  fileHash?: Nullable<GraphQLString>;
  supplierInvoiceNumber?: Nullable<GraphQLString>;
  supplierInvoiceDate?: Nullable<GraphQLISODateTime>;
  supplierInvoiceAmount?: Nullable<GraphQLFloat>;
  currencyCode?: Nullable<GraphQLString>;
  externalDocumentId?: Nullable<GraphQLString>;
  externalCompanyCode?: Nullable<GraphQLString>;
  externalProcessingStatus?: Nullable<GraphQLString>;
  purchaseInvoiceHeaderId?: Nullable<string>;
  purchaseInvoiceHeader?: Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>;
  ocrData?: Nullable<JSON>;
  sentForProcessingAt?: Nullable<GraphQLISODateTime>;
  processedAt?: Nullable<GraphQLISODateTime>;
  linkedAt?: Nullable<GraphQLISODateTime>;
  errorCode?: Nullable<GraphQLString>;
  errorMessage?: Nullable<GraphQLString>;
  retryCount: GraphQLInt;
  lastRetryAt?: Nullable<GraphQLISODateTime>;
  notes?: Nullable<GraphQLString>;
  supplierNotes?: Nullable<GraphQLString>;
  rejectionNotes?: Nullable<GraphQLString>;
  isArchived: GraphQLBoolean;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface CommonAdministrativeAreaLevel1 {
  id: string;
  rowId: GraphQLInt;
  countryId: string;
  country?: Nullable<CommonCountry>;
  code: GraphQLString;
  externalId?: Nullable<GraphQLString>;
  name: GraphQLString;
  slug: GraphQLString;
  latitude?: Nullable<GraphQLFloat>;
  longitude?: Nullable<GraphQLFloat>;
  zoom?: Nullable<GraphQLInt>;
  mapType?: Nullable<CommonAdministrativeAreaLevel1MapTypeEnum>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface CommonAdministrativeAreaLevel2 {
  id: string;
  rowId: GraphQLInt;
  countryId: string;
  country?: Nullable<CommonCountry>;
  administrativeAreaLevel1Id: string;
  administrativeAreaLevel1?: Nullable<CommonAdministrativeAreaLevel1>;
  code: GraphQLString;
  externalId?: Nullable<GraphQLString>;
  name: GraphQLString;
  slug: GraphQLString;
  latitude?: Nullable<GraphQLFloat>;
  longitude?: Nullable<GraphQLFloat>;
  zoom?: Nullable<GraphQLInt>;
  mapType?: Nullable<CommonAdministrativeAreaLevel2MapTypeEnum>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface CommonAdministrativeAreaLevel3 {
  id: string;
  rowId: GraphQLInt;
  countryId: string;
  country?: Nullable<CommonCountry>;
  administrativeAreaLevel1Id: string;
  administrativeAreaLevel1?: Nullable<CommonAdministrativeAreaLevel1>;
  administrativeAreaLevel2Id: string;
  administrativeAreaLevel2?: Nullable<CommonAdministrativeAreaLevel2>;
  code: GraphQLString;
  externalId?: Nullable<GraphQLString>;
  name: GraphQLString;
  slug: GraphQLString;
  latitude?: Nullable<GraphQLFloat>;
  longitude?: Nullable<GraphQLFloat>;
  zoom?: Nullable<GraphQLInt>;
  mapType?: Nullable<CommonAdministrativeAreaLevel3MapTypeEnum>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface CommonCountry {
  id: string;
  rowId: GraphQLInt;
  iso3166Alpha2: GraphQLString;
  iso3166Alpha3: GraphQLString;
  iso3166Numeric: GraphQLString;
  externalId?: Nullable<GraphQLString>;
  prefix?: Nullable<GraphQLString>;
  image?: Nullable<GraphQLString>;
  sort?: Nullable<GraphQLInt>;
  administrativeAreas?: Nullable<JSON>;
  latitude?: Nullable<GraphQLFloat>;
  longitude?: Nullable<GraphQLFloat>;
  zoom?: Nullable<GraphQLInt>;
  mapType?: Nullable<CommonCountryMapTypeEnum>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
  name?: Nullable<GraphQLString>;
  slug?: Nullable<GraphQLString>;
  administrativeAreaLevel1?: Nullable<GraphQLString>;
  administrativeAreaLevel2?: Nullable<GraphQLString>;
  administrativeAreaLevel3?: Nullable<GraphQLString>;
  translatedLocales?: Nullable<GraphQLString[]>;
}

export interface CommonLang {
  id: string;
  rowId: GraphQLInt;
  name: GraphQLString;
  image?: Nullable<GraphQLString>;
  iso6392: GraphQLString;
  iso6393: GraphQLString;
  ietf: GraphQLString;
  externalId?: Nullable<GraphQLString>;
  dir: CommonLangDirEnum;
  sort?: Nullable<GraphQLInt>;
  isActive: GraphQLBoolean;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface DashboardLayoutItem {
  id: string;
  rowId: GraphQLInt;
  layoutId: string;
  layout?: Nullable<DashboardLayout>;
  widgetId: GraphQLString;
  x: GraphQLInt;
  y: GraphQLInt;
  cols: GraphQLInt;
  rows: GraphQLInt;
  sort?: Nullable<GraphQLInt>;
  config?: Nullable<JSON>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface DashboardLayout {
  id: string;
  rowId: GraphQLInt;
  accountId?: Nullable<string>;
  account?: Nullable<IamAccount>;
  roleId?: Nullable<string>;
  role?: Nullable<IamRole>;
  name?: Nullable<GraphQLString>;
  items?: Nullable<Nullable<DashboardLayoutItem>[]>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface FiscalPosition {
  id: string;
  rowId: GraphQLInt;
  code: GraphQLString;
  name: GraphQLString;
  description?: Nullable<GraphQLString>;
  isActive: GraphQLBoolean;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface FiscalTaxGroup {
  id: string;
  rowId: GraphQLInt;
  code: GraphQLString;
  name: GraphQLString;
  isActive: GraphQLBoolean;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface FiscalTaxPosition {
  taxId: string;
  tax?: Nullable<FiscalTax>;
  positionId: string;
  position?: Nullable<FiscalPosition>;
}

export interface FiscalTax {
  id: string;
  rowId: GraphQLInt;
  externalId?: Nullable<GraphQLString>;
  code: GraphQLString;
  name: GraphQLString;
  percentage: GraphQLFloat;
  taxGroupId: string;
  taxGroup?: Nullable<FiscalTaxGroup>;
  category: FiscalTaxCategoryEnum;
  scope: FiscalTaxScopeEnum;
  countryId: string;
  country?: Nullable<CommonCountry>;
  administrativeAreaLevel1Id?: Nullable<string>;
  administrativeAreaLevel1?: Nullable<CommonAdministrativeAreaLevel1>;
  positions?: Nullable<Nullable<FiscalPosition>[]>;
  isActive: GraphQLBoolean;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface FixtureCustomFieldChild {
  id: string;
  rowId: GraphQLInt;
  parentId: string;
  parent?: Nullable<FixtureCustomFieldParent>;
  code: GraphQLString;
  name: GraphQLString;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
  customFieldValues?: Nullable<Nullable<FixtureCustomFieldChildCustomFieldValue>[]>;
}

export interface FixtureCustomFieldChildCustomFieldValue {
  id: string;
  rowId: GraphQLInt;
  customFieldChildId: string;
  definitionId: string;
  valueText?: Nullable<GraphQLString>;
  valueNumber?: Nullable<GraphQLFloat>;
  valueDate?: Nullable<GraphQLISODateTime>;
  valueBoolean?: Nullable<GraphQLBoolean>;
  valueOptionId?: Nullable<string>;
  valueOptionIds?: Nullable<string[]>;
  valueEncrypted?: Nullable<GraphQLString>;
  createdAt?: Nullable<GraphQLTimestamp>;
  updatedAt?: Nullable<GraphQLTimestamp>;
}

export interface FixtureCustomFieldParent {
  id: string;
  rowId: GraphQLInt;
  code: GraphQLString;
  name?: Nullable<GraphQLString>;
  children?: Nullable<Nullable<FixtureCustomFieldChild>[]>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
  translatedLocales?: Nullable<GraphQLString[]>;
  customFieldValues?: Nullable<Nullable<FixtureCustomFieldParentCustomFieldValue>[]>;
}

export interface FixtureCustomFieldParentCustomFieldValue {
  id: string;
  rowId: GraphQLInt;
  customFieldParentId: string;
  definitionId: string;
  valueText?: Nullable<GraphQLString>;
  valueNumber?: Nullable<GraphQLFloat>;
  valueDate?: Nullable<GraphQLISODateTime>;
  valueBoolean?: Nullable<GraphQLBoolean>;
  valueOptionId?: Nullable<string>;
  valueOptionIds?: Nullable<string[]>;
  valueEncrypted?: Nullable<GraphQLString>;
  createdAt?: Nullable<GraphQLTimestamp>;
  updatedAt?: Nullable<GraphQLTimestamp>;
}

export interface FixtureLargeCatalogItem {
  id: string;
  rowId: GraphQLInt;
  code: GraphQLString;
  name: GraphQLString;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface FixtureRelationHostDialogAsyncMultipleItem {
  relationHostDialogId: string;
  relationHostDialog?: Nullable<FixtureRelationHostDialog>;
  asyncMultipleItemId: string;
  asyncMultipleItem?: Nullable<FixtureLargeCatalogItem>;
}

export interface FixtureRelationHostDialogMultipleSearchItem {
  relationHostDialogId: string;
  relationHostDialog?: Nullable<FixtureRelationHostDialog>;
  multipleSearchItemId: string;
  multipleSearchItem?: Nullable<FixtureLargeCatalogItem>;
}

export interface FixtureRelationHostDialogMultipleSelectItem {
  relationHostDialogId: string;
  relationHostDialog?: Nullable<FixtureRelationHostDialog>;
  multipleSelectItemId: string;
  multipleSelectItem?: Nullable<FixtureSmallCatalogItem>;
}

export interface FixtureRelationHostDialog {
  id: string;
  rowId: GraphQLInt;
  code: GraphQLString;
  selectItemId?: Nullable<string>;
  selectItem?: Nullable<FixtureSmallCatalogItem>;
  searchItemId?: Nullable<string>;
  searchItem?: Nullable<FixtureLargeCatalogItem>;
  asyncItemId?: Nullable<string>;
  asyncItem?: Nullable<FixtureLargeCatalogItem>;
  gridItemId?: Nullable<string>;
  gridItem?: Nullable<FixtureLargeCatalogItem>;
  multipleSelectItems?: Nullable<Nullable<FixtureSmallCatalogItem>[]>;
  multipleSearchItems?: Nullable<Nullable<FixtureLargeCatalogItem>[]>;
  asyncMultipleItems?: Nullable<Nullable<FixtureLargeCatalogItem>[]>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface FixtureRelationHostViewAsyncMultipleItem {
  relationHostViewId: string;
  relationHostView?: Nullable<FixtureRelationHostView>;
  asyncMultipleItemId: string;
  asyncMultipleItem?: Nullable<FixtureLargeCatalogItem>;
}

export interface FixtureRelationHostViewGridMultipleItem {
  relationHostViewId: string;
  relationHostView?: Nullable<FixtureRelationHostView>;
  gridMultipleItemId: string;
  gridMultipleItem?: Nullable<FixtureLargeCatalogItem>;
}

export interface FixtureRelationHostViewMultipleSearchItem {
  relationHostViewId: string;
  relationHostView?: Nullable<FixtureRelationHostView>;
  multipleSearchItemId: string;
  multipleSearchItem?: Nullable<FixtureLargeCatalogItem>;
}

export interface FixtureRelationHostViewMultipleSelectItem {
  relationHostViewId: string;
  relationHostView?: Nullable<FixtureRelationHostView>;
  multipleSelectItemId: string;
  multipleSelectItem?: Nullable<FixtureSmallCatalogItem>;
}

export interface FixtureRelationHostView {
  id: string;
  rowId: GraphQLInt;
  code: GraphQLString;
  selectItemId?: Nullable<string>;
  selectItem?: Nullable<FixtureSmallCatalogItem>;
  searchItemId?: Nullable<string>;
  searchItem?: Nullable<FixtureLargeCatalogItem>;
  asyncItemId?: Nullable<string>;
  asyncItem?: Nullable<FixtureLargeCatalogItem>;
  gridItemId?: Nullable<string>;
  gridItem?: Nullable<FixtureLargeCatalogItem>;
  multipleSelectItems?: Nullable<Nullable<FixtureSmallCatalogItem>[]>;
  multipleSearchItems?: Nullable<Nullable<FixtureLargeCatalogItem>[]>;
  asyncMultipleItems?: Nullable<Nullable<FixtureLargeCatalogItem>[]>;
  gridMultipleItems?: Nullable<Nullable<FixtureLargeCatalogItem>[]>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface FixtureSmallCatalogItem {
  id: string;
  rowId: GraphQLInt;
  code: GraphQLString;
  name: GraphQLString;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface FixtureStatefulItem {
  id: string;
  rowId: GraphQLInt;
  code: GraphQLString;
  channel?: Nullable<GraphQLString>;
  stateId: string;
  state?: Nullable<AutomationStateMachineState>;
  quantity?: Nullable<GraphQLInt>;
  photo?: Nullable<JSON>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface HubAppAccount {
  appId: string;
  app?: Nullable<HubApp>;
  accountId: string;
  account?: Nullable<IamAccount>;
  isFavorite: GraphQLBoolean;
  x?: Nullable<GraphQLInt>;
  y?: Nullable<GraphQLInt>;
}

export interface HubApp {
  id: string;
  rowId: GraphQLInt;
  code: GraphQLString;
  name: GraphQLString;
  description?: Nullable<GraphQLString>;
  url: GraphQLString;
  icon?: Nullable<GraphQLString>;
  color?: Nullable<GraphQLString>;
  sort?: Nullable<GraphQLInt>;
  applicationId: string;
  application?: Nullable<OAuthApplication>;
  isActive: GraphQLBoolean;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
  credentials?: Nullable<HubAppCredentials>;
  accounts?: Nullable<Nullable<IamAccount>[]>;
}

export interface HubAppCredentials {
  hubServerUrl: GraphQLString;
  code: GraphQLString;
  secret: GraphQLString;
  redirectUri: GraphQLString;
}

export interface HubToggleFavoriteResult {
  appId: string;
  isFavorite: GraphQLBoolean;
}

export interface HubAppPreference {
  appId: string;
  isFavorite: GraphQLBoolean;
  x?: Nullable<GraphQLInt>;
  y?: Nullable<GraphQLInt>;
}

export interface IamAccount {
  id: string;
  rowId: GraphQLInt;
  type: IamAccountTypeEnum;
  code?: Nullable<GraphQLString>;
  email?: Nullable<GraphQLString>;
  username: GraphQLString;
  isActive: GraphQLBoolean;
  clientId: string;
  client?: Nullable<OAuthClient>;
  tags?: Nullable<GraphQLString[]>;
  scopes?: Nullable<GraphQLString[]>;
  dApplicationCodes: GraphQLString[];
  dPermissions: JSON;
  dTenants: string[];
  dAncestorTenants: string[];
  hasAddChildTenants: GraphQLBoolean;
  meta?: Nullable<JSON>;
  roles?: Nullable<Nullable<IamRole>[]>;
  tenants?: Nullable<Nullable<IamTenant>[]>;
  user?: Nullable<IamUser>;
  managedBy?: Nullable<GraphQLString>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface IamTwoFactorStatus {
  isAvailable: boolean;
  isRequired: boolean;
  isEnabled: boolean;
  remainingRecoveryCodes: number;
}

export interface IamTwoFactorEnrollment {
  otpauthUri: string;
  secret: string;
}

export interface IamTwoFactorRecoveryCodes {
  recoveryCodes: string[];
}

export interface IamBoundedContext {
  id: string;
  rowId: GraphQLInt;
  name: GraphQLString;
  root: GraphQLString;
  sort?: Nullable<GraphQLInt>;
  isActive: GraphQLBoolean;
  permissions?: Nullable<Nullable<IamPermission>[]>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface IamPermissionRole {
  permissionId: string;
  permission?: Nullable<IamPermission>;
  roleId: string;
  role?: Nullable<IamRole>;
}

export interface IamPermission {
  id: string;
  rowId: GraphQLInt;
  name: GraphQLString;
  boundedContextId: string;
  boundedContext?: Nullable<IamBoundedContext>;
  roles?: Nullable<Nullable<IamRole>[]>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface IamRoleAccount {
  roleId: string;
  role?: Nullable<IamRole>;
  accountId: string;
  account?: Nullable<IamAccount>;
}

export interface IamRole {
  id: string;
  rowId: GraphQLInt;
  name: GraphQLString;
  code?: Nullable<GraphQLString>;
  defaultRedirection?: Nullable<GraphQLString>;
  hasHiddenVerticalNavigation?: Nullable<GraphQLBoolean>;
  isMaster: GraphQLBoolean;
  permissions?: Nullable<Nullable<IamPermission>[]>;
  accounts?: Nullable<Nullable<IamAccount>[]>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface IamTag {
  id: string;
  rowId: GraphQLInt;
  name: GraphQLString;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface IamTenantAccount {
  tenantId: string;
  tenant?: Nullable<IamTenant>;
  accountId: string;
  account?: Nullable<IamAccount>;
}

export interface IamTenant {
  id: string;
  rowId: GraphQLInt;
  parentId?: Nullable<string>;
  parent?: Nullable<IamTenant>;
  name: GraphQLString;
  code?: Nullable<GraphQLString>;
  logo?: Nullable<JSON>;
  isActive: GraphQLBoolean;
  meta?: Nullable<JSON>;
  accounts?: Nullable<Nullable<IamAccount>[]>;
  managedBy?: Nullable<GraphQLString>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface IamUser {
  id: string;
  rowId: GraphQLInt;
  accountId: string;
  account?: Nullable<IamAccount>;
  name: GraphQLString;
  surname?: Nullable<GraphQLString>;
  avatar?: Nullable<GraphQLString>;
  mobile?: Nullable<GraphQLString>;
  langId?: Nullable<string>;
  password?: Nullable<GraphQLString>;
  isTwoFactorAuthenticationEnabled: GraphQLBoolean;
  twoFactorAuthenticationSecret?: Nullable<GraphQLString>;
  twoFactorAuthenticationLastUsedStep?: Nullable<GraphQLInt>;
  twoFactorAuthenticationFailedAttempts: GraphQLInt;
  twoFactorAuthenticationLockedUntil?: Nullable<GraphQLISODateTime>;
  twoFactorAuthenticationRecoveryCodes?: Nullable<GraphQLString>;
  twoFactorAuthenticationChallengeHash?: Nullable<GraphQLString>;
  twoFactorAuthenticationChallengeExpiresAt?: Nullable<GraphQLISODateTime>;
  rememberToken?: Nullable<GraphQLString>;
  rememberTokenExpiresAt?: Nullable<GraphQLISODateTime>;
  meta?: Nullable<JSON>;
  failedLoginAttempts: GraphQLInt;
  lockedUntil?: Nullable<GraphQLISODateTime>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthAccessToken {
  id: string;
  rowId: GraphQLInt;
  clientId: string;
  client?: Nullable<OAuthClient>;
  accountId?: Nullable<string>;
  audience?: Nullable<GraphQLString>;
  isRevoked: GraphQLBoolean;
  expiresAt?: Nullable<GraphQLISODateTime>;
  refreshToken?: Nullable<OAuthRefreshToken>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthApplicationClient {
  applicationId: string;
  application?: Nullable<OAuthApplication>;
  clientId: string;
  client?: Nullable<OAuthClient>;
}

export interface OAuthApplication {
  id: string;
  rowId: GraphQLInt;
  code: GraphQLString;
  name: GraphQLString;
  tokenEndpointAuthMethod: OAuthApplicationTokenEndpointAuthMethodEnum;
  secret?: Nullable<GraphQLString>;
  clients?: Nullable<Nullable<OAuthClient>[]>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthAuthorizationCode {
  id: string;
  rowId: GraphQLInt;
  code: GraphQLString;
  clientId: string;
  client?: Nullable<OAuthClient>;
  accountId: string;
  redirectUri: GraphQLString;
  scopes?: Nullable<JSON>;
  codeChallenge?: Nullable<GraphQLString>;
  codeChallengeMethod?: Nullable<GraphQLString>;
  resource?: Nullable<GraphQLString>;
  expiresAt: GraphQLISODateTime;
  isUsed: GraphQLBoolean;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthBrowserSession {
  id: string;
  tokenHash: GraphQLString;
  accountId: string;
  accessToken?: Nullable<GraphQLString>;
  refreshToken?: Nullable<GraphQLString>;
  accessTokenExpiresAt: GraphQLISODateTime;
  impersonatedAccountId?: Nullable<string>;
  impersonationAccessToken?: Nullable<GraphQLString>;
  impersonationExpiresAt?: Nullable<GraphQLISODateTime>;
  identityKey: GraphQLString;
  renewalLeaseExpiresAt?: Nullable<GraphQLISODateTime>;
  isRevoked: GraphQLBoolean;
  expiresAt: GraphQLISODateTime;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthClient {
  id: string;
  rowId: GraphQLInt;
  grantType: OAuthClientGrantTypeEnum;
  applications?: Nullable<Nullable<OAuthApplication>[]>;
  scopeOptions?: Nullable<GraphQLString[]>;
  name: GraphQLString;
  isMaster: GraphQLBoolean;
  authUrl?: Nullable<GraphQLString>;
  redirect?: Nullable<GraphQLString>;
  accessTokenLifetimeSeconds?: Nullable<GraphQLInt>;
  refreshTokenLifetimeSeconds?: Nullable<GraphQLInt>;
  isActive: GraphQLBoolean;
  accessTokens?: Nullable<Nullable<OAuthAccessToken>[]>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthCredential {
  id: string;
  rowId: GraphQLInt;
  grantType: OAuthCredentialGrantTypeEnum;
  accountId: string;
  account?: Nullable<IamAccount>;
  impersonatorAccountId?: Nullable<string>;
  impersonatorAccount?: Nullable<IamAccount>;
  accessTokenId?: Nullable<string>;
  accessToken?: Nullable<OAuthAccessToken>;
  refreshTokenId?: Nullable<string>;
  refreshToken?: Nullable<OAuthRefreshToken>;
  ipAddress?: Nullable<GraphQLString>;
  userAgent?: Nullable<GraphQLString>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthImpersonateTokens {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
}

export interface OAuthRefreshToken {
  id: string;
  rowId: GraphQLInt;
  accessTokenId: string;
  accessToken?: Nullable<OAuthAccessToken>;
  tokenHash: GraphQLString;
  authorizationCodeId: string;
  authorizationCode?: Nullable<OAuthAuthorizationCode>;
  isRevoked: GraphQLBoolean;
  expiresAt?: Nullable<GraphQLISODateTime>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthScope {
  id: string;
  rowId: GraphQLInt;
  code: GraphQLString;
  name: GraphQLString;
  roleIds?: Nullable<string[]>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthSession {
  id: string;
  accountId: string;
  isRevoked: GraphQLBoolean;
  expiresAt: GraphQLISODateTime;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
}

export interface QueueManagerJobCounts {
  latest: number;
  active: number;
  waiting: number;
  waitingChildren: number;
  prioritized: number;
  completed: number;
  failed: number;
  delayed: number;
  paused: number;
}

export interface QueueManagerRetentionWindow {
  count?: Nullable<number>;
  age?: Nullable<number>;
}

export interface QueueManagerRetention {
  completed?: Nullable<QueueManagerRetentionWindow>;
  failed?: Nullable<QueueManagerRetentionWindow>;
}

export interface QueueManagerQueueSummary {
  name: string;
  counts: QueueManagerJobCounts;
  isPaused: boolean;
  retention?: Nullable<QueueManagerRetention>;
}

export interface QueueManagerJobJson {
  id?: Nullable<string>;
  name: string;
  timestamp: number;
  processedOn?: Nullable<number>;
  finishedOn?: Nullable<number>;
  attemptsMade: number;
  failedReason?: Nullable<string>;
  stacktrace: string[];
  data?: Nullable<JSON>;
  returnValue?: Nullable<JSON>;
  opts?: Nullable<JSON>;
  delay?: Nullable<number>;
  progress?: Nullable<JSON>;
}

export interface QueueManagerJob {
  json: QueueManagerJobJson;
  state: string;
  logs: string[];
}

export interface QueueManagerPaginatedJobs {
  jobs: QueueManagerJobJson[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface QueueManagerRedisMemory {
  used: number;
  total: number;
  peak: number;
  fragmentationRatio: number;
}

export interface QueueManagerRedisClients {
  connected: number;
  blocked: number;
}

export interface QueueManagerRedisStats {
  version: string;
  mode: string;
  port: number;
  os: string;
  uptime: number;
  memory: QueueManagerRedisMemory;
  clients: QueueManagerRedisClients;
}

export interface QueueManagerMetricsMeta {
  count: number;
  prevTS: number;
  prevCount: number;
}

export interface QueueManagerMetrics {
  meta: QueueManagerMetricsMeta;
  data: number[];
  count: number;
}

export interface QueueManagerQueueLoad {
  queueName: string;
  measuredAt?: Nullable<GraphQLISODateTime>;
  occupancy?: Nullable<number>;
  state?: Nullable<QueueManagerQueueLoadState>;
  pending: number;
  isPendingGrowing: boolean;
  timeToDrainMs?: Nullable<number>;
  slots: number;
  hasPossibleRetentionLoss: boolean;
}

export interface QueueManagerQueueLoadOverview {
  queues: QueueManagerQueueLoad[];
  worst?: Nullable<QueueManagerQueueLoad>;
}

export interface QueueManagerQueueLoadHistoryPoint {
  at: GraphQLISODateTime;
  occupancy?: Nullable<number>;
}

export interface QueueManagerQueueLoadHistorySeries {
  queueName: string;
  points: QueueManagerQueueLoadHistoryPoint[];
}

export interface QueueManagerQueueLoadSnapshot {
  id: string;
  rowId: GraphQLInt;
  queueName: GraphQLString;
  bucketStart: GraphQLISODateTime;
  bucketEnd: GraphQLISODateTime;
  completedJobs: GraphQLInt;
  failedJobs: GraphQLInt;
  completedBusyMs: GraphQLInt;
  failedBusyMs: GraphQLInt;
  maxJobDurationMs?: Nullable<GraphQLInt>;
  queueWaitMs: GraphQLInt;
  maxQueueWaitMs?: Nullable<GraphQLInt>;
  retriedJobs: GraphQLInt;
  retryAttempts: GraphQLInt;
  stalledJobs: GraphQLInt;
  hasPossibleRetentionLoss: GraphQLBoolean;
  waitingJobs: GraphQLInt;
  prioritizedJobs: GraphQLInt;
  activeJobs: GraphQLInt;
  delayedJobs: GraphQLInt;
  waitingChildrenJobs: GraphQLInt;
  pausedJobs: GraphQLInt;
  retainedCompletedJobs: GraphQLInt;
  retainedFailedJobs: GraphQLInt;
  isPaused: GraphQLBoolean;
  concurrency: GraphQLInt;
  workers: GraphQLInt;
  slots: GraphQLInt;
  capacityMs: GraphQLInt;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
}

export interface ReportingReportCategory {
  id: string;
  rowId: GraphQLInt;
  name: GraphQLString;
  color: GraphQLString;
  reports?: Nullable<Nullable<ReportingReport>[]>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ReportingReportFavorite {
  reportId: string;
  report?: Nullable<ReportingReport>;
  accountId: string;
  account?: Nullable<IamAccount>;
  isFavorite: GraphQLBoolean;
}

export interface ReportingReport {
  id: string;
  rowId: GraphQLInt;
  definitionKey: GraphQLString;
  name: GraphQLString;
  description?: Nullable<GraphQLString>;
  categoryId: string;
  category?: Nullable<ReportingReportCategory>;
  owner?: Nullable<GraphQLString>;
  updateFrequency?: Nullable<GraphQLString>;
  selection: JSON;
  isSystem: GraphQLBoolean;
  accountId?: Nullable<string>;
  visibility: GraphQLString;
  tenantId?: Nullable<string>;
  lastRunAt?: Nullable<GraphQLISODateTime>;
  lastRowCount?: Nullable<GraphQLInt>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
  favorites?: Nullable<Nullable<IamAccount>[]>;
}

export interface ReportingReportFilterDescriptor {
  id: GraphQLString;
  label: GraphQLString;
  widget: ReportingReportFilterWidgetEnum;
  operators: ReportingReportFilterOperatorEnum[];
}

export interface ReportingCatalogReport {
  id: string;
  definitionKey: GraphQLString;
  name: GraphQLString;
  description?: Nullable<GraphQLString>;
  category?: Nullable<ReportingReportCategory>;
  owner?: Nullable<GraphQLString>;
  updateFrequency?: Nullable<GraphQLString>;
  lastRunAt?: Nullable<GraphQLISODateTime>;
  lastRowCount?: Nullable<GraphQLInt>;
  isSystem: GraphQLBoolean;
  visibility?: Nullable<GraphQLString>;
  favorites?: Nullable<Nullable<IamAccount>[]>;
  resultMode: ReportingReportResultModeEnum;
  filterDescriptors: ReportingReportFilterDescriptor[];
}

export interface ReportingColumnMeta {
  key: GraphQLString;
  type: GraphQLString;
  label?: Nullable<GraphQLString>;
  unit?: Nullable<GraphQLString>;
  display?: Nullable<JSON>;
}

export interface ReportingResultMeta {
  total?: Nullable<GraphQLInt>;
  mode: GraphQLString;
}

export interface ReportingReportResult {
  columns: ReportingColumnMeta[];
  rows: JSON;
  meta: ReportingResultMeta;
  tooLarge?: Nullable<GraphQLBoolean>;
}

export interface SapIntegrationSapEventLog {
  id: string;
  rowId: GraphQLInt;
  eventId: GraphQLString;
  type: GraphQLString;
  time: GraphQLISODateTime;
  source: GraphQLString;
  payload?: Nullable<JSON>;
  status: SapIntegrationSapEventLogStatusEnum;
  attempts: GraphQLInt;
  lastAttemptAt?: Nullable<GraphQLISODateTime>;
  connectionId?: Nullable<GraphQLString>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface SapIntegrationSapPullRecord {
  id: string;
  rowId: GraphQLInt;
  businessObjectCode: GraphQLString;
  sapKey: GraphQLString;
  payload: JSON;
  status: SapIntegrationSapPullRecordStatusEnum;
  attempts: GraphQLInt;
  errorMessage?: Nullable<GraphQLString>;
  processedAt?: Nullable<GraphQLISODateTime>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface SapIntegrationSapPullSource {
  id: string;
  rowId: GraphQLInt;
  businessObjectCode: GraphQLString;
  service: GraphQLString;
  entitySet: GraphQLString;
  keyField: GraphQLString;
  expand?: Nullable<GraphQLString>;
  select?: Nullable<GraphQLString>;
  creationDateField: GraphQLString;
  creationTimeField: GraphQLString;
  changeDateField: GraphQLString;
  changeTimeField: GraphQLString;
  pageSize: GraphQLInt;
  intervalMinutes: GraphQLInt;
  overlapSeconds: GraphQLInt;
  maxAttempts: GraphQLInt;
  retentionDays: GraphQLInt;
  isActive: GraphQLBoolean;
  watermarkDate?: Nullable<GraphQLISODateTime>;
  watermarkTime?: Nullable<GraphQLString>;
  creationWatermarkDate?: Nullable<GraphQLISODateTime>;
  creationWatermarkTime?: Nullable<GraphQLString>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface SapIntegrationSapSyncError {
  id: string;
  rowId: GraphQLInt;
  source: SapIntegrationSapSyncErrorSourceEnum;
  entityType: GraphQLString;
  entityKey?: Nullable<GraphQLString>;
  stage: SapIntegrationSapSyncErrorStageEnum;
  errorMessage: GraphQLString;
  payload?: Nullable<JSON>;
  eventId?: Nullable<GraphQLString>;
  connectionId?: Nullable<GraphQLString>;
  occurredAt: GraphQLISODateTime;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface SapIntegrationSapSyncState {
  id: string;
  rowId: GraphQLInt;
  connectionId?: Nullable<GraphQLString>;
  entityType: GraphQLString;
  lastSyncAt?: Nullable<GraphQLISODateTime>;
  processedCount: GraphQLInt;
  failedCount: GraphQLInt;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface StorageAccountFileManagerBase64 {
  base64: GraphQLString;
}

export interface StorageAccountFileManagerFile {
  id: string;
  originFilename: GraphQLString;
  filename: GraphQLString;
  mimetype: GraphQLString;
  extension: GraphQLString;
  relativePathSegments: GraphQLString[];
  containerName?: Nullable<GraphQLString>;
  width?: Nullable<GraphQLInt>;
  height?: Nullable<GraphQLInt>;
  size?: Nullable<GraphQLInt>;
  url?: Nullable<GraphQLString>;
  isUploaded: GraphQLBoolean;
  meta?: Nullable<JSON>;
}

export interface ToolsAgentActivation {
  id: string;
  rowId: GraphQLInt;
  versionId: string;
  version?: Nullable<ToolsAgentVersion>;
  previousVersionId?: Nullable<string>;
  previousVersion?: Nullable<ToolsAgentVersion>;
  accountId?: Nullable<string>;
  accountUsername?: Nullable<GraphQLString>;
  batteryRunId?: Nullable<string>;
  batteryRun?: Nullable<ToolsAgentBatteryRun>;
  reason?: Nullable<GraphQLString>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsAgentBatteryResult {
  id: string;
  rowId: GraphQLInt;
  batteryRunId: string;
  batteryRun?: Nullable<ToolsAgentBatteryRun>;
  agentCaseId: string;
  agentCase?: Nullable<ToolsAgentCase>;
  versionId: string;
  version?: Nullable<ToolsAgentVersion>;
  repetition: GraphQLInt;
  output?: Nullable<JSON>;
  hits?: Nullable<JSON>;
  inputTokens: GraphQLInt;
  outputTokens: GraphQLInt;
  durationMs?: Nullable<GraphQLInt>;
  error?: Nullable<GraphQLString>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsAgentBatteryComparison {
  candidateVersionId: string;
  activeVersionId?: Nullable<string>;
  status: ToolsAgentBatteryRunStatusEnum;
  hasPassed?: Nullable<GraphQLBoolean>;
  comparedCases: GraphQLInt;
  fields: ToolsAgentBatteryFieldFigures[];
  versions: ToolsAgentBatteryVersionFigures[];
  differingCases: ToolsAgentBatteryDifferingCase[];
  errorCaseIds: string[];
}

export interface ToolsAgentBatteryFieldFigures {
  field: GraphQLString;
  cases: GraphQLInt;
  candidateHits: GraphQLInt;
  activeHits?: Nullable<GraphQLInt>;
  difference?: Nullable<GraphQLInt>;
  isWorse: GraphQLBoolean;
  isUnstable: GraphQLBoolean;
}

export interface ToolsAgentBatteryVersionFigures {
  versionId: string;
  inputTokens: GraphQLFloat;
  outputTokens: GraphQLFloat;
}

export interface ToolsAgentBatteryDifferingCase {
  agentCaseId: string;
  fields: GraphQLString[];
}

export interface ToolsAgentBatteryRun {
  id: string;
  rowId: GraphQLInt;
  majorId: string;
  major?: Nullable<ToolsAgentMajor>;
  candidateVersionId: string;
  candidateVersion?: Nullable<ToolsAgentVersion>;
  activeVersionId?: Nullable<string>;
  activeVersion?: Nullable<ToolsAgentVersion>;
  repetitions: GraphQLInt;
  threshold: GraphQLInt;
  status: ToolsAgentBatteryRunStatusEnum;
  hasPassed?: Nullable<GraphQLBoolean>;
  accountId?: Nullable<string>;
  accountUsername?: Nullable<GraphQLString>;
  finishedAt?: Nullable<GraphQLISODateTime>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsAgentCase {
  id: string;
  rowId: GraphQLInt;
  majorId: string;
  major?: Nullable<ToolsAgentMajor>;
  name: GraphQLString;
  input?: Nullable<JSON>;
  startingData?: Nullable<JSON>;
  expectedValues: JSON;
  runId?: Nullable<string>;
  run?: Nullable<ToolsAgentRun>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsAgentCorrection {
  id: string;
  rowId: GraphQLInt;
  runId: string;
  run?: Nullable<ToolsAgentRun>;
  fieldPath: GraphQLString;
  answeredValue?: Nullable<JSON>;
  finalValue?: Nullable<JSON>;
  status: ToolsAgentCorrectionStatusEnum;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsAgentMajor {
  id: string;
  rowId: GraphQLInt;
  agentId: string;
  agent?: Nullable<ToolsAgent>;
  number: GraphQLInt;
  inputDefinition: JSON;
  outputSchema: GraphQLString;
  comparators: JSON;
  notStored: JSON;
  shapeHash: GraphQLString;
  state?: Nullable<ToolsAgentMajorStateEnum>;
  stateMessage?: Nullable<GraphQLString>;
  checkedAt?: Nullable<GraphQLISODateTime>;
  modelRetiresAt?: Nullable<GraphQLISODateTime>;
  modelWarning?: Nullable<GraphQLString>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsAgentRun {
  id: string;
  rowId: GraphQLInt;
  versionId: string;
  version?: Nullable<ToolsAgentVersion>;
  model?: Nullable<GraphQLString>;
  status: ToolsAgentRunStatusEnum;
  isPinned: GraphQLBoolean;
  isDeferred: GraphQLBoolean;
  input?: Nullable<JSON>;
  output?: Nullable<JSON>;
  finalValues?: Nullable<JSON>;
  inputTokens: GraphQLInt;
  outputTokens: GraphQLInt;
  durationMs?: Nullable<GraphQLInt>;
  error?: Nullable<GraphQLString>;
  deferredReference?: Nullable<GraphQLString>;
  erasedAt?: Nullable<GraphQLISODateTime>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsAgentVersion {
  id: string;
  rowId: GraphQLInt;
  majorId: string;
  major?: Nullable<ToolsAgentMajor>;
  minor: GraphQLInt;
  status: ToolsAgentVersionStatusEnum;
  provider: GraphQLString;
  model: GraphQLString;
  effort: GraphQLString;
  maxTokens: GraphQLInt;
  systemPrompt: GraphQLString;
  messageTemplate: GraphQLString;
  descriptions: JSON;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsAgentVersionFile {
  fileName: GraphQLString;
  content: GraphQLString;
}

export interface ToolsAgent {
  id: string;
  rowId: GraphQLInt;
  code: GraphQLString;
  boundedContext: GraphQLString;
  threshold: GraphQLInt;
  monthlyTokenLimit?: Nullable<GraphQLInt>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsAgentUsageFigures {
  versions: ToolsAgentVersionFigures[];
  monthTokens: GraphQLFloat;
  monthlyTokenLimit?: Nullable<GraphQLInt>;
  isLimitReached: boolean;
}

export interface ToolsAgentVersionFigures {
  versionId: string;
  version: GraphQLString;
  runs: GraphQLInt;
  failures: GraphQLInt;
  medianDurationMs?: Nullable<GraphQLFloat>;
  p95DurationMs?: Nullable<GraphQLFloat>;
  inputTokens: GraphQLFloat;
  outputTokens: GraphQLFloat;
}

export interface ToolsAssistantConversation {
  id: string;
  rowId: GraphQLInt;
  accountId: string;
  accountUsername?: Nullable<GraphQLString>;
  conversationId: string;
  lang: GraphQLString;
  question: GraphQLString;
  answer: GraphQLString;
  coverage: ToolsAssistantConversationCoverageEnum;
  sentSectionIds: GraphQLString[];
  citedSectionIds: GraphQLString[];
  inputTokens: GraphQLInt;
  outputTokens: GraphQLInt;
  model?: Nullable<GraphQLString>;
  agentVersion?: Nullable<GraphQLString>;
  modelHosting?: Nullable<ToolsAssistantConversationModelHostingEnum>;
  estimatedCost?: Nullable<GraphQLFloat>;
  offeredActionIds: GraphQLString[];
  openedActionId?: Nullable<GraphQLString>;
  isTourCompleted: GraphQLBoolean;
  feedback?: Nullable<ToolsAssistantConversationFeedbackEnum>;
  feedbackReason?: Nullable<ToolsAssistantConversationFeedbackReasonEnum>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsAssistantUsagePolicy {
  id: string;
  rowId: GraphQLInt;
  roleId: string;
  role?: Nullable<IamRole>;
  monthlyTokenLimit: GraphQLInt;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsAssistantUsage {
  id: string;
  rowId: GraphQLInt;
  accountId: string;
  accountUsername?: Nullable<GraphQLString>;
  period: GraphQLString;
  inputTokens: GraphQLInt;
  outputTokens: GraphQLInt;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsAssistantFieldValue {
  field: GraphQLString;
  value: GraphQLString;
}

export interface ToolsAssistantCitation {
  sectionId: GraphQLString;
  chapterId: GraphQLString;
  title: GraphQLString;
}

export interface ToolsAssistantAction {
  actionId: GraphQLString;
  label: GraphQLString;
  route: GraphQLString;
  kind: GraphQLString;
  tourId?: Nullable<GraphQLString>;
  detailMode?: Nullable<GraphQLString>;
  prefill: ToolsAssistantFieldValue[];
}

export interface ToolsAssistantAnswer {
  turnId: string;
  answer: GraphQLString;
  coverage: ToolsAssistantConversationCoverageEnum;
  citations: ToolsAssistantCitation[];
  actions: ToolsAssistantAction[];
  formWrites: ToolsAssistantFieldValue[];
  focusField?: Nullable<GraphQLString>;
}

export interface ToolsAssistantStatus {
  isAvailable: boolean;
  isPushToTalkEnabled: boolean;
  isHandsFreeEnabled: boolean;
}

export interface ToolsCustomFieldDefinition {
  id: string;
  rowId: GraphQLInt;
  key: GraphQLString;
  groupId: string;
  group?: Nullable<ToolsCustomFieldGroup>;
  labelI18n?: Nullable<JSON>;
  type: ToolsCustomFieldDefinitionTypeEnum;
  scale?: Nullable<GraphQLInt>;
  required: GraphQLBoolean;
  searchable: GraphQLBoolean;
  filterable: GraphQLBoolean;
  sort?: Nullable<GraphQLInt>;
  classes?: Nullable<GraphQLString>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
  translatedLocales?: Nullable<GraphQLString[]>;
}

export interface ToolsCustomFieldEntity {
  id: string;
  rowId: GraphQLInt;
  entityType: GraphQLString;
  label?: Nullable<GraphQLString>;
  isActive: GraphQLBoolean;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsCustomFieldGroup {
  id: string;
  rowId: GraphQLInt;
  code: GraphQLString;
  labelI18n?: Nullable<JSON>;
  sort?: Nullable<GraphQLInt>;
  icon?: Nullable<GraphQLString>;
  isTab: GraphQLBoolean;
  headerClasses?: Nullable<GraphQLString>;
  entityTypes?: Nullable<GraphQLString[]>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
  translatedLocales?: Nullable<GraphQLString[]>;
}

export interface ToolsCustomFieldOption {
  id: string;
  rowId: GraphQLInt;
  definitionId: string;
  definition?: Nullable<ToolsCustomFieldDefinition>;
  code: GraphQLString;
  labelI18n?: Nullable<JSON>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
  translatedLocales?: Nullable<GraphQLString[]>;
}

export interface ToolsFileStorageConnectionTestResult {
  success: GraphQLBoolean;
  errorCode?: Nullable<GraphQLString>;
}

export interface ToolsFileStorageSecretTemplate {
  template: GraphQLString;
}

export interface ToolsFileStorage {
  id: string;
  rowId: GraphQLInt;
  name: GraphQLString;
  provider: ToolsFileStorageProviderEnum;
  secret?: Nullable<GraphQLString>;
  status: ToolsFileStorageStatusEnum;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsKeyValue {
  id: string;
  rowId: GraphQLInt;
  key: GraphQLString;
  type: ToolsKeyValueTypeEnum;
  value?: Nullable<GraphQLString>;
  isCached: GraphQLBoolean;
  isActive: GraphQLBoolean;
  description?: Nullable<GraphQLString>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsMailboxConnectionTestResult {
  success: GraphQLBoolean;
  errorCode?: Nullable<GraphQLString>;
}

export interface ToolsMailboxSecretTemplate {
  template: GraphQLString;
}

export interface ToolsMailbox {
  id: string;
  rowId: GraphQLInt;
  name: GraphQLString;
  address: GraphQLString;
  senderName?: Nullable<GraphQLString>;
  inboundProvider?: Nullable<ToolsMailboxInboundProviderEnum>;
  inboundSecret?: Nullable<GraphQLString>;
  inboundStatus?: Nullable<ToolsMailboxInboundStatusEnum>;
  outboundProvider?: Nullable<ToolsMailboxOutboundProviderEnum>;
  outboundSecret?: Nullable<GraphQLString>;
  outboundStatus?: Nullable<ToolsMailboxOutboundStatusEnum>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsMigration {
  id: string;
  rowId: GraphQLInt;
  name: GraphQLString;
  isActive: GraphQLBoolean;
  isExecuted: GraphQLBoolean;
  upScript?: Nullable<GraphQLString>;
  downScript?: Nullable<GraphQLString>;
  executionOrder?: Nullable<GraphQLInt>;
  executedAt?: Nullable<GraphQLISODateTime>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsProcedure {
  id: string;
  rowId: GraphQLInt;
  name: GraphQLString;
  type: ToolsProcedureTypeEnum;
  version: GraphQLInt;
  isActive: GraphQLBoolean;
  isExecuted: GraphQLBoolean;
  isUpdated: GraphQLBoolean;
  upScript?: Nullable<GraphQLString>;
  downScript?: Nullable<GraphQLString>;
  sort?: Nullable<GraphQLInt>;
  hash?: Nullable<GraphQLString>;
  executedAt?: Nullable<GraphQLISODateTime>;
  checkedAt?: Nullable<GraphQLISODateTime>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsTableView {
  id: string;
  rowId: GraphQLInt;
  tableId: GraphQLString;
  name: GraphQLString;
  ownerAccountId?: Nullable<string>;
  isShared: GraphQLBoolean;
  tenantId?: Nullable<string>;
  isDefault: GraphQLBoolean;
  state: JSON;
  activeViewId?: Nullable<string>;
  createdAt?: Nullable<GraphQLISODateTime>;
  updatedAt?: Nullable<GraphQLISODateTime>;
  deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface CoreLang {
  id: GraphQLString;
  name: GraphQLString;
  image?: Nullable<GraphQLString>;
  iso6392: GraphQLString;
  iso6393: GraphQLString;
  ietf: GraphQLString;
  externalId?: Nullable<GraphQLString>;
  dir: CoreLangDir;
  sort?: Nullable<GraphQLInt>;
  isActive: GraphQLBoolean;
  createdAt?: Nullable<GraphQLString>;
  updatedAt?: Nullable<GraphQLString>;
  deletedAt?: Nullable<GraphQLString>;
}

export interface Pagination {
  total: GraphQLInt;
  count: GraphQLInt;
  rows: Nullable<JSON>[];
}

export interface ManualTourStep {
  target: string;
  title: string;
  text: string;
}

export interface ManualTour {
  id: string;
  title: string;
  screen?: Nullable<string>;
  steps: ManualTourStep[];
}

export interface ManualIndexAction {
  id: string;
  route: string;
  kind: string;
  label: string;
  tourId?: Nullable<string>;
  detailMode?: Nullable<string>;
}

export interface ManualIndexChapter {
  id: string;
  title: string;
  route?: Nullable<string>;
  tour?: Nullable<ManualTour>;
  actions: ManualIndexAction[];
}

export interface ManualSection {
  id: string;
  title: string;
  html: string;
}

export interface ManualChapter {
  id: string;
  title: string;
  sections: ManualSection[];
}

export interface ManualSearchResult {
  id: string;
  chapterId: string;
  title: string;
  route?: Nullable<string>;
  excerpt: string;
}

export type JSON = any;
export type Any = any;
export type Upload = any;
export type GraphQLString = any;
export type GraphQLInt = any;
export type GraphQLFloat = any;
export type GraphQLBoolean = any;
export type GraphQLISODateTime = any;
export type GraphQLTimestamp = any;
type Nullable<T> = T | null;
