
/*
 * -------------------------------------------------------
 * THIS FILE WAS AUTOMATICALLY GENERATED (DO NOT MODIFY)
 * -------------------------------------------------------
 */

/* tslint:disable */
/* eslint-disable */

export enum BillerBillingRunErrorStageEnum {
    SYNC = "SYNC",
    CYCLE = "CYCLE",
    CUSTOMER = "CUSTOMER",
    INVOICE = "INVOICE",
    PDF = "PDF",
    REMITTANCE = "REMITTANCE"
}

export enum BillerBillingRunStageStageEnum {
    SYNC = "SYNC",
    CYCLE = "CYCLE",
    CUSTOMER = "CUSTOMER",
    INVOICE = "INVOICE",
    PDF = "PDF",
    REMITTANCE = "REMITTANCE"
}

export enum BillerBillingRunStateEnum {
    CREATED = "CREATED",
    VALIDATING = "VALIDATING",
    IN_PROGRESS = "IN_PROGRESS",
    COMPLETED = "COMPLETED",
    COMPLETED_WITH_ERRORS = "COMPLETED_WITH_ERRORS",
    FAILED = "FAILED",
    CANCELLED = "CANCELLED"
}

export enum BillerCustomerStatusEnum {
    ACTIVE = "ACTIVE",
    INACTIVE = "INACTIVE"
}

export enum BillerDeviceFeeModeEnum {
    ANNUAL = "ANNUAL",
    PAY_PER_USE = "PAY_PER_USE"
}

export enum BillerDeviceStatusEnum {
    ACTIVE = "ACTIVE",
    INACTIVE = "INACTIVE"
}

export enum BillerRemittanceStatusEnum {
    GENERATED = "GENERATED",
    SENT = "SENT"
}

export enum BillerServiceServiceTypeEnum {
    ORA = "ORA",
    EESS = "EESS",
    REST = "REST"
}

export enum BillerTariffFeeModeEnum {
    ANNUAL = "ANNUAL",
    PAY_PER_USE = "PAY_PER_USE"
}

export enum BillerTransitEventTypeEnum {
    CHARGE = "CHARGE",
    CREDIT = "CREDIT"
}

export enum BillerTransitBusinessLineEnum {
    HIGHWAY = "HIGHWAY",
    OTHER = "OTHER"
}

export enum BusinessPartnerPortalBusinessPartnerTypeEnum {
    CUSTOMER = "CUSTOMER",
    SUPPLIER = "SUPPLIER",
    VENDOR = "VENDOR",
    AFFILIATE = "AFFILIATE",
    PARTNER = "PARTNER",
    OTHER = "OTHER"
}

export enum BusinessPartnerPortalPaymentModeTypeEnum {
    ELECTRONIC = "ELECTRONIC",
    CASH = "CASH",
    CHECK = "CHECK",
    CARD = "CARD",
    WIRE = "WIRE",
    DIRECT_DEBIT = "DIRECT_DEBIT",
    DIGITAL_WALLET = "DIGITAL_WALLET",
    OTHER = "OTHER"
}

export enum BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum {
    DRAFT = "DRAFT",
    RECEIVED = "RECEIVED",
    APPROVED = "APPROVED",
    PAID = "PAID",
    PARTIALLY_PAID = "PARTIALLY_PAID",
    OVERDUE = "OVERDUE",
    CANCELLED = "CANCELLED",
    REFUNDED = "REFUNDED"
}

export enum BusinessPartnerPortalSalesInvoiceHeaderStatusEnum {
    DRAFT = "DRAFT",
    SENT = "SENT",
    PAID = "PAID",
    PARTIALLY_PAID = "PARTIALLY_PAID",
    OVERDUE = "OVERDUE",
    CANCELLED = "CANCELLED",
    REFUNDED = "REFUNDED"
}

export enum BusinessPartnerPortalSupplierDocumentDocumentTypeEnum {
    INVOICE = "INVOICE",
    CREDIT_NOTE = "CREDIT_NOTE",
    DEBIT_NOTE = "DEBIT_NOTE",
    PROFORMA = "PROFORMA",
    OTHER = "OTHER"
}

export enum BusinessPartnerPortalSupplierDocumentStatusEnum {
    PENDING_UPLOAD = "PENDING_UPLOAD",
    UPLOADED = "UPLOADED",
    VALIDATED = "VALIDATED",
    SENT_FOR_PROCESSING = "SENT_FOR_PROCESSING",
    PROCESSING = "PROCESSING",
    PROCESSED = "PROCESSED",
    LINKED = "LINKED",
    ERROR = "ERROR",
    REJECTED = "REJECTED"
}

export enum CommonCountryMapTypeEnum {
    ROADMAP = "ROADMAP",
    SATELLITE = "SATELLITE",
    HYBRID = "HYBRID",
    TERRAIN = "TERRAIN"
}

export enum CommonLangDirEnum {
    LTR = "LTR",
    RTL = "RTL"
}

export enum IamAccountTypeEnum {
    USER = "USER",
    SERVICE = "SERVICE"
}

export enum NorthwindShipmentStatusEnum {
    SUCCESS = "SUCCESS",
    FAIL = "FAIL"
}

export enum OAuthClientGrantTypeEnum {
    AUTHORIZATION_CODE = "AUTHORIZATION_CODE",
    CLIENT_CREDENTIALS = "CLIENT_CREDENTIALS",
    PASSWORD = "PASSWORD",
    REFRESH_TOKEN = "REFRESH_TOKEN"
}

export enum OAuthCredentialGrantTypeEnum {
    PASSWORD = "PASSWORD",
    REFRESH_TOKEN = "REFRESH_TOKEN",
    AUTHORIZATION_CODE = "AUTHORIZATION_CODE",
    IMPERSONATION = "IMPERSONATION"
}

export enum ProductionPlanningEquipmentTypeEnum {
    MOBILE = "MOBILE",
    STATIONARY = "STATIONARY"
}

export enum ProductionPlanningProductionOrderHeaderStatusEnum {
    PENDING = "PENDING",
    PROVISIONED = "PROVISIONED",
    CANCELLED = "CANCELLED",
    IN_PROGRESS = "IN_PROGRESS",
    ON_HOLD = "ON_HOLD",
    DONE = "DONE"
}

export enum ProductionPlanningProductionOrderPositionEventStatusEnum {
    IN_PROGRESS = "IN_PROGRESS",
    DONE = "DONE"
}

export enum ProductionPlanningProductionOrderPositionEventTypeStopEnum {
    WORK_STOP = "WORK_STOP",
    ISSUE = "ISSUE",
    PROCESS_COMPLETED = "PROCESS_COMPLETED",
    OTHER = "OTHER"
}

export enum ProductionPlanningProductionOrderPositionStatusEnum {
    PENDING = "PENDING",
    IN_PROGRESS = "IN_PROGRESS",
    ON_HOLD = "ON_HOLD",
    DONE = "DONE"
}

export enum SapIntegrationSapEventLogStatusEnum {
    RECEIVED = "RECEIVED",
    PROCESSED = "PROCESSED",
    DEAD_LETTERED = "DEAD_LETTERED"
}

export enum SapIntegrationSapSyncErrorSourceEnum {
    EVENT_MESH = "EVENT_MESH",
    POLLING = "POLLING"
}

export enum SapIntegrationSapSyncErrorStageEnum {
    FETCH = "FETCH",
    PROJECT = "PROJECT"
}

export enum ToolsCustomFieldDefinitionTypeEnum {
    TEXT = "TEXT",
    NUMBER = "NUMBER",
    DATE = "DATE",
    BOOLEAN = "BOOLEAN",
    SELECT = "SELECT",
    MULTISELECT = "MULTISELECT"
}

export enum ToolsKeyValueTypeEnum {
    ARRAY = "ARRAY",
    BOOLEAN = "BOOLEAN",
    DATE = "DATE",
    NUMBER = "NUMBER",
    OBJECT = "OBJECT",
    SECRET = "SECRET",
    STRING = "STRING",
    TIME = "TIME",
    TIMESTAMP = "TIMESTAMP"
}

export enum ToolsProcedureTypeEnum {
    FUNCTION = "FUNCTION",
    PROCEDURE = "PROCEDURE",
    TRIGGER = "TRIGGER"
}

export enum CoreLangDir {
    LTR = "LTR",
    RTL = "RTL"
}

export enum CoreSearchKeyLang {
    id = "id",
    iso6392 = "iso6392",
    iso6393 = "iso6393",
    ietf = "ietf"
}

export interface BillerCreateBillingCycleInput {
    id: string;
    code: GraphQLString;
    name: GraphQLString;
    isActive: GraphQLBoolean;
}

export interface BillerUpdateBillingCycleByIdInput {
    id: string;
    code?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    isActive?: Nullable<GraphQLBoolean>;
}

export interface BillerUpdateBillingCyclesInput {
    id?: Nullable<string>;
    code?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    isActive?: Nullable<GraphQLBoolean>;
}

export interface BillerCreateBillingPeriodInput {
    id: string;
    period: GraphQLString;
    currentBillingRunId: string;
    billedAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerUpdateBillingPeriodByIdInput {
    id: string;
    period?: Nullable<GraphQLString>;
    currentBillingRunId?: Nullable<string>;
    billedAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerUpdateBillingPeriodsInput {
    id?: Nullable<string>;
    period?: Nullable<GraphQLString>;
    currentBillingRunId?: Nullable<string>;
    billedAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerCreateBillingRunErrorInput {
    id: string;
    billingRunId: string;
    stage: BillerBillingRunErrorStageEnum;
    customerId?: Nullable<string>;
    jobId: GraphQLString;
    attempts: GraphQLInt;
    error: GraphQLString;
    recordedAt: GraphQLISODateTime;
    retriedAt?: Nullable<GraphQLISODateTime>;
    isResolved: GraphQLBoolean;
}

export interface BillerUpdateBillingRunErrorByIdInput {
    id: string;
    billingRunId?: Nullable<string>;
    stage?: Nullable<BillerBillingRunErrorStageEnum>;
    customerId?: Nullable<string>;
    jobId?: Nullable<GraphQLString>;
    attempts?: Nullable<GraphQLInt>;
    error?: Nullable<GraphQLString>;
    recordedAt?: Nullable<GraphQLISODateTime>;
    retriedAt?: Nullable<GraphQLISODateTime>;
    isResolved?: Nullable<GraphQLBoolean>;
}

export interface BillerUpdateBillingRunErrorsInput {
    id?: Nullable<string>;
    billingRunId?: Nullable<string>;
    stage?: Nullable<BillerBillingRunErrorStageEnum>;
    customerId?: Nullable<string>;
    jobId?: Nullable<GraphQLString>;
    attempts?: Nullable<GraphQLInt>;
    error?: Nullable<GraphQLString>;
    recordedAt?: Nullable<GraphQLISODateTime>;
    retriedAt?: Nullable<GraphQLISODateTime>;
    isResolved?: Nullable<GraphQLBoolean>;
}

export interface BillerCreateBillingRunStageInput {
    id: string;
    billingRunId: string;
    stage: BillerBillingRunStageStageEnum;
    startedAt?: Nullable<GraphQLISODateTime>;
    finishedAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerUpdateBillingRunStageByIdInput {
    id: string;
    billingRunId?: Nullable<string>;
    stage?: Nullable<BillerBillingRunStageStageEnum>;
    startedAt?: Nullable<GraphQLISODateTime>;
    finishedAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerUpdateBillingRunStagesInput {
    id?: Nullable<string>;
    billingRunId?: Nullable<string>;
    stage?: Nullable<BillerBillingRunStageStageEnum>;
    startedAt?: Nullable<GraphQLISODateTime>;
    finishedAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerCreateBillingRunInput {
    id: string;
    period: GraphQLString;
    billingCycleId: string;
    state: BillerBillingRunStateEnum;
    launchedByAccountId: string;
    failureReason?: Nullable<GraphQLString>;
    startedAt?: Nullable<GraphQLISODateTime>;
    finishedAt?: Nullable<GraphQLISODateTime>;
    cancelledAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerUpdateBillingRunByIdInput {
    id: string;
    period?: Nullable<GraphQLString>;
    billingCycleId?: Nullable<string>;
    state?: Nullable<BillerBillingRunStateEnum>;
    launchedByAccountId?: Nullable<string>;
    failureReason?: Nullable<GraphQLString>;
    startedAt?: Nullable<GraphQLISODateTime>;
    finishedAt?: Nullable<GraphQLISODateTime>;
    cancelledAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerUpdateBillingRunsInput {
    id?: Nullable<string>;
    period?: Nullable<GraphQLString>;
    billingCycleId?: Nullable<string>;
    state?: Nullable<BillerBillingRunStateEnum>;
    launchedByAccountId?: Nullable<string>;
    failureReason?: Nullable<GraphQLString>;
    startedAt?: Nullable<GraphQLISODateTime>;
    finishedAt?: Nullable<GraphQLISODateTime>;
    cancelledAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerCreateChargeInput {
    id: string;
    customerId: string;
    deviceId?: Nullable<string>;
    concept: GraphQLString;
    amount: GraphQLFloat;
    chargedAt: GraphQLISODateTime;
}

export interface BillerUpdateChargeByIdInput {
    id: string;
    customerId?: Nullable<string>;
    deviceId?: Nullable<string>;
    concept?: Nullable<GraphQLString>;
    amount?: Nullable<GraphQLFloat>;
    chargedAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerUpdateChargesInput {
    id?: Nullable<string>;
    customerId?: Nullable<string>;
    deviceId?: Nullable<string>;
    concept?: Nullable<GraphQLString>;
    amount?: Nullable<GraphQLFloat>;
    chargedAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerCreateCustomerInput {
    id: string;
    code: GraphQLString;
    name: GraphQLString;
    surname: GraphQLString;
    taxId?: Nullable<GraphQLString>;
    address?: Nullable<GraphQLString>;
    postalCode?: Nullable<GraphQLString>;
    city?: Nullable<GraphQLString>;
    country?: Nullable<GraphQLString>;
    iban?: Nullable<GraphQLString>;
    billingCycleId: string;
    status: BillerCustomerStatusEnum;
    registeredAt?: Nullable<GraphQLISODateTime>;
    deregisteredAt?: Nullable<GraphQLISODateTime>;
    email?: Nullable<GraphQLString>;
    isBillingFailureSimulated: GraphQLBoolean;
}

export interface BillerUpdateCustomerByIdInput {
    id: string;
    code?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    surname?: Nullable<GraphQLString>;
    taxId?: Nullable<GraphQLString>;
    address?: Nullable<GraphQLString>;
    postalCode?: Nullable<GraphQLString>;
    city?: Nullable<GraphQLString>;
    country?: Nullable<GraphQLString>;
    iban?: Nullable<GraphQLString>;
    billingCycleId?: Nullable<string>;
    status?: Nullable<BillerCustomerStatusEnum>;
    registeredAt?: Nullable<GraphQLISODateTime>;
    deregisteredAt?: Nullable<GraphQLISODateTime>;
    email?: Nullable<GraphQLString>;
    isBillingFailureSimulated?: Nullable<GraphQLBoolean>;
}

export interface BillerUpdateCustomersInput {
    id?: Nullable<string>;
    code?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    surname?: Nullable<GraphQLString>;
    taxId?: Nullable<GraphQLString>;
    address?: Nullable<GraphQLString>;
    postalCode?: Nullable<GraphQLString>;
    city?: Nullable<GraphQLString>;
    country?: Nullable<GraphQLString>;
    iban?: Nullable<GraphQLString>;
    billingCycleId?: Nullable<string>;
    status?: Nullable<BillerCustomerStatusEnum>;
    registeredAt?: Nullable<GraphQLISODateTime>;
    deregisteredAt?: Nullable<GraphQLISODateTime>;
    email?: Nullable<GraphQLString>;
    isBillingFailureSimulated?: Nullable<GraphQLBoolean>;
}

export interface BillerCreateDeviceInput {
    id: string;
    customerId: string;
    code: GraphQLString;
    tariffId: string;
    feeMode: BillerDeviceFeeModeEnum;
    serialNumber?: Nullable<GraphQLString>;
    licensePlate?: Nullable<GraphQLString>;
    status: BillerDeviceStatusEnum;
    deliveredAt: GraphQLISODateTime;
    deregisteredAt?: Nullable<GraphQLISODateTime>;
    payPerUseFrom?: Nullable<GraphQLISODateTime>;
    payPerUseTo?: Nullable<GraphQLISODateTime>;
}

export interface BillerUpdateDeviceByIdInput {
    id: string;
    customerId?: Nullable<string>;
    code?: Nullable<GraphQLString>;
    tariffId?: Nullable<string>;
    feeMode?: Nullable<BillerDeviceFeeModeEnum>;
    serialNumber?: Nullable<GraphQLString>;
    licensePlate?: Nullable<GraphQLString>;
    status?: Nullable<BillerDeviceStatusEnum>;
    deliveredAt?: Nullable<GraphQLISODateTime>;
    deregisteredAt?: Nullable<GraphQLISODateTime>;
    payPerUseFrom?: Nullable<GraphQLISODateTime>;
    payPerUseTo?: Nullable<GraphQLISODateTime>;
}

export interface BillerUpdateDevicesInput {
    id?: Nullable<string>;
    customerId?: Nullable<string>;
    code?: Nullable<GraphQLString>;
    tariffId?: Nullable<string>;
    feeMode?: Nullable<BillerDeviceFeeModeEnum>;
    serialNumber?: Nullable<GraphQLString>;
    licensePlate?: Nullable<GraphQLString>;
    status?: Nullable<BillerDeviceStatusEnum>;
    deliveredAt?: Nullable<GraphQLISODateTime>;
    deregisteredAt?: Nullable<GraphQLISODateTime>;
    payPerUseFrom?: Nullable<GraphQLISODateTime>;
    payPerUseTo?: Nullable<GraphQLISODateTime>;
}

export interface BillerCreateInvoiceLineInput {
    id: string;
    invoiceId: string;
    concept: GraphQLString;
    deviceId?: Nullable<string>;
    deviceCount: GraphQLInt;
    quantity: GraphQLFloat;
    netAmount: GraphQLFloat;
    taxRate: GraphQLFloat;
    grossAmount: GraphQLFloat;
    sourceRef?: Nullable<GraphQLString>;
    sort?: Nullable<GraphQLInt>;
}

export interface BillerUpdateInvoiceLineByIdInput {
    id: string;
    invoiceId?: Nullable<string>;
    concept?: Nullable<GraphQLString>;
    deviceId?: Nullable<string>;
    deviceCount?: Nullable<GraphQLInt>;
    quantity?: Nullable<GraphQLFloat>;
    netAmount?: Nullable<GraphQLFloat>;
    taxRate?: Nullable<GraphQLFloat>;
    grossAmount?: Nullable<GraphQLFloat>;
    sourceRef?: Nullable<GraphQLString>;
    sort?: Nullable<GraphQLInt>;
}

export interface BillerUpdateInvoiceLinesInput {
    id?: Nullable<string>;
    invoiceId?: Nullable<string>;
    concept?: Nullable<GraphQLString>;
    deviceId?: Nullable<string>;
    deviceCount?: Nullable<GraphQLInt>;
    quantity?: Nullable<GraphQLFloat>;
    netAmount?: Nullable<GraphQLFloat>;
    taxRate?: Nullable<GraphQLFloat>;
    grossAmount?: Nullable<GraphQLFloat>;
    sourceRef?: Nullable<GraphQLString>;
    sort?: Nullable<GraphQLInt>;
}

export interface BillerCreateInvoiceInput {
    id: string;
    billingRunId: string;
    customerId: string;
    period: GraphQLString;
    periodStart: GraphQLISODateTime;
    periodEnd: GraphQLISODateTime;
    issuedAt: GraphQLISODateTime;
    dueDate: GraphQLISODateTime;
    remittanceId?: Nullable<string>;
}

export interface BillerUpdateInvoiceByIdInput {
    id: string;
    billingRunId?: Nullable<string>;
    customerId?: Nullable<string>;
    period?: Nullable<GraphQLString>;
    periodStart?: Nullable<GraphQLISODateTime>;
    periodEnd?: Nullable<GraphQLISODateTime>;
    issuedAt?: Nullable<GraphQLISODateTime>;
    dueDate?: Nullable<GraphQLISODateTime>;
    remittanceId?: Nullable<string>;
}

export interface BillerUpdateInvoicesInput {
    id?: Nullable<string>;
    billingRunId?: Nullable<string>;
    customerId?: Nullable<string>;
    period?: Nullable<GraphQLString>;
    periodStart?: Nullable<GraphQLISODateTime>;
    periodEnd?: Nullable<GraphQLISODateTime>;
    issuedAt?: Nullable<GraphQLISODateTime>;
    dueDate?: Nullable<GraphQLISODateTime>;
    remittanceId?: Nullable<string>;
}

export interface BillerCreateRemittanceInput {
    id: string;
    billingRunId: string;
    period: GraphQLString;
    status: BillerRemittanceStatusEnum;
    isPartial: GraphQLBoolean;
    invoiceCount: GraphQLInt;
    totalAmount: GraphQLFloat;
    generatedAt: GraphQLISODateTime;
}

export interface BillerUpdateRemittanceByIdInput {
    id: string;
    billingRunId?: Nullable<string>;
    period?: Nullable<GraphQLString>;
    status?: Nullable<BillerRemittanceStatusEnum>;
    isPartial?: Nullable<GraphQLBoolean>;
    invoiceCount?: Nullable<GraphQLInt>;
    totalAmount?: Nullable<GraphQLFloat>;
    generatedAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerUpdateRemittancesInput {
    id?: Nullable<string>;
    billingRunId?: Nullable<string>;
    period?: Nullable<GraphQLString>;
    status?: Nullable<BillerRemittanceStatusEnum>;
    isPartial?: Nullable<GraphQLBoolean>;
    invoiceCount?: Nullable<GraphQLInt>;
    totalAmount?: Nullable<GraphQLFloat>;
    generatedAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerCreateServiceInput {
    id: string;
    requestId: GraphQLString;
    customerId: string;
    deviceCode?: Nullable<GraphQLString>;
    serviceType: BillerServiceServiceTypeEnum;
    occurredAt: GraphQLISODateTime;
    amount: GraphQLFloat;
    discountAmount?: Nullable<GraphQLFloat>;
}

export interface BillerUpdateServiceByIdInput {
    id: string;
    requestId?: Nullable<GraphQLString>;
    customerId?: Nullable<string>;
    deviceCode?: Nullable<GraphQLString>;
    serviceType?: Nullable<BillerServiceServiceTypeEnum>;
    occurredAt?: Nullable<GraphQLISODateTime>;
    amount?: Nullable<GraphQLFloat>;
    discountAmount?: Nullable<GraphQLFloat>;
}

export interface BillerUpdateServicesInput {
    id?: Nullable<string>;
    requestId?: Nullable<GraphQLString>;
    customerId?: Nullable<string>;
    deviceCode?: Nullable<GraphQLString>;
    serviceType?: Nullable<BillerServiceServiceTypeEnum>;
    occurredAt?: Nullable<GraphQLISODateTime>;
    amount?: Nullable<GraphQLFloat>;
    discountAmount?: Nullable<GraphQLFloat>;
}

export interface BillerCreateTariffInput {
    id: string;
    code: GraphQLString;
    name: GraphQLString;
    feeAmount: GraphQLFloat;
    feeMode: BillerTariffFeeModeEnum;
    validFrom: GraphQLISODateTime;
    validTo?: Nullable<GraphQLISODateTime>;
    isActive: GraphQLBoolean;
}

export interface BillerUpdateTariffByIdInput {
    id: string;
    code?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    feeAmount?: Nullable<GraphQLFloat>;
    feeMode?: Nullable<BillerTariffFeeModeEnum>;
    validFrom?: Nullable<GraphQLISODateTime>;
    validTo?: Nullable<GraphQLISODateTime>;
    isActive?: Nullable<GraphQLBoolean>;
}

export interface BillerUpdateTariffsInput {
    id?: Nullable<string>;
    code?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    feeAmount?: Nullable<GraphQLFloat>;
    feeMode?: Nullable<BillerTariffFeeModeEnum>;
    validFrom?: Nullable<GraphQLISODateTime>;
    validTo?: Nullable<GraphQLISODateTime>;
    isActive?: Nullable<GraphQLBoolean>;
}

export interface BillerCreateTransitInput {
    id: string;
    externalId: GraphQLString;
    deviceId: string;
    customerId: string;
    eventType: BillerTransitEventTypeEnum;
    businessLine: BillerTransitBusinessLineEnum;
    occurredAt: GraphQLISODateTime;
    description?: Nullable<GraphQLString>;
    baseAmount: GraphQLFloat;
    discountAmount: GraphQLFloat;
    taxRate: GraphQLFloat;
    netAmount: GraphQLFloat;
    grossAmount: GraphQLFloat;
    entry?: Nullable<GraphQLString>;
    route?: Nullable<GraphQLString>;
}

export interface BillerUpdateTransitByIdInput {
    id: string;
    externalId?: Nullable<GraphQLString>;
    deviceId?: Nullable<string>;
    customerId?: Nullable<string>;
    eventType?: Nullable<BillerTransitEventTypeEnum>;
    businessLine?: Nullable<BillerTransitBusinessLineEnum>;
    occurredAt?: Nullable<GraphQLISODateTime>;
    description?: Nullable<GraphQLString>;
    baseAmount?: Nullable<GraphQLFloat>;
    discountAmount?: Nullable<GraphQLFloat>;
    taxRate?: Nullable<GraphQLFloat>;
    netAmount?: Nullable<GraphQLFloat>;
    grossAmount?: Nullable<GraphQLFloat>;
    entry?: Nullable<GraphQLString>;
    route?: Nullable<GraphQLString>;
}

export interface BillerUpdateTransitsInput {
    id?: Nullable<string>;
    externalId?: Nullable<GraphQLString>;
    deviceId?: Nullable<string>;
    customerId?: Nullable<string>;
    eventType?: Nullable<BillerTransitEventTypeEnum>;
    businessLine?: Nullable<BillerTransitBusinessLineEnum>;
    occurredAt?: Nullable<GraphQLISODateTime>;
    description?: Nullable<GraphQLString>;
    baseAmount?: Nullable<GraphQLFloat>;
    discountAmount?: Nullable<GraphQLFloat>;
    taxRate?: Nullable<GraphQLFloat>;
    netAmount?: Nullable<GraphQLFloat>;
    grossAmount?: Nullable<GraphQLFloat>;
    entry?: Nullable<GraphQLString>;
    route?: Nullable<GraphQLString>;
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
    email?: Nullable<GraphQLString>;
    website?: Nullable<GraphQLString>;
    phone?: Nullable<GraphQLString>;
    phoneCountryPrefix?: Nullable<GraphQLString>;
    phoneSanitized?: Nullable<GraphQLString>;
    meta?: Nullable<JSON>;
}

export interface BusinessPartnerPortalUpdateBusinessPartnerByIdInput {
    tenant?: Nullable<BusinessPartnerPortalBusinessPartnerTenantGroupInput>;
    id: string;
    tenantId?: Nullable<string>;
    externalId?: Nullable<GraphQLString>;
    type?: Nullable<GraphQLString[]>;
    tin?: Nullable<GraphQLString>;
    email?: Nullable<GraphQLString>;
    website?: Nullable<GraphQLString>;
    phone?: Nullable<GraphQLString>;
    phoneCountryPrefix?: Nullable<GraphQLString>;
    phoneSanitized?: Nullable<GraphQLString>;
    meta?: Nullable<JSON>;
}

export interface BusinessPartnerPortalUpdateBusinessPartnersInput {
    id?: Nullable<string>;
    tenantId?: Nullable<string>;
    externalId?: Nullable<GraphQLString>;
    type?: Nullable<GraphQLString[]>;
    tin?: Nullable<GraphQLString>;
    email?: Nullable<GraphQLString>;
    website?: Nullable<GraphQLString>;
    phone?: Nullable<GraphQLString>;
    phoneCountryPrefix?: Nullable<GraphQLString>;
    phoneSanitized?: Nullable<GraphQLString>;
    meta?: Nullable<JSON>;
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

export interface BusinessPartnerPortalCreatePaymentCollectionModeInput {
    id: string;
    businessPartnerId: string;
    paymentModeId: string;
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

export interface BusinessPartnerPortalUpdatePaymentCollectionModeByIdInput {
    id: string;
    businessPartnerId?: Nullable<string>;
    paymentModeId?: Nullable<string>;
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

export interface BusinessPartnerPortalUpdatePaymentCollectionModesInput {
    id?: Nullable<string>;
    businessPartnerId?: Nullable<string>;
    paymentModeId?: Nullable<string>;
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

export interface BusinessPartnerPortalCreatePaymentModeInput {
    id: string;
    externalId?: Nullable<GraphQLString>;
    code?: Nullable<GraphQLString>;
    name: GraphQLString;
    description?: Nullable<GraphQLString>;
    type: BusinessPartnerPortalPaymentModeTypeEnum;
    isAccountNumberRequired: GraphQLBoolean;
    isRoutingInfoRequired: GraphQLBoolean;
    isRecurringSupported: GraphQLBoolean;
    sort?: Nullable<GraphQLInt>;
    isActive: GraphQLBoolean;
    meta?: Nullable<JSON>;
}

export interface BusinessPartnerPortalUpdatePaymentModeByIdInput {
    id: string;
    externalId?: Nullable<GraphQLString>;
    code?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    description?: Nullable<GraphQLString>;
    type?: Nullable<BusinessPartnerPortalPaymentModeTypeEnum>;
    isAccountNumberRequired?: Nullable<GraphQLBoolean>;
    isRoutingInfoRequired?: Nullable<GraphQLBoolean>;
    isRecurringSupported?: Nullable<GraphQLBoolean>;
    sort?: Nullable<GraphQLInt>;
    isActive?: Nullable<GraphQLBoolean>;
    meta?: Nullable<JSON>;
}

export interface BusinessPartnerPortalUpdatePaymentModesInput {
    id?: Nullable<string>;
    externalId?: Nullable<GraphQLString>;
    code?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    description?: Nullable<GraphQLString>;
    type?: Nullable<BusinessPartnerPortalPaymentModeTypeEnum>;
    isAccountNumberRequired?: Nullable<GraphQLBoolean>;
    isRoutingInfoRequired?: Nullable<GraphQLBoolean>;
    isRecurringSupported?: Nullable<GraphQLBoolean>;
    sort?: Nullable<GraphQLInt>;
    isActive?: Nullable<GraphQLBoolean>;
    meta?: Nullable<JSON>;
}

export interface BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput {
    id: string;
    invoiceNumber: GraphQLString;
    supplierInvoiceNumber?: Nullable<GraphQLString>;
    externalId?: Nullable<GraphQLString>;
    externalSystemCode?: Nullable<GraphQLString>;
    businessPartnerId: string;
    invoiceDate: GraphQLISODateTime;
    receivedDate?: Nullable<GraphQLISODateTime>;
    dueDate?: Nullable<GraphQLISODateTime>;
    status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum;
    subtotal: GraphQLFloat;
    taxAmount: GraphQLFloat;
    discountAmount: GraphQLFloat;
    totalAmount: GraphQLFloat;
    paidAmount: GraphQLFloat;
    currencyCode: GraphQLString;
    paymentTermDays?: Nullable<GraphQLInt>;
    notes?: Nullable<GraphQLString>;
    approvalNotes?: Nullable<GraphQLString>;
    supplierDocument?: Nullable<BusinessPartnerPortalCreateSupplierDocumentInput>;
}

export interface BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput {
    id: string;
    invoiceNumber?: Nullable<GraphQLString>;
    supplierInvoiceNumber?: Nullable<GraphQLString>;
    externalId?: Nullable<GraphQLString>;
    externalSystemCode?: Nullable<GraphQLString>;
    businessPartnerId?: Nullable<string>;
    invoiceDate?: Nullable<GraphQLISODateTime>;
    receivedDate?: Nullable<GraphQLISODateTime>;
    dueDate?: Nullable<GraphQLISODateTime>;
    status?: Nullable<BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum>;
    subtotal?: Nullable<GraphQLFloat>;
    taxAmount?: Nullable<GraphQLFloat>;
    discountAmount?: Nullable<GraphQLFloat>;
    totalAmount?: Nullable<GraphQLFloat>;
    paidAmount?: Nullable<GraphQLFloat>;
    currencyCode?: Nullable<GraphQLString>;
    paymentTermDays?: Nullable<GraphQLInt>;
    notes?: Nullable<GraphQLString>;
    approvalNotes?: Nullable<GraphQLString>;
    supplierDocument?: Nullable<BusinessPartnerPortalUpdateSupplierDocumentByIdInput>;
}

export interface BusinessPartnerPortalUpdatePurchaseInvoiceHeadersInput {
    id?: Nullable<string>;
    invoiceNumber?: Nullable<GraphQLString>;
    supplierInvoiceNumber?: Nullable<GraphQLString>;
    externalId?: Nullable<GraphQLString>;
    externalSystemCode?: Nullable<GraphQLString>;
    businessPartnerId?: Nullable<string>;
    invoiceDate?: Nullable<GraphQLISODateTime>;
    receivedDate?: Nullable<GraphQLISODateTime>;
    dueDate?: Nullable<GraphQLISODateTime>;
    status?: Nullable<BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum>;
    subtotal?: Nullable<GraphQLFloat>;
    taxAmount?: Nullable<GraphQLFloat>;
    discountAmount?: Nullable<GraphQLFloat>;
    totalAmount?: Nullable<GraphQLFloat>;
    paidAmount?: Nullable<GraphQLFloat>;
    currencyCode?: Nullable<GraphQLString>;
    paymentTermDays?: Nullable<GraphQLInt>;
    notes?: Nullable<GraphQLString>;
    approvalNotes?: Nullable<GraphQLString>;
    supplierDocument?: Nullable<BusinessPartnerPortalUpdateSupplierDocumentsInput>;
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
    taxPercent: GraphQLFloat;
    taxAmount: GraphQLFloat;
    subtotal: GraphQLFloat;
    positionTotal: GraphQLFloat;
    expenseCategory?: Nullable<GraphQLString>;
    notes?: Nullable<GraphQLString>;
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
    taxPercent?: Nullable<GraphQLFloat>;
    taxAmount?: Nullable<GraphQLFloat>;
    subtotal?: Nullable<GraphQLFloat>;
    positionTotal?: Nullable<GraphQLFloat>;
    expenseCategory?: Nullable<GraphQLString>;
    notes?: Nullable<GraphQLString>;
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
    taxPercent?: Nullable<GraphQLFloat>;
    taxAmount?: Nullable<GraphQLFloat>;
    subtotal?: Nullable<GraphQLFloat>;
    positionTotal?: Nullable<GraphQLFloat>;
    expenseCategory?: Nullable<GraphQLString>;
    notes?: Nullable<GraphQLString>;
}

export interface BusinessPartnerPortalCreateSalesInvoiceHeaderInput {
    id: string;
    invoiceNumber: GraphQLString;
    externalId?: Nullable<GraphQLString>;
    externalSystemCode?: Nullable<GraphQLString>;
    businessPartnerId: string;
    invoiceDate: GraphQLISODateTime;
    dueDate?: Nullable<GraphQLISODateTime>;
    status: BusinessPartnerPortalSalesInvoiceHeaderStatusEnum;
    subtotal: GraphQLFloat;
    taxAmount: GraphQLFloat;
    discountAmount: GraphQLFloat;
    totalAmount: GraphQLFloat;
    paidAmount: GraphQLFloat;
    currencyCode: GraphQLString;
    paymentTermDays?: Nullable<GraphQLInt>;
    notes?: Nullable<GraphQLString>;
    customerNotes?: Nullable<GraphQLString>;
}

export interface BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdInput {
    id: string;
    invoiceNumber?: Nullable<GraphQLString>;
    externalId?: Nullable<GraphQLString>;
    externalSystemCode?: Nullable<GraphQLString>;
    businessPartnerId?: Nullable<string>;
    invoiceDate?: Nullable<GraphQLISODateTime>;
    dueDate?: Nullable<GraphQLISODateTime>;
    status?: Nullable<BusinessPartnerPortalSalesInvoiceHeaderStatusEnum>;
    subtotal?: Nullable<GraphQLFloat>;
    taxAmount?: Nullable<GraphQLFloat>;
    discountAmount?: Nullable<GraphQLFloat>;
    totalAmount?: Nullable<GraphQLFloat>;
    paidAmount?: Nullable<GraphQLFloat>;
    currencyCode?: Nullable<GraphQLString>;
    paymentTermDays?: Nullable<GraphQLInt>;
    notes?: Nullable<GraphQLString>;
    customerNotes?: Nullable<GraphQLString>;
}

export interface BusinessPartnerPortalUpdateSalesInvoiceHeadersInput {
    id?: Nullable<string>;
    invoiceNumber?: Nullable<GraphQLString>;
    externalId?: Nullable<GraphQLString>;
    externalSystemCode?: Nullable<GraphQLString>;
    businessPartnerId?: Nullable<string>;
    invoiceDate?: Nullable<GraphQLISODateTime>;
    dueDate?: Nullable<GraphQLISODateTime>;
    status?: Nullable<BusinessPartnerPortalSalesInvoiceHeaderStatusEnum>;
    subtotal?: Nullable<GraphQLFloat>;
    taxAmount?: Nullable<GraphQLFloat>;
    discountAmount?: Nullable<GraphQLFloat>;
    totalAmount?: Nullable<GraphQLFloat>;
    paidAmount?: Nullable<GraphQLFloat>;
    currencyCode?: Nullable<GraphQLString>;
    paymentTermDays?: Nullable<GraphQLInt>;
    notes?: Nullable<GraphQLString>;
    customerNotes?: Nullable<GraphQLString>;
}

export interface BusinessPartnerPortalCreateSalesInvoicePositionInput {
    id: string;
    salesInvoiceHeaderId: string;
    positionNumber: GraphQLInt;
    description: GraphQLString;
    productCode?: Nullable<GraphQLString>;
    quantity: GraphQLFloat;
    unitPrice: GraphQLFloat;
    discountPercent: GraphQLFloat;
    discountAmount: GraphQLFloat;
    taxPercent: GraphQLFloat;
    taxAmount: GraphQLFloat;
    subtotal: GraphQLFloat;
    positionTotal: GraphQLFloat;
    notes?: Nullable<GraphQLString>;
}

export interface BusinessPartnerPortalUpdateSalesInvoicePositionByIdInput {
    id: string;
    salesInvoiceHeaderId?: Nullable<string>;
    positionNumber?: Nullable<GraphQLInt>;
    description?: Nullable<GraphQLString>;
    productCode?: Nullable<GraphQLString>;
    quantity?: Nullable<GraphQLFloat>;
    unitPrice?: Nullable<GraphQLFloat>;
    discountPercent?: Nullable<GraphQLFloat>;
    discountAmount?: Nullable<GraphQLFloat>;
    taxPercent?: Nullable<GraphQLFloat>;
    taxAmount?: Nullable<GraphQLFloat>;
    subtotal?: Nullable<GraphQLFloat>;
    positionTotal?: Nullable<GraphQLFloat>;
    notes?: Nullable<GraphQLString>;
}

export interface BusinessPartnerPortalUpdateSalesInvoicePositionsInput {
    id?: Nullable<string>;
    salesInvoiceHeaderId?: Nullable<string>;
    positionNumber?: Nullable<GraphQLInt>;
    description?: Nullable<GraphQLString>;
    productCode?: Nullable<GraphQLString>;
    quantity?: Nullable<GraphQLFloat>;
    unitPrice?: Nullable<GraphQLFloat>;
    discountPercent?: Nullable<GraphQLFloat>;
    discountAmount?: Nullable<GraphQLFloat>;
    taxPercent?: Nullable<GraphQLFloat>;
    taxAmount?: Nullable<GraphQLFloat>;
    subtotal?: Nullable<GraphQLFloat>;
    positionTotal?: Nullable<GraphQLFloat>;
    notes?: Nullable<GraphQLString>;
}

export interface BusinessPartnerPortalCreateSupplierDocumentInput {
    id: string;
    tenantId: string;
    businessPartnerId: string;
    documentNumber?: Nullable<GraphQLString>;
    documentType?: Nullable<BusinessPartnerPortalSupplierDocumentDocumentTypeEnum>;
    status: BusinessPartnerPortalSupplierDocumentStatusEnum;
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
    ocrConfidenceScore?: Nullable<GraphQLFloat>;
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
}

export interface BusinessPartnerPortalUpdateSupplierDocumentByIdInput {
    id: string;
    tenantId?: Nullable<string>;
    businessPartnerId?: Nullable<string>;
    documentNumber?: Nullable<GraphQLString>;
    documentType?: Nullable<BusinessPartnerPortalSupplierDocumentDocumentTypeEnum>;
    status?: Nullable<BusinessPartnerPortalSupplierDocumentStatusEnum>;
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
    ocrConfidenceScore?: Nullable<GraphQLFloat>;
    ocrData?: Nullable<JSON>;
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
    tenantId: string;
    businessPartnerId: string;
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
    documentNumber?: Nullable<GraphQLString>;
    documentType?: Nullable<BusinessPartnerPortalSupplierDocumentDocumentTypeEnum>;
    status?: Nullable<BusinessPartnerPortalSupplierDocumentStatusEnum>;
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
    ocrConfidenceScore?: Nullable<GraphQLFloat>;
    ocrData?: Nullable<JSON>;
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

export interface CommonCreateCountryInput {
    id: string;
    iso3166Alpha2: GraphQLString;
    iso3166Alpha3: GraphQLString;
    iso3166Numeric: GraphQLString;
    customCode?: Nullable<GraphQLString>;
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
    customCode?: Nullable<GraphQLString>;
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
    customCode?: Nullable<GraphQLString>;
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
    customCode?: Nullable<GraphQLString>;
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
    customCode?: Nullable<GraphQLString>;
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
    customCode?: Nullable<GraphQLString>;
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
}

export interface DashboardSaveMyLayoutInput {
    id?: Nullable<string>;
    name?: Nullable<GraphQLString>;
    items: DashboardSaveMyLayoutItemInput[];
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
    meta?: Nullable<JSON>;
    roleIds?: Nullable<string[]>;
    tenantIds?: Nullable<string[]>;
    hasAddChildTenants?: Nullable<GraphQLBoolean>;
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
    meta?: Nullable<JSON>;
    roleIds?: Nullable<string[]>;
    tenantIds?: Nullable<string[]>;
    hasAddChildTenants?: Nullable<GraphQLBoolean>;
    user?: Nullable<IamUpdateUserByIdInput>;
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
    isTwoFactorAuthenticationEnabled: GraphQLBoolean;
    twoFactorAuthenticationSecret?: Nullable<GraphQLString>;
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
    isTwoFactorAuthenticationEnabled?: Nullable<GraphQLBoolean>;
    twoFactorAuthenticationSecret?: Nullable<GraphQLString>;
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
    isTwoFactorAuthenticationEnabled?: Nullable<GraphQLBoolean>;
    twoFactorAuthenticationSecret?: Nullable<GraphQLString>;
    rememberToken?: Nullable<GraphQLString>;
    meta?: Nullable<JSON>;
}

export interface NorthwindCreateShipmentInput {
    id: string;
    executedAt: GraphQLISODateTime;
    status: NorthwindShipmentStatusEnum;
    attemptNumber: GraphQLInt;
    payload?: Nullable<JSON>;
    response?: Nullable<GraphQLString>;
}

export interface NorthwindUpdateShipmentByIdInput {
    id: string;
    executedAt?: Nullable<GraphQLISODateTime>;
    status?: Nullable<NorthwindShipmentStatusEnum>;
    attemptNumber?: Nullable<GraphQLInt>;
    payload?: Nullable<JSON>;
    response?: Nullable<GraphQLString>;
}

export interface NorthwindUpdateShipmentsInput {
    id?: Nullable<string>;
    executedAt?: Nullable<GraphQLISODateTime>;
    status?: Nullable<NorthwindShipmentStatusEnum>;
    attemptNumber?: Nullable<GraphQLInt>;
    payload?: Nullable<JSON>;
    response?: Nullable<GraphQLString>;
}

export interface OAuthCreateAccessTokenInput {
    id: string;
    clientId: string;
    accountId?: Nullable<string>;
    token: GraphQLString;
    name?: Nullable<GraphQLString>;
    isRevoked: GraphQLBoolean;
    expiresAt?: Nullable<GraphQLISODateTime>;
    refreshToken?: Nullable<OAuthCreateRefreshTokenInput>;
}

export interface OAuthUpdateAccessTokenByIdInput {
    id: string;
    clientId?: Nullable<string>;
    accountId?: Nullable<string>;
    token?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    isRevoked?: Nullable<GraphQLBoolean>;
    expiresAt?: Nullable<GraphQLISODateTime>;
    refreshToken?: Nullable<OAuthUpdateRefreshTokenByIdInput>;
}

export interface OAuthUpdateAccessTokensInput {
    id?: Nullable<string>;
    clientId?: Nullable<string>;
    accountId?: Nullable<string>;
    token?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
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
    secret: GraphQLString;
    isMaster: GraphQLBoolean;
    clientIds?: Nullable<string[]>;
}

export interface OAuthUpdateApplicationByIdInput {
    id: string;
    code?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    secret?: Nullable<GraphQLString>;
    isMaster?: Nullable<GraphQLBoolean>;
    clientIds?: Nullable<string[]>;
}

export interface OAuthUpdateApplicationsInput {
    id?: Nullable<string>;
    code?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    secret?: Nullable<GraphQLString>;
    isMaster?: Nullable<GraphQLBoolean>;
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
    expiresAt?: Nullable<GraphQLISODateTime>;
    isUsed?: Nullable<GraphQLBoolean>;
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

export interface OAuthCreateTokenInput {
    grantType: OAuthCredentialGrantTypeEnum;
    username?: Nullable<string>;
    password?: Nullable<string>;
    refreshToken?: Nullable<string>;
    code?: Nullable<string>;
    redirectUri?: Nullable<string>;
    codeVerifier?: Nullable<string>;
}

export interface OAuthRevokeTokenInput {
    token: string;
    tokenTypeHint?: Nullable<string>;
}

export interface OAuthCreateImpersonateTokenInput {
    targetAccountId: string;
}

export interface OAuthCreateRefreshTokenInput {
    id: string;
    accessTokenId: string;
    token: GraphQLString;
    isRevoked: GraphQLBoolean;
    expiresAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthUpdateRefreshTokenByIdInput {
    id: string;
    accessTokenId?: Nullable<string>;
    token?: Nullable<GraphQLString>;
    isRevoked?: Nullable<GraphQLBoolean>;
    expiresAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthUpdateRefreshTokensInput {
    id?: Nullable<string>;
    accessTokenId?: Nullable<string>;
    token?: Nullable<GraphQLString>;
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

export interface PartnerCreatePartnerReplicaInput {
    id: string;
    businessPartner: GraphQLString;
    name?: Nullable<GraphQLString>;
    active: GraphQLBoolean;
    addressCity?: Nullable<GraphQLString>;
    addressCountry?: Nullable<GraphQLString>;
    syncedAt?: Nullable<GraphQLISODateTime>;
}

export interface PartnerUpdatePartnerReplicaByIdInput {
    id: string;
    businessPartner?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    active?: Nullable<GraphQLBoolean>;
    addressCity?: Nullable<GraphQLString>;
    addressCountry?: Nullable<GraphQLString>;
    syncedAt?: Nullable<GraphQLISODateTime>;
}

export interface PartnerUpdatePartnerReplicasInput {
    id?: Nullable<string>;
    businessPartner?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    active?: Nullable<GraphQLBoolean>;
    addressCity?: Nullable<GraphQLString>;
    addressCountry?: Nullable<GraphQLString>;
    syncedAt?: Nullable<GraphQLISODateTime>;
}

export interface ProductionPlanningCreateAccountProductionOrderPositionInput {
    accountId: string;
    productionOrderPositionId: string;
}

export interface ProductionPlanningUpdateAccountProductionOrderPositionByIdInput {
    accountId: string;
    productionOrderPositionId: string;
}

export interface ProductionPlanningUpdateAccountsProductionOrderPositionsInput {
    accountId?: Nullable<string>;
    productionOrderPositionId?: Nullable<string>;
}

export interface ProductionPlanningCreateEquipmentFormatInput {
    id: string;
    name: GraphQLString;
    equipmentId: string;
}

export interface ProductionPlanningUpdateEquipmentFormatByIdInput {
    id: string;
    name?: Nullable<GraphQLString>;
    equipmentId?: Nullable<string>;
}

export interface ProductionPlanningUpdateEquipmentFormatsInput {
    id?: Nullable<string>;
    name?: Nullable<GraphQLString>;
    equipmentId?: Nullable<string>;
}

export interface ProductionPlanningCreateEquipmentProcessInput {
    equipmentId: string;
    processId: string;
}

export interface ProductionPlanningUpdateEquipmentProcessByIdInput {
    equipmentId: string;
    processId: string;
}

export interface ProductionPlanningUpdateEquipmentsProcessesInput {
    equipmentId?: Nullable<string>;
    processId?: Nullable<string>;
}

export interface ProductionPlanningCreateEquipmentInput {
    id: string;
    name: GraphQLString;
    type: ProductionPlanningEquipmentTypeEnum;
    processIds: string[];
    productionCenterId: string;
    roomId?: Nullable<string>;
}

export interface ProductionPlanningUpdateEquipmentByIdInput {
    id: string;
    name?: Nullable<GraphQLString>;
    type?: Nullable<ProductionPlanningEquipmentTypeEnum>;
    processIds?: Nullable<string[]>;
    productionCenterId?: Nullable<string>;
    roomId?: Nullable<string>;
}

export interface ProductionPlanningUpdateEquipmentsInput {
    id?: Nullable<string>;
    name?: Nullable<GraphQLString>;
    type?: Nullable<ProductionPlanningEquipmentTypeEnum>;
    processIds?: Nullable<string[]>;
    productionCenterId?: Nullable<string>;
    roomId?: Nullable<string>;
}

export interface ProductionPlanningCreateIssueTypeInput {
    id: string;
    name: GraphQLString;
}

export interface ProductionPlanningUpdateIssueTypeByIdInput {
    id: string;
    name?: Nullable<GraphQLString>;
}

export interface ProductionPlanningUpdateIssueTypesInput {
    id?: Nullable<string>;
    name?: Nullable<GraphQLString>;
}

export interface ProductionPlanningCreateProcessInput {
    id: string;
    name: GraphQLString;
    isWeightRequired: GraphQLBoolean;
    isEquipmentRequired: GraphQLBoolean;
}

export interface ProductionPlanningUpdateProcessByIdInput {
    id: string;
    name?: Nullable<GraphQLString>;
    isWeightRequired?: Nullable<GraphQLBoolean>;
    isEquipmentRequired?: Nullable<GraphQLBoolean>;
}

export interface ProductionPlanningUpdateProcessesInput {
    id?: Nullable<string>;
    name?: Nullable<GraphQLString>;
    isWeightRequired?: Nullable<GraphQLBoolean>;
    isEquipmentRequired?: Nullable<GraphQLBoolean>;
}

export interface ProductionPlanningCreateProductInput {
    id: string;
    name: GraphQLString;
    reference: GraphQLString;
}

export interface ProductionPlanningUpdateProductByIdInput {
    id: string;
    name?: Nullable<GraphQLString>;
    reference?: Nullable<GraphQLString>;
}

export interface ProductionPlanningUpdateProductsInput {
    id?: Nullable<string>;
    name?: Nullable<GraphQLString>;
    reference?: Nullable<GraphQLString>;
}

export interface ProductionPlanningCreateProductionCenterInput {
    id: string;
    name: GraphQLString;
}

export interface ProductionPlanningUpdateProductionCenterByIdInput {
    id: string;
    name?: Nullable<GraphQLString>;
}

export interface ProductionPlanningUpdateProductionCentersInput {
    id?: Nullable<string>;
    name?: Nullable<GraphQLString>;
}

export interface ProductionPlanningCreateProductionOrderHeaderInput {
    id: string;
    productionCenterId: string;
    productId: string;
    estimatedStartDate?: Nullable<GraphQLISODateTime>;
    estimatedEndDate?: Nullable<GraphQLISODateTime>;
    startDate?: Nullable<GraphQLISODateTime>;
    endDate?: Nullable<GraphQLISODateTime>;
    totalEstimatedWeight?: Nullable<GraphQLInt>;
}

export interface ProductionPlanningUpdateProductionOrderHeaderByIdInput {
    id: string;
    productionCenterId?: Nullable<string>;
    productId?: Nullable<string>;
    estimatedStartDate?: Nullable<GraphQLISODateTime>;
    estimatedEndDate?: Nullable<GraphQLISODateTime>;
    startDate?: Nullable<GraphQLISODateTime>;
    endDate?: Nullable<GraphQLISODateTime>;
    totalEstimatedWeight?: Nullable<GraphQLInt>;
}

export interface ProductionPlanningUpdateProductionOrderHeadersInput {
    id?: Nullable<string>;
    productionCenterId?: Nullable<string>;
    productId?: Nullable<string>;
    estimatedStartDate?: Nullable<GraphQLISODateTime>;
    estimatedEndDate?: Nullable<GraphQLISODateTime>;
    startDate?: Nullable<GraphQLISODateTime>;
    endDate?: Nullable<GraphQLISODateTime>;
    totalEstimatedWeight?: Nullable<GraphQLInt>;
}

export interface ProductionPlanningCreateProductionOrderPositionEventInput {
    id: string;
    productionOrderPositionId: string;
    accountId?: Nullable<string>;
    status: ProductionPlanningProductionOrderPositionEventStatusEnum;
    processId: string;
    roomId?: Nullable<string>;
    equipmentId?: Nullable<string>;
    startAt?: Nullable<GraphQLISODateTime>;
    endAt?: Nullable<GraphQLISODateTime>;
    typeStop: ProductionPlanningProductionOrderPositionEventTypeStopEnum;
    issueTypeId?: Nullable<string>;
    totalDuration?: Nullable<GraphQLInt>;
    observations?: Nullable<GraphQLString>;
    totalWeight?: Nullable<GraphQLInt>;
}

export interface ProductionPlanningUpdateProductionOrderPositionEventByIdInput {
    id: string;
    productionOrderPositionId?: Nullable<string>;
    accountId?: Nullable<string>;
    status?: Nullable<ProductionPlanningProductionOrderPositionEventStatusEnum>;
    processId?: Nullable<string>;
    roomId?: Nullable<string>;
    equipmentId?: Nullable<string>;
    startAt?: Nullable<GraphQLISODateTime>;
    endAt?: Nullable<GraphQLISODateTime>;
    typeStop?: Nullable<ProductionPlanningProductionOrderPositionEventTypeStopEnum>;
    issueTypeId?: Nullable<string>;
    totalDuration?: Nullable<GraphQLInt>;
    observations?: Nullable<GraphQLString>;
    totalWeight?: Nullable<GraphQLInt>;
}

export interface ProductionPlanningUpdateProductionOrderPositionEventsInput {
    id?: Nullable<string>;
    productionOrderPositionId?: Nullable<string>;
    accountId?: Nullable<string>;
    status?: Nullable<ProductionPlanningProductionOrderPositionEventStatusEnum>;
    processId?: Nullable<string>;
    roomId?: Nullable<string>;
    equipmentId?: Nullable<string>;
    startAt?: Nullable<GraphQLISODateTime>;
    endAt?: Nullable<GraphQLISODateTime>;
    typeStop?: Nullable<ProductionPlanningProductionOrderPositionEventTypeStopEnum>;
    issueTypeId?: Nullable<string>;
    totalDuration?: Nullable<GraphQLInt>;
    observations?: Nullable<GraphQLString>;
    totalWeight?: Nullable<GraphQLInt>;
}

export interface ProductionPlanningCreateProductionOrderPositionInput {
    id: string;
    productionOrderHeaderId: string;
    batch?: Nullable<GraphQLString>;
    roomIds?: Nullable<string[]>;
    equipments?: Nullable<JSON>;
    startDate?: Nullable<GraphQLISODateTime>;
    endDate?: Nullable<GraphQLISODateTime>;
    totalEstimatedWeight?: Nullable<GraphQLInt>;
    accountIds?: Nullable<string[]>;
}

export interface ProductionPlanningUpdateProductionOrderPositionByIdInput {
    id: string;
    productionOrderHeaderId?: Nullable<string>;
    batch?: Nullable<GraphQLString>;
    roomIds?: Nullable<string[]>;
    equipments?: Nullable<JSON>;
    startDate?: Nullable<GraphQLISODateTime>;
    endDate?: Nullable<GraphQLISODateTime>;
    totalEstimatedWeight?: Nullable<GraphQLInt>;
    accountIds?: Nullable<string[]>;
}

export interface ProductionPlanningUpdateProductionOrderPositionsInput {
    id?: Nullable<string>;
    productionOrderHeaderId?: Nullable<string>;
    batch?: Nullable<GraphQLString>;
    roomIds?: Nullable<string[]>;
    equipments?: Nullable<JSON>;
    startDate?: Nullable<GraphQLISODateTime>;
    endDate?: Nullable<GraphQLISODateTime>;
    totalEstimatedWeight?: Nullable<GraphQLInt>;
    accountIds?: Nullable<string[]>;
}

export interface ProductionPlanningCreateRoomInput {
    id: string;
    name: GraphQLString;
    productionCenterId: string;
}

export interface ProductionPlanningUpdateRoomByIdInput {
    id: string;
    name?: Nullable<GraphQLString>;
    productionCenterId?: Nullable<string>;
}

export interface ProductionPlanningUpdateRoomsInput {
    id?: Nullable<string>;
    name?: Nullable<GraphQLString>;
    productionCenterId?: Nullable<string>;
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
    accountId?: Nullable<string>;
    visibility: GraphQLString;
    tenantId?: Nullable<string>;
    lastRunAt?: Nullable<GraphQLISODateTime>;
    lastRowCount?: Nullable<GraphQLInt>;
    favoriteIds?: Nullable<string[]>;
}

export interface ReportingUpdateReportByIdInput {
    id: string;
    definitionKey?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    description?: Nullable<GraphQLString>;
    categoryId?: Nullable<string>;
    owner?: Nullable<GraphQLString>;
    updateFrequency?: Nullable<GraphQLString>;
    selection?: Nullable<JSON>;
    isSystem?: Nullable<GraphQLBoolean>;
    accountId?: Nullable<string>;
    visibility?: Nullable<GraphQLString>;
    tenantId?: Nullable<string>;
    lastRunAt?: Nullable<GraphQLISODateTime>;
    lastRowCount?: Nullable<GraphQLInt>;
    favoriteIds?: Nullable<string[]>;
}

export interface ReportingUpdateReportsInput {
    id?: Nullable<string>;
    definitionKey?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    description?: Nullable<GraphQLString>;
    categoryId?: Nullable<string>;
    owner?: Nullable<GraphQLString>;
    updateFrequency?: Nullable<GraphQLString>;
    selection?: Nullable<JSON>;
    isSystem?: Nullable<GraphQLBoolean>;
    accountId?: Nullable<string>;
    visibility?: Nullable<GraphQLString>;
    tenantId?: Nullable<string>;
    lastRunAt?: Nullable<GraphQLISODateTime>;
    lastRowCount?: Nullable<GraphQLInt>;
    favoriteIds?: Nullable<string[]>;
}

export interface ReportingExecuteReportInput {
    definitionKey: GraphQLString;
    selection: JSON;
    params?: Nullable<JSON>;
    pagination?: Nullable<JSON>;
    sort?: Nullable<JSON>;
    filters?: Nullable<JSON>;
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
}

export interface ToolsUpdateCustomFieldDefinitionByIdInput {
    id: string;
    key?: Nullable<GraphQLString>;
    groupId?: Nullable<string>;
    labelI18n?: Nullable<JSON>;
    type?: Nullable<ToolsCustomFieldDefinitionTypeEnum>;
    scale?: Nullable<GraphQLInt>;
    required?: Nullable<GraphQLBoolean>;
    searchable?: Nullable<GraphQLBoolean>;
    filterable?: Nullable<GraphQLBoolean>;
}

export interface ToolsUpdateCustomFieldDefinitionsInput {
    id?: Nullable<string>;
    key?: Nullable<GraphQLString>;
    groupId?: Nullable<string>;
    labelI18n?: Nullable<JSON>;
    type?: Nullable<ToolsCustomFieldDefinitionTypeEnum>;
    scale?: Nullable<GraphQLInt>;
    required?: Nullable<GraphQLBoolean>;
    searchable?: Nullable<GraphQLBoolean>;
    filterable?: Nullable<GraphQLBoolean>;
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
    entityTypes?: Nullable<GraphQLString[]>;
}

export interface ToolsUpdateCustomFieldGroupByIdInput {
    id: string;
    code?: Nullable<GraphQLString>;
    labelI18n?: Nullable<JSON>;
    sort?: Nullable<GraphQLInt>;
    icon?: Nullable<GraphQLString>;
    entityTypes?: Nullable<GraphQLString[]>;
}

export interface ToolsUpdateCustomFieldGroupsInput {
    id?: Nullable<string>;
    code?: Nullable<GraphQLString>;
    labelI18n?: Nullable<JSON>;
    sort?: Nullable<GraphQLInt>;
    icon?: Nullable<GraphQLString>;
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

export interface QueryStatementInput {
    where?: Nullable<JSON>;
    relations?: Nullable<JSON>;
    order?: Nullable<JSON>;
    aggregation?: Nullable<JSON>;
    limit?: Nullable<GraphQLInt>;
    offset?: Nullable<GraphQLInt>;
}

export interface BillerBillingCycle {
    id: string;
    rowId: GraphQLInt;
    code: GraphQLString;
    name: GraphQLString;
    isActive: GraphQLBoolean;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface IQuery {
    billerFindBillingCycle(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingCycle> | Promise<Nullable<BillerBillingCycle>>;
    billerFindBillingCycleById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingCycle> | Promise<Nullable<BillerBillingCycle>>;
    billerGetBillingCycles(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingCycle>[] | Promise<Nullable<BillerBillingCycle>[]>;
    billerPaginateBillingCycles(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    billerFindBillingPeriod(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingPeriod> | Promise<Nullable<BillerBillingPeriod>>;
    billerFindBillingPeriodById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingPeriod> | Promise<Nullable<BillerBillingPeriod>>;
    billerGetBillingPeriods(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingPeriod>[] | Promise<Nullable<BillerBillingPeriod>[]>;
    billerPaginateBillingPeriods(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    billerFindBillingRunError(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingRunError> | Promise<Nullable<BillerBillingRunError>>;
    billerFindBillingRunErrorById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingRunError> | Promise<Nullable<BillerBillingRunError>>;
    billerGetBillingRunErrors(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingRunError>[] | Promise<Nullable<BillerBillingRunError>[]>;
    billerPaginateBillingRunErrors(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    billerFindBillingRunStage(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingRunStage> | Promise<Nullable<BillerBillingRunStage>>;
    billerFindBillingRunStageById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingRunStage> | Promise<Nullable<BillerBillingRunStage>>;
    billerGetBillingRunStages(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingRunStage>[] | Promise<Nullable<BillerBillingRunStage>[]>;
    billerPaginateBillingRunStages(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    billerFindBillingRun(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingRun> | Promise<Nullable<BillerBillingRun>>;
    billerFindBillingRunById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingRun> | Promise<Nullable<BillerBillingRun>>;
    billerGetBillingRuns(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingRun>[] | Promise<Nullable<BillerBillingRun>[]>;
    billerPaginateBillingRuns(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    billerFindCharge(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerCharge> | Promise<Nullable<BillerCharge>>;
    billerFindChargeById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerCharge> | Promise<Nullable<BillerCharge>>;
    billerGetCharges(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerCharge>[] | Promise<Nullable<BillerCharge>[]>;
    billerPaginateCharges(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    billerFindCustomer(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerCustomer> | Promise<Nullable<BillerCustomer>>;
    billerFindCustomerById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerCustomer> | Promise<Nullable<BillerCustomer>>;
    billerGetCustomers(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerCustomer>[] | Promise<Nullable<BillerCustomer>[]>;
    billerPaginateCustomers(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    billerFindDevice(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerDevice> | Promise<Nullable<BillerDevice>>;
    billerFindDeviceById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerDevice> | Promise<Nullable<BillerDevice>>;
    billerGetDevices(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerDevice>[] | Promise<Nullable<BillerDevice>[]>;
    billerPaginateDevices(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    billerFindInvoiceLine(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerInvoiceLine> | Promise<Nullable<BillerInvoiceLine>>;
    billerFindInvoiceLineById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerInvoiceLine> | Promise<Nullable<BillerInvoiceLine>>;
    billerGetInvoiceLines(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerInvoiceLine>[] | Promise<Nullable<BillerInvoiceLine>[]>;
    billerPaginateInvoiceLines(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    billerFindInvoice(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerInvoice> | Promise<Nullable<BillerInvoice>>;
    billerFindInvoiceById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerInvoice> | Promise<Nullable<BillerInvoice>>;
    billerGetInvoices(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerInvoice>[] | Promise<Nullable<BillerInvoice>[]>;
    billerPaginateInvoices(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    billerFindRemittance(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerRemittance> | Promise<Nullable<BillerRemittance>>;
    billerFindRemittanceById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerRemittance> | Promise<Nullable<BillerRemittance>>;
    billerGetRemittances(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerRemittance>[] | Promise<Nullable<BillerRemittance>[]>;
    billerPaginateRemittances(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    billerFindService(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerService> | Promise<Nullable<BillerService>>;
    billerFindServiceById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerService> | Promise<Nullable<BillerService>>;
    billerGetServices(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerService>[] | Promise<Nullable<BillerService>[]>;
    billerPaginateServices(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    billerFindTariff(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerTariff> | Promise<Nullable<BillerTariff>>;
    billerFindTariffById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerTariff> | Promise<Nullable<BillerTariff>>;
    billerGetTariffs(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerTariff>[] | Promise<Nullable<BillerTariff>[]>;
    billerPaginateTariffs(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    billerFindTransit(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerTransit> | Promise<Nullable<BillerTransit>>;
    billerFindTransitById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerTransit> | Promise<Nullable<BillerTransit>>;
    billerGetTransits(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerTransit>[] | Promise<Nullable<BillerTransit>[]>;
    billerPaginateTransits(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    businessPartnerPortalFindBusinessPartner(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalBusinessPartner> | Promise<Nullable<BusinessPartnerPortalBusinessPartner>>;
    businessPartnerPortalFindBusinessPartnerById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalBusinessPartner> | Promise<Nullable<BusinessPartnerPortalBusinessPartner>>;
    businessPartnerPortalGetBusinessPartners(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalBusinessPartner>[] | Promise<Nullable<BusinessPartnerPortalBusinessPartner>[]>;
    businessPartnerPortalPaginateBusinessPartners(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    businessPartnerPortalFindPartnerContact(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPartnerContact> | Promise<Nullable<BusinessPartnerPortalPartnerContact>>;
    businessPartnerPortalFindPartnerContactById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPartnerContact> | Promise<Nullable<BusinessPartnerPortalPartnerContact>>;
    businessPartnerPortalGetPartnerContacts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPartnerContact>[] | Promise<Nullable<BusinessPartnerPortalPartnerContact>[]>;
    businessPartnerPortalPaginatePartnerContacts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    businessPartnerPortalPaginatePartnerContactTenant(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPartnerContact>[] | Promise<Nullable<BusinessPartnerPortalPartnerContact>[]>;
    businessPartnerPortalFindByIdPartnerContactTenant(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPartnerContact>[] | Promise<Nullable<BusinessPartnerPortalPartnerContact>[]>;
    businessPartnerPortalFindPaymentCollectionMode(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPaymentCollectionMode> | Promise<Nullable<BusinessPartnerPortalPaymentCollectionMode>>;
    businessPartnerPortalFindPaymentCollectionModeById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPaymentCollectionMode> | Promise<Nullable<BusinessPartnerPortalPaymentCollectionMode>>;
    businessPartnerPortalGetPaymentCollectionModes(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPaymentCollectionMode>[] | Promise<Nullable<BusinessPartnerPortalPaymentCollectionMode>[]>;
    businessPartnerPortalPaginatePaymentCollectionModes(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    businessPartnerPortalFindPaymentMode(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPaymentMode> | Promise<Nullable<BusinessPartnerPortalPaymentMode>>;
    businessPartnerPortalFindPaymentModeById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPaymentMode> | Promise<Nullable<BusinessPartnerPortalPaymentMode>>;
    businessPartnerPortalGetPaymentModes(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPaymentMode>[] | Promise<Nullable<BusinessPartnerPortalPaymentMode>[]>;
    businessPartnerPortalPaginatePaymentModes(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    businessPartnerPortalFindPurchaseInvoiceHeader(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPurchaseInvoiceHeader> | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>>;
    businessPartnerPortalFindPurchaseInvoiceHeaderById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPurchaseInvoiceHeader> | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>>;
    businessPartnerPortalGetPurchaseInvoiceHeaders(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>[] | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>[]>;
    businessPartnerPortalPaginatePurchaseInvoiceHeaders(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    businessPartnerPortalFindPurchaseInvoicePosition(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPurchaseInvoicePosition> | Promise<Nullable<BusinessPartnerPortalPurchaseInvoicePosition>>;
    businessPartnerPortalFindPurchaseInvoicePositionById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPurchaseInvoicePosition> | Promise<Nullable<BusinessPartnerPortalPurchaseInvoicePosition>>;
    businessPartnerPortalGetPurchaseInvoicePositions(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPurchaseInvoicePosition>[] | Promise<Nullable<BusinessPartnerPortalPurchaseInvoicePosition>[]>;
    businessPartnerPortalPaginatePurchaseInvoicePositions(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    businessPartnerPortalFindSalesInvoiceHeader(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalSalesInvoiceHeader> | Promise<Nullable<BusinessPartnerPortalSalesInvoiceHeader>>;
    businessPartnerPortalFindSalesInvoiceHeaderById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalSalesInvoiceHeader> | Promise<Nullable<BusinessPartnerPortalSalesInvoiceHeader>>;
    businessPartnerPortalGetSalesInvoiceHeaders(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalSalesInvoiceHeader>[] | Promise<Nullable<BusinessPartnerPortalSalesInvoiceHeader>[]>;
    businessPartnerPortalPaginateSalesInvoiceHeaders(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    businessPartnerPortalFindSalesInvoicePosition(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalSalesInvoicePosition> | Promise<Nullable<BusinessPartnerPortalSalesInvoicePosition>>;
    businessPartnerPortalFindSalesInvoicePositionById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalSalesInvoicePosition> | Promise<Nullable<BusinessPartnerPortalSalesInvoicePosition>>;
    businessPartnerPortalGetSalesInvoicePositions(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalSalesInvoicePosition>[] | Promise<Nullable<BusinessPartnerPortalSalesInvoicePosition>[]>;
    businessPartnerPortalPaginateSalesInvoicePositions(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    businessPartnerPortalFindSupplierDocument(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalSupplierDocument> | Promise<Nullable<BusinessPartnerPortalSupplierDocument>>;
    businessPartnerPortalFindSupplierDocumentById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalSupplierDocument> | Promise<Nullable<BusinessPartnerPortalSupplierDocument>>;
    businessPartnerPortalGetSupplierDocuments(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalSupplierDocument>[] | Promise<Nullable<BusinessPartnerPortalSupplierDocument>[]>;
    businessPartnerPortalPaginateSupplierDocuments(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    businessPartnerPortalPaginateSupplierDocumentTenant(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalSupplierDocument>[] | Promise<Nullable<BusinessPartnerPortalSupplierDocument>[]>;
    businessPartnerPortalFindByIdSupplierDocumentTenant(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalSupplierDocument>[] | Promise<Nullable<BusinessPartnerPortalSupplierDocument>[]>;
    commonFindCountry(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<CommonCountry> | Promise<Nullable<CommonCountry>>;
    commonFindCountryById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<CommonCountry> | Promise<Nullable<CommonCountry>>;
    commonGetCountries(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<CommonCountry>[] | Promise<Nullable<CommonCountry>[]>;
    commonPaginateCountries(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    commonAdministrativeAreasCountry(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<CommonCountry>[] | Promise<Nullable<CommonCountry>[]>;
    commonFindLang(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<CommonLang> | Promise<Nullable<CommonLang>>;
    commonFindLangById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<CommonLang> | Promise<Nullable<CommonLang>>;
    commonGetLangs(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<CommonLang>[] | Promise<Nullable<CommonLang>[]>;
    commonPaginateLangs(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    dashboardMyLayoutLayout(): Nullable<DashboardLayout> | Promise<Nullable<DashboardLayout>>;
    hubFindAppAccount(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<HubAppAccount> | Promise<Nullable<HubAppAccount>>;
    hubFindAppAccountById(appId?: Nullable<string>, accountId?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<HubAppAccount> | Promise<Nullable<HubAppAccount>>;
    hubGetAppsAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<HubAppAccount>[] | Promise<Nullable<HubAppAccount>[]>;
    hubPaginateAppsAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    hubFindApp(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<HubApp> | Promise<Nullable<HubApp>>;
    hubFindAppById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<HubApp> | Promise<Nullable<HubApp>>;
    hubGetApps(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<HubApp>[] | Promise<Nullable<HubApp>[]>;
    hubPaginateApps(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    hubMyPreferencesApp(): HubAppPreference[] | Promise<HubAppPreference[]>;
    iamFindAccount(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamAccount> | Promise<Nullable<IamAccount>>;
    iamFindAccountById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<IamAccount> | Promise<Nullable<IamAccount>>;
    iamGetAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamAccount>[] | Promise<Nullable<IamAccount>[]>;
    iamPaginateAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    iamCountAccount(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<number> | Promise<Nullable<number>>;
    iamMeAccount(): IamAccount | Promise<IamAccount>;
    iamCheckPasswordMeAccount(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamAccount>[] | Promise<Nullable<IamAccount>[]>;
    iamCheckUniqueUsernameAccount(username: string, avoidUsernames?: Nullable<string[]>): boolean | Promise<boolean>;
    iamCheckUniqueEmailAccount(email: string, avoidEmails?: Nullable<string[]>): boolean | Promise<boolean>;
    iamPaginateWithTenantConstraintAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamAccount>[] | Promise<Nullable<IamAccount>[]>;
    iamFindBoundedContext(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamBoundedContext> | Promise<Nullable<IamBoundedContext>>;
    iamFindBoundedContextById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<IamBoundedContext> | Promise<Nullable<IamBoundedContext>>;
    iamGetBoundedContexts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamBoundedContext>[] | Promise<Nullable<IamBoundedContext>[]>;
    iamPaginateBoundedContexts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    iamFindPermissionRole(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermissionRole> | Promise<Nullable<IamPermissionRole>>;
    iamFindPermissionRoleById(permissionId?: Nullable<string>, roleId?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermissionRole> | Promise<Nullable<IamPermissionRole>>;
    iamGetPermissionsRoles(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermissionRole>[] | Promise<Nullable<IamPermissionRole>[]>;
    iamPaginatePermissionsRoles(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    iamFindPermission(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermission> | Promise<Nullable<IamPermission>>;
    iamFindPermissionById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermission> | Promise<Nullable<IamPermission>>;
    iamGetPermissions(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermission>[] | Promise<Nullable<IamPermission>[]>;
    iamPaginatePermissions(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    iamFindRoleAccount(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamRoleAccount> | Promise<Nullable<IamRoleAccount>>;
    iamFindRoleAccountById(roleId?: Nullable<string>, accountId?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<IamRoleAccount> | Promise<Nullable<IamRoleAccount>>;
    iamGetRolesAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamRoleAccount>[] | Promise<Nullable<IamRoleAccount>[]>;
    iamPaginateRolesAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    iamFindRole(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamRole> | Promise<Nullable<IamRole>>;
    iamFindRoleById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<IamRole> | Promise<Nullable<IamRole>>;
    iamGetRoles(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamRole>[] | Promise<Nullable<IamRole>[]>;
    iamPaginateRoles(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    iamFindTag(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTag> | Promise<Nullable<IamTag>>;
    iamFindTagById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTag> | Promise<Nullable<IamTag>>;
    iamGetTags(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTag>[] | Promise<Nullable<IamTag>[]>;
    iamPaginateTags(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    iamFindTenantAccount(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenantAccount> | Promise<Nullable<IamTenantAccount>>;
    iamFindTenantAccountById(tenantId?: Nullable<string>, accountId?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenantAccount> | Promise<Nullable<IamTenantAccount>>;
    iamGetTenantsAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenantAccount>[] | Promise<Nullable<IamTenantAccount>[]>;
    iamPaginateTenantsAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    iamFindTenant(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenant> | Promise<Nullable<IamTenant>>;
    iamFindTenantById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenant> | Promise<Nullable<IamTenant>>;
    iamGetTenants(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenant>[] | Promise<Nullable<IamTenant>[]>;
    iamPaginateTenants(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    iamGetWithTenantConstraintTenants(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenant>[] | Promise<Nullable<IamTenant>[]>;
    iamPaginateWithTenantConstraintTenants(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenant>[] | Promise<Nullable<IamTenant>[]>;
    iamFindUser(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamUser> | Promise<Nullable<IamUser>>;
    iamFindUserById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<IamUser> | Promise<Nullable<IamUser>>;
    iamGetUsers(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamUser>[] | Promise<Nullable<IamUser>[]>;
    iamPaginateUsers(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    iamCountUser(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<number> | Promise<Nullable<number>>;
    northwindFindShipment(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<NorthwindShipment> | Promise<Nullable<NorthwindShipment>>;
    northwindFindShipmentById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<NorthwindShipment> | Promise<Nullable<NorthwindShipment>>;
    northwindGetShipments(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<NorthwindShipment>[] | Promise<Nullable<NorthwindShipment>[]>;
    northwindPaginateShipments(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    oAuthFindAccessToken(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthAccessToken> | Promise<Nullable<OAuthAccessToken>>;
    oAuthFindAccessTokenById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthAccessToken> | Promise<Nullable<OAuthAccessToken>>;
    oAuthGetAccessTokens(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthAccessToken>[] | Promise<Nullable<OAuthAccessToken>[]>;
    oAuthPaginateAccessTokens(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    oAuthCountAccessToken(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<number> | Promise<Nullable<number>>;
    oAuthFindApplicationClient(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthApplicationClient> | Promise<Nullable<OAuthApplicationClient>>;
    oAuthFindApplicationClientById(applicationId?: Nullable<string>, clientId?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthApplicationClient> | Promise<Nullable<OAuthApplicationClient>>;
    oAuthGetApplicationsClients(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthApplicationClient>[] | Promise<Nullable<OAuthApplicationClient>[]>;
    oAuthPaginateApplicationsClients(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    oAuthFindApplication(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthApplication> | Promise<Nullable<OAuthApplication>>;
    oAuthFindApplicationById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthApplication> | Promise<Nullable<OAuthApplication>>;
    oAuthGetApplications(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthApplication>[] | Promise<Nullable<OAuthApplication>[]>;
    oAuthPaginateApplications(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    oAuthFindAuthorizationCode(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthAuthorizationCode> | Promise<Nullable<OAuthAuthorizationCode>>;
    oAuthFindAuthorizationCodeById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthAuthorizationCode> | Promise<Nullable<OAuthAuthorizationCode>>;
    oAuthGetAuthorizationCodes(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthAuthorizationCode>[] | Promise<Nullable<OAuthAuthorizationCode>[]>;
    oAuthPaginateAuthorizationCodes(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    oAuthFindClient(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthClient> | Promise<Nullable<OAuthClient>>;
    oAuthFindClientById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthClient> | Promise<Nullable<OAuthClient>>;
    oAuthGetClients(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthClient>[] | Promise<Nullable<OAuthClient>[]>;
    oAuthPaginateClients(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    oAuthFindCredential(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthCredential> | Promise<Nullable<OAuthCredential>>;
    oAuthFindCredentialById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthCredential> | Promise<Nullable<OAuthCredential>>;
    oAuthGetCredentials(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthCredential>[] | Promise<Nullable<OAuthCredential>[]>;
    oAuthPaginateCredentials(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    oAuthFindRefreshToken(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthRefreshToken> | Promise<Nullable<OAuthRefreshToken>>;
    oAuthFindRefreshTokenById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthRefreshToken> | Promise<Nullable<OAuthRefreshToken>>;
    oAuthGetRefreshTokens(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthRefreshToken>[] | Promise<Nullable<OAuthRefreshToken>[]>;
    oAuthPaginateRefreshTokens(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    oAuthFindScope(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthScope> | Promise<Nullable<OAuthScope>>;
    oAuthFindScopeById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthScope> | Promise<Nullable<OAuthScope>>;
    oAuthGetScopes(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthScope>[] | Promise<Nullable<OAuthScope>[]>;
    oAuthPaginateScopes(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    partnerFindPartnerReplica(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<PartnerPartnerReplica> | Promise<Nullable<PartnerPartnerReplica>>;
    partnerFindPartnerReplicaById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<PartnerPartnerReplica> | Promise<Nullable<PartnerPartnerReplica>>;
    partnerGetPartnerReplicas(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<PartnerPartnerReplica>[] | Promise<Nullable<PartnerPartnerReplica>[]>;
    partnerPaginatePartnerReplicas(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    productionPlanningFindAccountProductionOrderPosition(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningAccountProductionOrderPosition> | Promise<Nullable<ProductionPlanningAccountProductionOrderPosition>>;
    productionPlanningFindAccountProductionOrderPositionById(accountId?: Nullable<string>, productionOrderPositionId?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningAccountProductionOrderPosition> | Promise<Nullable<ProductionPlanningAccountProductionOrderPosition>>;
    productionPlanningGetAccountsProductionOrderPositions(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningAccountProductionOrderPosition>[] | Promise<Nullable<ProductionPlanningAccountProductionOrderPosition>[]>;
    productionPlanningPaginateAccountsProductionOrderPositions(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    productionPlanningFindEquipmentFormat(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningEquipmentFormat> | Promise<Nullable<ProductionPlanningEquipmentFormat>>;
    productionPlanningFindEquipmentFormatById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningEquipmentFormat> | Promise<Nullable<ProductionPlanningEquipmentFormat>>;
    productionPlanningGetEquipmentFormats(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningEquipmentFormat>[] | Promise<Nullable<ProductionPlanningEquipmentFormat>[]>;
    productionPlanningPaginateEquipmentFormats(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    productionPlanningFindEquipmentProcess(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningEquipmentProcess> | Promise<Nullable<ProductionPlanningEquipmentProcess>>;
    productionPlanningFindEquipmentProcessById(equipmentId?: Nullable<string>, processId?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningEquipmentProcess> | Promise<Nullable<ProductionPlanningEquipmentProcess>>;
    productionPlanningGetEquipmentsProcesses(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningEquipmentProcess>[] | Promise<Nullable<ProductionPlanningEquipmentProcess>[]>;
    productionPlanningPaginateEquipmentsProcesses(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    productionPlanningFindEquipment(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningEquipment> | Promise<Nullable<ProductionPlanningEquipment>>;
    productionPlanningFindEquipmentById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningEquipment> | Promise<Nullable<ProductionPlanningEquipment>>;
    productionPlanningGetEquipments(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningEquipment>[] | Promise<Nullable<ProductionPlanningEquipment>[]>;
    productionPlanningPaginateEquipments(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    productionPlanningFindIssueType(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningIssueType> | Promise<Nullable<ProductionPlanningIssueType>>;
    productionPlanningFindIssueTypeById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningIssueType> | Promise<Nullable<ProductionPlanningIssueType>>;
    productionPlanningGetIssueTypes(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningIssueType>[] | Promise<Nullable<ProductionPlanningIssueType>[]>;
    productionPlanningPaginateIssueTypes(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    productionPlanningFindProcess(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProcess> | Promise<Nullable<ProductionPlanningProcess>>;
    productionPlanningFindProcessById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProcess> | Promise<Nullable<ProductionPlanningProcess>>;
    productionPlanningGetProcesses(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProcess>[] | Promise<Nullable<ProductionPlanningProcess>[]>;
    productionPlanningPaginateProcesses(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    productionPlanningFindProduct(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProduct> | Promise<Nullable<ProductionPlanningProduct>>;
    productionPlanningFindProductById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProduct> | Promise<Nullable<ProductionPlanningProduct>>;
    productionPlanningGetProducts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProduct>[] | Promise<Nullable<ProductionPlanningProduct>[]>;
    productionPlanningPaginateProducts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    productionPlanningFindProductionCenter(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProductionCenter> | Promise<Nullable<ProductionPlanningProductionCenter>>;
    productionPlanningFindProductionCenterById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProductionCenter> | Promise<Nullable<ProductionPlanningProductionCenter>>;
    productionPlanningGetProductionCenters(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProductionCenter>[] | Promise<Nullable<ProductionPlanningProductionCenter>[]>;
    productionPlanningPaginateProductionCenters(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    productionPlanningFindProductionOrderHeader(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProductionOrderHeader> | Promise<Nullable<ProductionPlanningProductionOrderHeader>>;
    productionPlanningFindProductionOrderHeaderById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProductionOrderHeader> | Promise<Nullable<ProductionPlanningProductionOrderHeader>>;
    productionPlanningGetProductionOrderHeaders(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProductionOrderHeader>[] | Promise<Nullable<ProductionPlanningProductionOrderHeader>[]>;
    productionPlanningPaginateProductionOrderHeaders(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    productionPlanningFindProductionOrderPositionEvent(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProductionOrderPositionEvent> | Promise<Nullable<ProductionPlanningProductionOrderPositionEvent>>;
    productionPlanningFindProductionOrderPositionEventById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProductionOrderPositionEvent> | Promise<Nullable<ProductionPlanningProductionOrderPositionEvent>>;
    productionPlanningGetProductionOrderPositionEvents(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProductionOrderPositionEvent>[] | Promise<Nullable<ProductionPlanningProductionOrderPositionEvent>[]>;
    productionPlanningPaginateProductionOrderPositionEvents(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    productionPlanningGetEventsByAccountProductionOrderPositionEvent(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProductionOrderPositionEvent>[] | Promise<Nullable<ProductionPlanningProductionOrderPositionEvent>[]>;
    productionPlanningFindProductionOrderPosition(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProductionOrderPosition> | Promise<Nullable<ProductionPlanningProductionOrderPosition>>;
    productionPlanningFindProductionOrderPositionById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProductionOrderPosition> | Promise<Nullable<ProductionPlanningProductionOrderPosition>>;
    productionPlanningGetProductionOrderPositions(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProductionOrderPosition>[] | Promise<Nullable<ProductionPlanningProductionOrderPosition>[]>;
    productionPlanningPaginateProductionOrderPositions(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    productionPlanningGetOperatorAccountsProductionOrderPosition(): Nullable<ProductionPlanningOperatorAccount>[] | Promise<Nullable<ProductionPlanningOperatorAccount>[]>;
    productionPlanningGetProcessesProductionOrderPosition(productionOrderPositionId: string): Nullable<ProductionPlanningProcess>[] | Promise<Nullable<ProductionPlanningProcess>[]>;
    productionPlanningFindRoom(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningRoom> | Promise<Nullable<ProductionPlanningRoom>>;
    productionPlanningFindRoomById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningRoom> | Promise<Nullable<ProductionPlanningRoom>>;
    productionPlanningGetRooms(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningRoom>[] | Promise<Nullable<ProductionPlanningRoom>[]>;
    productionPlanningPaginateRooms(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    queueManagerGetQueues(): QueueManagerQueueSummary[] | Promise<QueueManagerQueueSummary[]>;
    queueManagerFindQueue(name: string): Nullable<QueueManagerQueueSummary> | Promise<Nullable<QueueManagerQueueSummary>>;
    queueManagerPaginateJobs(queueName: string, status: string, page: number, pageSize: number): QueueManagerPaginatedJobs | Promise<QueueManagerPaginatedJobs>;
    queueManagerFindJob(queueName: string, jobId: string): Nullable<QueueManagerJob> | Promise<Nullable<QueueManagerJob>>;
    queueManagerGetRedisStats(): QueueManagerRedisStats | Promise<QueueManagerRedisStats>;
    queueManagerGetMetrics(queueName: string, type: string, start?: Nullable<number>, end?: Nullable<number>): QueueManagerMetrics | Promise<QueueManagerMetrics>;
    reportingFindReportCategory(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportCategory> | Promise<Nullable<ReportingReportCategory>>;
    reportingFindReportCategoryById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportCategory> | Promise<Nullable<ReportingReportCategory>>;
    reportingGetReportCategories(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportCategory>[] | Promise<Nullable<ReportingReportCategory>[]>;
    reportingPaginateReportCategories(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    reportingFindReportFavorite(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportFavorite> | Promise<Nullable<ReportingReportFavorite>>;
    reportingFindReportFavoriteById(reportId?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportFavorite> | Promise<Nullable<ReportingReportFavorite>>;
    reportingGetReportsFavorites(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportFavorite>[] | Promise<Nullable<ReportingReportFavorite>[]>;
    reportingPaginateReportsFavorites(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    reportingFindReport(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReport> | Promise<Nullable<ReportingReport>>;
    reportingFindReportById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReport> | Promise<Nullable<ReportingReport>>;
    reportingGetReports(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReport>[] | Promise<Nullable<ReportingReport>[]>;
    reportingPaginateReports(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    reportingGetReportingCatalogReport(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReport>[] | Promise<Nullable<ReportingReport>[]>;
    sapIntegrationFindSapEventLog(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapEventLog> | Promise<Nullable<SapIntegrationSapEventLog>>;
    sapIntegrationFindSapEventLogById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapEventLog> | Promise<Nullable<SapIntegrationSapEventLog>>;
    sapIntegrationGetSapEventLogs(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapEventLog>[] | Promise<Nullable<SapIntegrationSapEventLog>[]>;
    sapIntegrationPaginateSapEventLogs(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    sapIntegrationFindSapSyncError(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncError> | Promise<Nullable<SapIntegrationSapSyncError>>;
    sapIntegrationFindSapSyncErrorById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncError> | Promise<Nullable<SapIntegrationSapSyncError>>;
    sapIntegrationGetSapSyncErrors(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncError>[] | Promise<Nullable<SapIntegrationSapSyncError>[]>;
    sapIntegrationPaginateSapSyncErrors(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    sapIntegrationFindSapSyncState(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncState> | Promise<Nullable<SapIntegrationSapSyncState>>;
    sapIntegrationFindSapSyncStateById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncState> | Promise<Nullable<SapIntegrationSapSyncState>>;
    sapIntegrationGetSapSyncStates(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncState>[] | Promise<Nullable<SapIntegrationSapSyncState>[]>;
    sapIntegrationPaginateSapSyncStates(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    storageAccountGetBase64FileFileManager(file: StorageAccountFileManagerFileInput): Nullable<StorageAccountFileManagerBase64> | Promise<Nullable<StorageAccountFileManagerBase64>>;
    storageAccountGetBase64FilesFileManager(files: StorageAccountFileManagerFileInput[]): Nullable<Nullable<StorageAccountFileManagerBase64>[]> | Promise<Nullable<Nullable<StorageAccountFileManagerBase64>[]>>;
    toolsFindCustomFieldDefinition(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldDefinition> | Promise<Nullable<ToolsCustomFieldDefinition>>;
    toolsFindCustomFieldDefinitionById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldDefinition> | Promise<Nullable<ToolsCustomFieldDefinition>>;
    toolsGetCustomFieldDefinitions(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldDefinition>[] | Promise<Nullable<ToolsCustomFieldDefinition>[]>;
    toolsPaginateCustomFieldDefinitions(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    toolsFindCustomFieldEntity(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldEntity> | Promise<Nullable<ToolsCustomFieldEntity>>;
    toolsFindCustomFieldEntityById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldEntity> | Promise<Nullable<ToolsCustomFieldEntity>>;
    toolsGetCustomFieldEntities(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldEntity>[] | Promise<Nullable<ToolsCustomFieldEntity>[]>;
    toolsPaginateCustomFieldEntities(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    toolsFindCustomFieldGroup(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldGroup> | Promise<Nullable<ToolsCustomFieldGroup>>;
    toolsFindCustomFieldGroupById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldGroup> | Promise<Nullable<ToolsCustomFieldGroup>>;
    toolsGetCustomFieldGroups(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldGroup>[] | Promise<Nullable<ToolsCustomFieldGroup>[]>;
    toolsPaginateCustomFieldGroups(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    toolsFindCustomFieldOption(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldOption> | Promise<Nullable<ToolsCustomFieldOption>>;
    toolsFindCustomFieldOptionById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldOption> | Promise<Nullable<ToolsCustomFieldOption>>;
    toolsGetCustomFieldOptions(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldOption>[] | Promise<Nullable<ToolsCustomFieldOption>[]>;
    toolsPaginateCustomFieldOptions(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    toolsFindKeyValue(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsKeyValue> | Promise<Nullable<ToolsKeyValue>>;
    toolsFindKeyValueById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsKeyValue> | Promise<Nullable<ToolsKeyValue>>;
    toolsGetKeyValues(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsKeyValue>[] | Promise<Nullable<ToolsKeyValue>[]>;
    toolsPaginateKeyValues(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    toolsFindMigration(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsMigration> | Promise<Nullable<ToolsMigration>>;
    toolsFindMigrationById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsMigration> | Promise<Nullable<ToolsMigration>>;
    toolsGetMigrations(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsMigration>[] | Promise<Nullable<ToolsMigration>[]>;
    toolsPaginateMigrations(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    toolsFindProcedure(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsProcedure> | Promise<Nullable<ToolsProcedure>>;
    toolsFindProcedureById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsProcedure> | Promise<Nullable<ToolsProcedure>>;
    toolsGetProcedures(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsProcedure>[] | Promise<Nullable<ToolsProcedure>[]>;
    toolsPaginateProcedures(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    coreGetLangs(): Nullable<CoreLang>[] | Promise<Nullable<CoreLang>[]>;
    coreGetFallbackLang(): Nullable<CoreLang> | Promise<Nullable<CoreLang>>;
    coreGetSearchKeyLang(): Nullable<CoreSearchKeyLang> | Promise<Nullable<CoreSearchKeyLang>>;
    coreGetBase64FromFile(relativePathSegments: GraphQLString[], filename: GraphQLString): Nullable<GraphQLString> | Promise<Nullable<GraphQLString>>;
    hello(): Nullable<string> | Promise<Nullable<string>>;
}

export interface IMutation {
    billerCreateBillingCycle(payload: BillerCreateBillingCycleInput): Nullable<BillerBillingCycle> | Promise<Nullable<BillerBillingCycle>>;
    billerCreateBillingCycles(payload: Nullable<BillerCreateBillingCycleInput>[]): boolean | Promise<boolean>;
    billerUpdateBillingCycleById(payload: BillerUpdateBillingCycleByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingCycle> | Promise<Nullable<BillerBillingCycle>>;
    billerUpdateBillingCycles(payload: BillerUpdateBillingCyclesInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingCycle>[] | Promise<Nullable<BillerBillingCycle>[]>;
    billerDeleteBillingCycleById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingCycle> | Promise<Nullable<BillerBillingCycle>>;
    billerDeleteBillingCycles(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingCycle>[] | Promise<Nullable<BillerBillingCycle>[]>;
    billerCreateBillingPeriod(payload: BillerCreateBillingPeriodInput): Nullable<BillerBillingPeriod> | Promise<Nullable<BillerBillingPeriod>>;
    billerCreateBillingPeriods(payload: Nullable<BillerCreateBillingPeriodInput>[]): boolean | Promise<boolean>;
    billerUpdateBillingPeriodById(payload: BillerUpdateBillingPeriodByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingPeriod> | Promise<Nullable<BillerBillingPeriod>>;
    billerUpdateBillingPeriods(payload: BillerUpdateBillingPeriodsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingPeriod>[] | Promise<Nullable<BillerBillingPeriod>[]>;
    billerDeleteBillingPeriodById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingPeriod> | Promise<Nullable<BillerBillingPeriod>>;
    billerDeleteBillingPeriods(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingPeriod>[] | Promise<Nullable<BillerBillingPeriod>[]>;
    billerCreateBillingRunError(payload: BillerCreateBillingRunErrorInput): Nullable<BillerBillingRunError> | Promise<Nullable<BillerBillingRunError>>;
    billerCreateBillingRunErrors(payload: Nullable<BillerCreateBillingRunErrorInput>[]): boolean | Promise<boolean>;
    billerUpdateBillingRunErrorById(payload: BillerUpdateBillingRunErrorByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingRunError> | Promise<Nullable<BillerBillingRunError>>;
    billerUpdateBillingRunErrors(payload: BillerUpdateBillingRunErrorsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingRunError>[] | Promise<Nullable<BillerBillingRunError>[]>;
    billerDeleteBillingRunErrorById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingRunError> | Promise<Nullable<BillerBillingRunError>>;
    billerDeleteBillingRunErrors(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingRunError>[] | Promise<Nullable<BillerBillingRunError>[]>;
    billerCreateBillingRunStage(payload: BillerCreateBillingRunStageInput): Nullable<BillerBillingRunStage> | Promise<Nullable<BillerBillingRunStage>>;
    billerCreateBillingRunStages(payload: Nullable<BillerCreateBillingRunStageInput>[]): boolean | Promise<boolean>;
    billerUpdateBillingRunStageById(payload: BillerUpdateBillingRunStageByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingRunStage> | Promise<Nullable<BillerBillingRunStage>>;
    billerUpdateBillingRunStages(payload: BillerUpdateBillingRunStagesInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingRunStage>[] | Promise<Nullable<BillerBillingRunStage>[]>;
    billerDeleteBillingRunStageById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingRunStage> | Promise<Nullable<BillerBillingRunStage>>;
    billerDeleteBillingRunStages(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingRunStage>[] | Promise<Nullable<BillerBillingRunStage>[]>;
    billerCreateBillingRun(payload: BillerCreateBillingRunInput): Nullable<BillerBillingRun> | Promise<Nullable<BillerBillingRun>>;
    billerCreateBillingRuns(payload: Nullable<BillerCreateBillingRunInput>[]): boolean | Promise<boolean>;
    billerUpdateBillingRunById(payload: BillerUpdateBillingRunByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingRun> | Promise<Nullable<BillerBillingRun>>;
    billerUpdateBillingRuns(payload: BillerUpdateBillingRunsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingRun>[] | Promise<Nullable<BillerBillingRun>[]>;
    billerDeleteBillingRunById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingRun> | Promise<Nullable<BillerBillingRun>>;
    billerDeleteBillingRuns(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerBillingRun>[] | Promise<Nullable<BillerBillingRun>[]>;
    billerLaunchBillingRunBillingRun(period: string, cycle: string): Nullable<BillerBillingRun> | Promise<Nullable<BillerBillingRun>>;
    billerRetryBillingRunCustomerBillingRun(runId: string, customerId: string): boolean | Promise<boolean>;
    billerCancelBillingRunBillingRun(runId: string): boolean | Promise<boolean>;
    billerCreateCharge(payload: BillerCreateChargeInput): Nullable<BillerCharge> | Promise<Nullable<BillerCharge>>;
    billerCreateCharges(payload: Nullable<BillerCreateChargeInput>[]): boolean | Promise<boolean>;
    billerUpdateChargeById(payload: BillerUpdateChargeByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BillerCharge> | Promise<Nullable<BillerCharge>>;
    billerUpdateCharges(payload: BillerUpdateChargesInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerCharge>[] | Promise<Nullable<BillerCharge>[]>;
    billerDeleteChargeById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BillerCharge> | Promise<Nullable<BillerCharge>>;
    billerDeleteCharges(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerCharge>[] | Promise<Nullable<BillerCharge>[]>;
    billerCreateCustomer(payload: BillerCreateCustomerInput): Nullable<BillerCustomer> | Promise<Nullable<BillerCustomer>>;
    billerCreateCustomers(payload: Nullable<BillerCreateCustomerInput>[]): boolean | Promise<boolean>;
    billerUpdateCustomerById(payload: BillerUpdateCustomerByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BillerCustomer> | Promise<Nullable<BillerCustomer>>;
    billerUpdateCustomers(payload: BillerUpdateCustomersInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerCustomer>[] | Promise<Nullable<BillerCustomer>[]>;
    billerDeleteCustomerById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BillerCustomer> | Promise<Nullable<BillerCustomer>>;
    billerDeleteCustomers(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerCustomer>[] | Promise<Nullable<BillerCustomer>[]>;
    billerCreateDevice(payload: BillerCreateDeviceInput): Nullable<BillerDevice> | Promise<Nullable<BillerDevice>>;
    billerCreateDevices(payload: Nullable<BillerCreateDeviceInput>[]): boolean | Promise<boolean>;
    billerUpdateDeviceById(payload: BillerUpdateDeviceByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BillerDevice> | Promise<Nullable<BillerDevice>>;
    billerUpdateDevices(payload: BillerUpdateDevicesInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerDevice>[] | Promise<Nullable<BillerDevice>[]>;
    billerDeleteDeviceById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BillerDevice> | Promise<Nullable<BillerDevice>>;
    billerDeleteDevices(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerDevice>[] | Promise<Nullable<BillerDevice>[]>;
    billerCreateInvoiceLine(payload: BillerCreateInvoiceLineInput): Nullable<BillerInvoiceLine> | Promise<Nullable<BillerInvoiceLine>>;
    billerCreateInvoiceLines(payload: Nullable<BillerCreateInvoiceLineInput>[]): boolean | Promise<boolean>;
    billerUpdateInvoiceLineById(payload: BillerUpdateInvoiceLineByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BillerInvoiceLine> | Promise<Nullable<BillerInvoiceLine>>;
    billerUpdateInvoiceLines(payload: BillerUpdateInvoiceLinesInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerInvoiceLine>[] | Promise<Nullable<BillerInvoiceLine>[]>;
    billerDeleteInvoiceLineById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BillerInvoiceLine> | Promise<Nullable<BillerInvoiceLine>>;
    billerDeleteInvoiceLines(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerInvoiceLine>[] | Promise<Nullable<BillerInvoiceLine>[]>;
    billerCreateInvoice(payload: BillerCreateInvoiceInput): Nullable<BillerInvoice> | Promise<Nullable<BillerInvoice>>;
    billerCreateInvoices(payload: Nullable<BillerCreateInvoiceInput>[]): boolean | Promise<boolean>;
    billerUpdateInvoiceById(payload: BillerUpdateInvoiceByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BillerInvoice> | Promise<Nullable<BillerInvoice>>;
    billerUpdateInvoices(payload: BillerUpdateInvoicesInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerInvoice>[] | Promise<Nullable<BillerInvoice>[]>;
    billerDeleteInvoiceById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BillerInvoice> | Promise<Nullable<BillerInvoice>>;
    billerDeleteInvoices(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerInvoice>[] | Promise<Nullable<BillerInvoice>[]>;
    billerCreateRemittance(payload: BillerCreateRemittanceInput): Nullable<BillerRemittance> | Promise<Nullable<BillerRemittance>>;
    billerCreateRemittances(payload: Nullable<BillerCreateRemittanceInput>[]): boolean | Promise<boolean>;
    billerUpdateRemittanceById(payload: BillerUpdateRemittanceByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BillerRemittance> | Promise<Nullable<BillerRemittance>>;
    billerUpdateRemittances(payload: BillerUpdateRemittancesInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerRemittance>[] | Promise<Nullable<BillerRemittance>[]>;
    billerDeleteRemittanceById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BillerRemittance> | Promise<Nullable<BillerRemittance>>;
    billerDeleteRemittances(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerRemittance>[] | Promise<Nullable<BillerRemittance>[]>;
    billerCreateService(payload: BillerCreateServiceInput): Nullable<BillerService> | Promise<Nullable<BillerService>>;
    billerCreateServices(payload: Nullable<BillerCreateServiceInput>[]): boolean | Promise<boolean>;
    billerUpdateServiceById(payload: BillerUpdateServiceByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BillerService> | Promise<Nullable<BillerService>>;
    billerUpdateServices(payload: BillerUpdateServicesInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerService>[] | Promise<Nullable<BillerService>[]>;
    billerDeleteServiceById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BillerService> | Promise<Nullable<BillerService>>;
    billerDeleteServices(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerService>[] | Promise<Nullable<BillerService>[]>;
    billerCreateTariff(payload: BillerCreateTariffInput): Nullable<BillerTariff> | Promise<Nullable<BillerTariff>>;
    billerCreateTariffs(payload: Nullable<BillerCreateTariffInput>[]): boolean | Promise<boolean>;
    billerUpdateTariffById(payload: BillerUpdateTariffByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BillerTariff> | Promise<Nullable<BillerTariff>>;
    billerUpdateTariffs(payload: BillerUpdateTariffsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerTariff>[] | Promise<Nullable<BillerTariff>[]>;
    billerDeleteTariffById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BillerTariff> | Promise<Nullable<BillerTariff>>;
    billerDeleteTariffs(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerTariff>[] | Promise<Nullable<BillerTariff>[]>;
    billerCreateTransit(payload: BillerCreateTransitInput): Nullable<BillerTransit> | Promise<Nullable<BillerTransit>>;
    billerCreateTransits(payload: Nullable<BillerCreateTransitInput>[]): boolean | Promise<boolean>;
    billerUpdateTransitById(payload: BillerUpdateTransitByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BillerTransit> | Promise<Nullable<BillerTransit>>;
    billerUpdateTransits(payload: BillerUpdateTransitsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerTransit>[] | Promise<Nullable<BillerTransit>[]>;
    billerDeleteTransitById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BillerTransit> | Promise<Nullable<BillerTransit>>;
    billerDeleteTransits(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BillerTransit>[] | Promise<Nullable<BillerTransit>[]>;
    businessPartnerPortalCreateBusinessPartner(payload: BusinessPartnerPortalCreateBusinessPartnerInput): Nullable<BusinessPartnerPortalBusinessPartner> | Promise<Nullable<BusinessPartnerPortalBusinessPartner>>;
    businessPartnerPortalUpdateBusinessPartnerById(payload: BusinessPartnerPortalUpdateBusinessPartnerByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalBusinessPartner> | Promise<Nullable<BusinessPartnerPortalBusinessPartner>>;
    businessPartnerPortalDeleteBusinessPartnerById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalBusinessPartner> | Promise<Nullable<BusinessPartnerPortalBusinessPartner>>;
    businessPartnerPortalCreatePartnerContact(payload: BusinessPartnerPortalCreatePartnerContactInput): Nullable<BusinessPartnerPortalPartnerContact> | Promise<Nullable<BusinessPartnerPortalPartnerContact>>;
    businessPartnerPortalUpdatePartnerContactById(payload: BusinessPartnerPortalUpdatePartnerContactByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPartnerContact> | Promise<Nullable<BusinessPartnerPortalPartnerContact>>;
    businessPartnerPortalUpdatePartnerContacts(payload: BusinessPartnerPortalUpdatePartnerContactsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPartnerContact>[] | Promise<Nullable<BusinessPartnerPortalPartnerContact>[]>;
    businessPartnerPortalDeletePartnerContactById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPartnerContact> | Promise<Nullable<BusinessPartnerPortalPartnerContact>>;
    businessPartnerPortalCreatePartnerContactTenant(payload: BusinessPartnerPortalUpdatePartnerContactByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    businessPartnerPortalUpdateByIdPartnerContactTenant(payload: BusinessPartnerPortalUpdatePartnerContactByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    businessPartnerPortalDeleteByIdPartnerContactTenant(payload: BusinessPartnerPortalUpdatePartnerContactByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    businessPartnerPortalCreatePaymentCollectionMode(payload: BusinessPartnerPortalCreatePaymentCollectionModeInput): Nullable<BusinessPartnerPortalPaymentCollectionMode> | Promise<Nullable<BusinessPartnerPortalPaymentCollectionMode>>;
    businessPartnerPortalUpdatePaymentCollectionModeById(payload: BusinessPartnerPortalUpdatePaymentCollectionModeByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPaymentCollectionMode> | Promise<Nullable<BusinessPartnerPortalPaymentCollectionMode>>;
    businessPartnerPortalDeletePaymentCollectionModeById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPaymentCollectionMode> | Promise<Nullable<BusinessPartnerPortalPaymentCollectionMode>>;
    businessPartnerPortalCreatePaymentMode(payload: BusinessPartnerPortalCreatePaymentModeInput): Nullable<BusinessPartnerPortalPaymentMode> | Promise<Nullable<BusinessPartnerPortalPaymentMode>>;
    businessPartnerPortalUpdatePaymentModeById(payload: BusinessPartnerPortalUpdatePaymentModeByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPaymentMode> | Promise<Nullable<BusinessPartnerPortalPaymentMode>>;
    businessPartnerPortalDeletePaymentModeById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPaymentMode> | Promise<Nullable<BusinessPartnerPortalPaymentMode>>;
    businessPartnerPortalCreatePurchaseInvoiceHeader(payload: BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput): Nullable<BusinessPartnerPortalPurchaseInvoiceHeader> | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>>;
    businessPartnerPortalUpdatePurchaseInvoiceHeaderById(payload: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPurchaseInvoiceHeader> | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>>;
    businessPartnerPortalDeletePurchaseInvoiceHeaderById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPurchaseInvoiceHeader> | Promise<Nullable<BusinessPartnerPortalPurchaseInvoiceHeader>>;
    businessPartnerPortalCreatePurchaseInvoicePosition(payload: BusinessPartnerPortalCreatePurchaseInvoicePositionInput): Nullable<BusinessPartnerPortalPurchaseInvoicePosition> | Promise<Nullable<BusinessPartnerPortalPurchaseInvoicePosition>>;
    businessPartnerPortalUpdatePurchaseInvoicePositionById(payload: BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPurchaseInvoicePosition> | Promise<Nullable<BusinessPartnerPortalPurchaseInvoicePosition>>;
    businessPartnerPortalDeletePurchaseInvoicePositionById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalPurchaseInvoicePosition> | Promise<Nullable<BusinessPartnerPortalPurchaseInvoicePosition>>;
    businessPartnerPortalCreateSalesInvoiceHeader(payload: BusinessPartnerPortalCreateSalesInvoiceHeaderInput): Nullable<BusinessPartnerPortalSalesInvoiceHeader> | Promise<Nullable<BusinessPartnerPortalSalesInvoiceHeader>>;
    businessPartnerPortalUpdateSalesInvoiceHeaderById(payload: BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalSalesInvoiceHeader> | Promise<Nullable<BusinessPartnerPortalSalesInvoiceHeader>>;
    businessPartnerPortalDeleteSalesInvoiceHeaderById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalSalesInvoiceHeader> | Promise<Nullable<BusinessPartnerPortalSalesInvoiceHeader>>;
    businessPartnerPortalCreateSalesInvoicePosition(payload: BusinessPartnerPortalCreateSalesInvoicePositionInput): Nullable<BusinessPartnerPortalSalesInvoicePosition> | Promise<Nullable<BusinessPartnerPortalSalesInvoicePosition>>;
    businessPartnerPortalUpdateSalesInvoicePositionById(payload: BusinessPartnerPortalUpdateSalesInvoicePositionByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalSalesInvoicePosition> | Promise<Nullable<BusinessPartnerPortalSalesInvoicePosition>>;
    businessPartnerPortalDeleteSalesInvoicePositionById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalSalesInvoicePosition> | Promise<Nullable<BusinessPartnerPortalSalesInvoicePosition>>;
    businessPartnerPortalCreateSupplierDocument(payload: BusinessPartnerPortalCreateSupplierDocumentInput): Nullable<BusinessPartnerPortalSupplierDocument> | Promise<Nullable<BusinessPartnerPortalSupplierDocument>>;
    businessPartnerPortalUpdateSupplierDocumentById(payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalSupplierDocument> | Promise<Nullable<BusinessPartnerPortalSupplierDocument>>;
    businessPartnerPortalDeleteSupplierDocumentById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<BusinessPartnerPortalSupplierDocument> | Promise<Nullable<BusinessPartnerPortalSupplierDocument>>;
    businessPartnerPortalCreateSupplierDocumentTenant(payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    businessPartnerPortalDeleteByIdSupplierDocumentTenant(payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    businessPartnerPortalUploadFilesSupplierDocumentTenant(payload: BusinessPartnerPortalUploadFilesSupplierDocumentTenantInput): Nullable<BusinessPartnerPortalSupplierDocument> | Promise<Nullable<BusinessPartnerPortalSupplierDocument>>;
    businessPartnerPortalUploadFilesSupplierDocument(payload: BusinessPartnerPortalUploadFilesSupplierDocumentInput): Nullable<BusinessPartnerPortalSupplierDocument> | Promise<Nullable<BusinessPartnerPortalSupplierDocument>>;
    businessPartnerPortalRejectSupplierDocument(payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    businessPartnerPortalValidateSupplierDocument(payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    businessPartnerPortalRecoverSupplierDocument(payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    commonCreateCountry(payload: CommonCreateCountryInput): Nullable<CommonCountry> | Promise<Nullable<CommonCountry>>;
    commonCreateCountries(payload: Nullable<CommonCreateCountryInput>[]): boolean | Promise<boolean>;
    commonUpdateCountryById(payload: CommonUpdateCountryByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<CommonCountry> | Promise<Nullable<CommonCountry>>;
    commonUpdateCountries(payload: CommonUpdateCountriesInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<CommonCountry>[] | Promise<Nullable<CommonCountry>[]>;
    commonDeleteCountryById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<CommonCountry> | Promise<Nullable<CommonCountry>>;
    commonDeleteCountries(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<CommonCountry>[] | Promise<Nullable<CommonCountry>[]>;
    commonCreateLang(payload: CommonCreateLangInput): Nullable<CommonLang> | Promise<Nullable<CommonLang>>;
    commonCreateLangs(payload: Nullable<CommonCreateLangInput>[]): boolean | Promise<boolean>;
    commonUpdateLangById(payload: CommonUpdateLangByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<CommonLang> | Promise<Nullable<CommonLang>>;
    commonDeleteLangById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<CommonLang> | Promise<Nullable<CommonLang>>;
    dashboardSaveMyLayoutLayout(payload: DashboardSaveMyLayoutInput): boolean | Promise<boolean>;
    hubCreateAppAccount(payload: HubCreateAppAccountInput): Nullable<HubAppAccount> | Promise<Nullable<HubAppAccount>>;
    hubCreateAppsAccounts(payload: Nullable<HubCreateAppAccountInput>[]): boolean | Promise<boolean>;
    hubUpdateAppAccountById(payload: HubUpdateAppAccountByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<HubAppAccount> | Promise<Nullable<HubAppAccount>>;
    hubDeleteAppAccountById(appId: string, accountId: string, constraint?: Nullable<QueryStatementInput>): Nullable<HubAppAccount> | Promise<Nullable<HubAppAccount>>;
    hubDeleteAppsAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<HubAppAccount>[] | Promise<Nullable<HubAppAccount>[]>;
    hubCreateApp(payload: HubCreateAppInput): Nullable<HubApp> | Promise<Nullable<HubApp>>;
    hubUpdateAppById(payload: HubUpdateAppByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<HubApp> | Promise<Nullable<HubApp>>;
    hubDeleteAppById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<HubApp> | Promise<Nullable<HubApp>>;
    hubToggleFavoriteApp(payload: HubToggleFavoriteAppInput): HubToggleFavoriteResult | Promise<HubToggleFavoriteResult>;
    hubSaveMyLaunchpadLayoutApp(payload: HubSaveMyLaunchpadLayoutInput): GraphQLBoolean | Promise<GraphQLBoolean>;
    iamCreateAccount(payload: IamCreateAccountInput): Nullable<IamAccount> | Promise<Nullable<IamAccount>>;
    iamUpdateAccountById(payload: IamUpdateAccountByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<IamAccount> | Promise<Nullable<IamAccount>>;
    iamUpdateAccounts(payload: IamUpdateAccountsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamAccount>[] | Promise<Nullable<IamAccount>[]>;
    iamDeleteAccountById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<IamAccount> | Promise<Nullable<IamAccount>>;
    iamDeleteAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamAccount>[] | Promise<Nullable<IamAccount>[]>;
    iamUpdateMeAccount(payload: IamUpdateAccountByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    iamCreateBoundedContext(payload: IamCreateBoundedContextInput): Nullable<IamBoundedContext> | Promise<Nullable<IamBoundedContext>>;
    iamCreateBoundedContexts(payload: Nullable<IamCreateBoundedContextInput>[]): boolean | Promise<boolean>;
    iamUpdateBoundedContextById(payload: IamUpdateBoundedContextByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<IamBoundedContext> | Promise<Nullable<IamBoundedContext>>;
    iamUpdateBoundedContexts(payload: IamUpdateBoundedContextsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamBoundedContext>[] | Promise<Nullable<IamBoundedContext>[]>;
    iamDeleteBoundedContextById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<IamBoundedContext> | Promise<Nullable<IamBoundedContext>>;
    iamDeleteBoundedContexts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamBoundedContext>[] | Promise<Nullable<IamBoundedContext>[]>;
    iamCreatePermissionRole(payload: IamCreatePermissionRoleInput): Nullable<IamPermissionRole> | Promise<Nullable<IamPermissionRole>>;
    iamCreatePermissionsRoles(payload: Nullable<IamCreatePermissionRoleInput>[]): boolean | Promise<boolean>;
    iamUpdatePermissionRoleById(payload: IamUpdatePermissionRoleByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermissionRole> | Promise<Nullable<IamPermissionRole>>;
    iamUpdatePermissionsRoles(payload: IamUpdatePermissionsRolesInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermissionRole>[] | Promise<Nullable<IamPermissionRole>[]>;
    iamDeletePermissionRoleById(permissionId: string, roleId: string, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermissionRole> | Promise<Nullable<IamPermissionRole>>;
    iamDeletePermissionsRoles(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermissionRole>[] | Promise<Nullable<IamPermissionRole>[]>;
    iamCreatePermission(payload: IamCreatePermissionInput): Nullable<IamPermission> | Promise<Nullable<IamPermission>>;
    iamCreatePermissions(payload: Nullable<IamCreatePermissionInput>[]): boolean | Promise<boolean>;
    iamUpdatePermissionById(payload: IamUpdatePermissionByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermission> | Promise<Nullable<IamPermission>>;
    iamUpdatePermissions(payload: IamUpdatePermissionsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermission>[] | Promise<Nullable<IamPermission>[]>;
    iamDeletePermissionById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermission> | Promise<Nullable<IamPermission>>;
    iamDeletePermissions(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermission>[] | Promise<Nullable<IamPermission>[]>;
    iamCreateRoleAccount(payload: IamCreateRoleAccountInput): Nullable<IamRoleAccount> | Promise<Nullable<IamRoleAccount>>;
    iamCreateRolesAccounts(payload: Nullable<IamCreateRoleAccountInput>[]): boolean | Promise<boolean>;
    iamUpdateRoleAccountById(payload: IamUpdateRoleAccountByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<IamRoleAccount> | Promise<Nullable<IamRoleAccount>>;
    iamUpdateRolesAccounts(payload: IamUpdateRolesAccountsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamRoleAccount>[] | Promise<Nullable<IamRoleAccount>[]>;
    iamDeleteRoleAccountById(roleId: string, accountId: string, constraint?: Nullable<QueryStatementInput>): Nullable<IamRoleAccount> | Promise<Nullable<IamRoleAccount>>;
    iamDeleteRolesAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamRoleAccount>[] | Promise<Nullable<IamRoleAccount>[]>;
    iamCreateRole(payload: IamCreateRoleInput): Nullable<IamRole> | Promise<Nullable<IamRole>>;
    iamCreateRoles(payload: Nullable<IamCreateRoleInput>[]): boolean | Promise<boolean>;
    iamUpdateRoleById(payload: IamUpdateRoleByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<IamRole> | Promise<Nullable<IamRole>>;
    iamUpdateRoles(payload: IamUpdateRolesInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamRole>[] | Promise<Nullable<IamRole>[]>;
    iamDeleteRoleById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<IamRole> | Promise<Nullable<IamRole>>;
    iamDeleteRoles(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamRole>[] | Promise<Nullable<IamRole>[]>;
    iamInheritPermissionsRoleRole(payload: IamUpdateRoleByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    iamCreateTag(payload: IamCreateTagInput): Nullable<IamTag> | Promise<Nullable<IamTag>>;
    iamUpdateTagById(payload: IamUpdateTagByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<IamTag> | Promise<Nullable<IamTag>>;
    iamDeleteTagById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<IamTag> | Promise<Nullable<IamTag>>;
    iamCreateTenantAccount(payload: IamCreateTenantAccountInput): Nullable<IamTenantAccount> | Promise<Nullable<IamTenantAccount>>;
    iamCreateTenantsAccounts(payload: Nullable<IamCreateTenantAccountInput>[]): boolean | Promise<boolean>;
    iamUpdateTenantAccountById(payload: IamUpdateTenantAccountByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenantAccount> | Promise<Nullable<IamTenantAccount>>;
    iamUpdateTenantsAccounts(payload: IamUpdateTenantsAccountsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenantAccount>[] | Promise<Nullable<IamTenantAccount>[]>;
    iamDeleteTenantAccountById(tenantId: string, accountId: string, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenantAccount> | Promise<Nullable<IamTenantAccount>>;
    iamDeleteTenantsAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenantAccount>[] | Promise<Nullable<IamTenantAccount>[]>;
    iamCreateTenant(payload: IamCreateTenantInput): Nullable<IamTenant> | Promise<Nullable<IamTenant>>;
    iamCreateTenants(payload: Nullable<IamCreateTenantInput>[]): boolean | Promise<boolean>;
    iamUpdateTenantById(payload: IamUpdateTenantByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenant> | Promise<Nullable<IamTenant>>;
    iamUpdateTenants(payload: IamUpdateTenantsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenant>[] | Promise<Nullable<IamTenant>[]>;
    iamDeleteTenantById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenant> | Promise<Nullable<IamTenant>>;
    iamDeleteTenants(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenant>[] | Promise<Nullable<IamTenant>[]>;
    iamUpdateUserById(payload: IamUpdateUserByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<IamUser> | Promise<Nullable<IamUser>>;
    iamUpdateUsers(payload: IamUpdateUsersInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamUser>[] | Promise<Nullable<IamUser>[]>;
    iamDeleteUserById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<IamUser> | Promise<Nullable<IamUser>>;
    iamDeleteUsers(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamUser>[] | Promise<Nullable<IamUser>[]>;
    iamForgotPasswordUser(payload: IamUpdateUserByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    iamResetPasswordUser(payload: IamUpdateUserByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    northwindCreateShipment(payload: NorthwindCreateShipmentInput): Nullable<NorthwindShipment> | Promise<Nullable<NorthwindShipment>>;
    oAuthDeleteAccessTokenById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthAccessToken> | Promise<Nullable<OAuthAccessToken>>;
    oAuthCreateApplicationClient(payload: OAuthCreateApplicationClientInput): Nullable<OAuthApplicationClient> | Promise<Nullable<OAuthApplicationClient>>;
    oAuthCreateApplicationsClients(payload: Nullable<OAuthCreateApplicationClientInput>[]): boolean | Promise<boolean>;
    oAuthUpdateApplicationClientById(payload: OAuthUpdateApplicationClientByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthApplicationClient> | Promise<Nullable<OAuthApplicationClient>>;
    oAuthDeleteApplicationClientById(applicationId: string, clientId: string, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthApplicationClient> | Promise<Nullable<OAuthApplicationClient>>;
    oAuthDeleteApplicationsClients(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthApplicationClient>[] | Promise<Nullable<OAuthApplicationClient>[]>;
    oAuthCreateApplication(payload: OAuthCreateApplicationInput): Nullable<OAuthApplication> | Promise<Nullable<OAuthApplication>>;
    oAuthUpdateApplicationById(payload: OAuthUpdateApplicationByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthApplication> | Promise<Nullable<OAuthApplication>>;
    oAuthDeleteApplicationById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthApplication> | Promise<Nullable<OAuthApplication>>;
    oAuthCreateAuthorizationCode(payload: OAuthCreateAuthorizationCodeInput): Nullable<OAuthAuthorizationCode> | Promise<Nullable<OAuthAuthorizationCode>>;
    oAuthUpdateAuthorizationCodeById(payload: OAuthUpdateAuthorizationCodeByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthAuthorizationCode> | Promise<Nullable<OAuthAuthorizationCode>>;
    oAuthDeleteAuthorizationCodeById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthAuthorizationCode> | Promise<Nullable<OAuthAuthorizationCode>>;
    oAuthDeleteAuthorizationCodes(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthAuthorizationCode>[] | Promise<Nullable<OAuthAuthorizationCode>[]>;
    oAuthCreateClient(payload: OAuthCreateClientInput): Nullable<OAuthClient> | Promise<Nullable<OAuthClient>>;
    oAuthUpdateClientById(payload: OAuthUpdateClientByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthClient> | Promise<Nullable<OAuthClient>>;
    oAuthDeleteClientById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthClient> | Promise<Nullable<OAuthClient>>;
    oAuthCreateToken(payload: OAuthCreateTokenInput): OAuthTokens | Promise<OAuthTokens>;
    oAuthRevokeToken(payload: OAuthRevokeTokenInput): boolean | Promise<boolean>;
    oAuthCreateImpersonateToken(payload: OAuthCreateImpersonateTokenInput): OAuthImpersonateTokens | Promise<OAuthImpersonateTokens>;
    oAuthDeleteRefreshTokenById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthRefreshToken> | Promise<Nullable<OAuthRefreshToken>>;
    oAuthCreateScope(payload: OAuthCreateScopeInput): Nullable<OAuthScope> | Promise<Nullable<OAuthScope>>;
    oAuthUpdateScopeById(payload: OAuthUpdateScopeByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthScope> | Promise<Nullable<OAuthScope>>;
    oAuthDeleteScopeById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthScope> | Promise<Nullable<OAuthScope>>;
    partnerCreatePartnerReplica(payload: PartnerCreatePartnerReplicaInput): Nullable<PartnerPartnerReplica> | Promise<Nullable<PartnerPartnerReplica>>;
    partnerUpdatePartnerReplicaById(payload: PartnerUpdatePartnerReplicaByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<PartnerPartnerReplica> | Promise<Nullable<PartnerPartnerReplica>>;
    partnerUpdatePartnerReplicas(payload: PartnerUpdatePartnerReplicasInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<PartnerPartnerReplica>[] | Promise<Nullable<PartnerPartnerReplica>[]>;
    partnerUpsertPartnerReplica(payload: PartnerUpdatePartnerReplicaByIdInput): Nullable<PartnerPartnerReplica> | Promise<Nullable<PartnerPartnerReplica>>;
    partnerDeletePartnerReplicaById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<PartnerPartnerReplica> | Promise<Nullable<PartnerPartnerReplica>>;
    partnerDeletePartnerReplicas(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<PartnerPartnerReplica>[] | Promise<Nullable<PartnerPartnerReplica>[]>;
    productionPlanningCreateAccountProductionOrderPosition(payload: ProductionPlanningCreateAccountProductionOrderPositionInput): Nullable<ProductionPlanningAccountProductionOrderPosition> | Promise<Nullable<ProductionPlanningAccountProductionOrderPosition>>;
    productionPlanningCreateAccountsProductionOrderPositions(payload: Nullable<ProductionPlanningCreateAccountProductionOrderPositionInput>[]): boolean | Promise<boolean>;
    productionPlanningUpdateAccountProductionOrderPositionById(payload: ProductionPlanningUpdateAccountProductionOrderPositionByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningAccountProductionOrderPosition> | Promise<Nullable<ProductionPlanningAccountProductionOrderPosition>>;
    productionPlanningDeleteAccountProductionOrderPositionById(accountId: string, productionOrderPositionId: string, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningAccountProductionOrderPosition> | Promise<Nullable<ProductionPlanningAccountProductionOrderPosition>>;
    productionPlanningDeleteAccountsProductionOrderPositions(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningAccountProductionOrderPosition>[] | Promise<Nullable<ProductionPlanningAccountProductionOrderPosition>[]>;
    productionPlanningCreateEquipmentFormat(payload: ProductionPlanningCreateEquipmentFormatInput): Nullable<ProductionPlanningEquipmentFormat> | Promise<Nullable<ProductionPlanningEquipmentFormat>>;
    productionPlanningUpdateEquipmentFormatById(payload: ProductionPlanningUpdateEquipmentFormatByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningEquipmentFormat> | Promise<Nullable<ProductionPlanningEquipmentFormat>>;
    productionPlanningDeleteEquipmentFormatById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningEquipmentFormat> | Promise<Nullable<ProductionPlanningEquipmentFormat>>;
    productionPlanningCreateEquipmentProcess(payload: ProductionPlanningCreateEquipmentProcessInput): Nullable<ProductionPlanningEquipmentProcess> | Promise<Nullable<ProductionPlanningEquipmentProcess>>;
    productionPlanningCreateEquipmentsProcesses(payload: Nullable<ProductionPlanningCreateEquipmentProcessInput>[]): boolean | Promise<boolean>;
    productionPlanningUpdateEquipmentProcessById(payload: ProductionPlanningUpdateEquipmentProcessByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningEquipmentProcess> | Promise<Nullable<ProductionPlanningEquipmentProcess>>;
    productionPlanningDeleteEquipmentProcessById(equipmentId: string, processId: string, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningEquipmentProcess> | Promise<Nullable<ProductionPlanningEquipmentProcess>>;
    productionPlanningDeleteEquipmentsProcesses(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningEquipmentProcess>[] | Promise<Nullable<ProductionPlanningEquipmentProcess>[]>;
    productionPlanningCreateEquipment(payload: ProductionPlanningCreateEquipmentInput): Nullable<ProductionPlanningEquipment> | Promise<Nullable<ProductionPlanningEquipment>>;
    productionPlanningUpdateEquipmentById(payload: ProductionPlanningUpdateEquipmentByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningEquipment> | Promise<Nullable<ProductionPlanningEquipment>>;
    productionPlanningDeleteEquipmentById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningEquipment> | Promise<Nullable<ProductionPlanningEquipment>>;
    productionPlanningCreateIssueType(payload: ProductionPlanningCreateIssueTypeInput): Nullable<ProductionPlanningIssueType> | Promise<Nullable<ProductionPlanningIssueType>>;
    productionPlanningUpdateIssueTypeById(payload: ProductionPlanningUpdateIssueTypeByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningIssueType> | Promise<Nullable<ProductionPlanningIssueType>>;
    productionPlanningDeleteIssueTypeById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningIssueType> | Promise<Nullable<ProductionPlanningIssueType>>;
    productionPlanningCreateProcess(payload: ProductionPlanningCreateProcessInput): Nullable<ProductionPlanningProcess> | Promise<Nullable<ProductionPlanningProcess>>;
    productionPlanningCreateProcesses(payload: Nullable<ProductionPlanningCreateProcessInput>[]): boolean | Promise<boolean>;
    productionPlanningUpdateProcessById(payload: ProductionPlanningUpdateProcessByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProcess> | Promise<Nullable<ProductionPlanningProcess>>;
    productionPlanningDeleteProcessById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProcess> | Promise<Nullable<ProductionPlanningProcess>>;
    productionPlanningCreateProduct(payload: ProductionPlanningCreateProductInput): Nullable<ProductionPlanningProduct> | Promise<Nullable<ProductionPlanningProduct>>;
    productionPlanningUpdateProductById(payload: ProductionPlanningUpdateProductByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProduct> | Promise<Nullable<ProductionPlanningProduct>>;
    productionPlanningDeleteProductById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProduct> | Promise<Nullable<ProductionPlanningProduct>>;
    productionPlanningCreateProductionCenter(payload: ProductionPlanningCreateProductionCenterInput): Nullable<ProductionPlanningProductionCenter> | Promise<Nullable<ProductionPlanningProductionCenter>>;
    productionPlanningUpdateProductionCenterById(payload: ProductionPlanningUpdateProductionCenterByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProductionCenter> | Promise<Nullable<ProductionPlanningProductionCenter>>;
    productionPlanningDeleteProductionCenterById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProductionCenter> | Promise<Nullable<ProductionPlanningProductionCenter>>;
    productionPlanningCreateProductionOrderHeader(payload: ProductionPlanningCreateProductionOrderHeaderInput): Nullable<ProductionPlanningProductionOrderHeader> | Promise<Nullable<ProductionPlanningProductionOrderHeader>>;
    productionPlanningUpdateProductionOrderHeaderById(payload: ProductionPlanningUpdateProductionOrderHeaderByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProductionOrderHeader> | Promise<Nullable<ProductionPlanningProductionOrderHeader>>;
    productionPlanningDeleteProductionOrderHeaderById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProductionOrderHeader> | Promise<Nullable<ProductionPlanningProductionOrderHeader>>;
    productionPlanningProvisionProductionOrderHeader(id: string): boolean | Promise<boolean>;
    productionPlanningCreateProductionOrderPositionEvent(payload: ProductionPlanningCreateProductionOrderPositionEventInput): Nullable<ProductionPlanningProductionOrderPositionEvent> | Promise<Nullable<ProductionPlanningProductionOrderPositionEvent>>;
    productionPlanningUpdateProductionOrderPositionEventById(payload: ProductionPlanningUpdateProductionOrderPositionEventByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProductionOrderPositionEvent> | Promise<Nullable<ProductionPlanningProductionOrderPositionEvent>>;
    productionPlanningDeleteProductionOrderPositionEventById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProductionOrderPositionEvent> | Promise<Nullable<ProductionPlanningProductionOrderPositionEvent>>;
    productionPlanningFinishProductionProductionOrderPositionEvent(payload: ProductionPlanningUpdateProductionOrderPositionEventByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    productionPlanningCreateProductionOrderPosition(payload: ProductionPlanningCreateProductionOrderPositionInput): Nullable<ProductionPlanningProductionOrderPosition> | Promise<Nullable<ProductionPlanningProductionOrderPosition>>;
    productionPlanningCreateProductionOrderPositions(payload: Nullable<ProductionPlanningCreateProductionOrderPositionInput>[]): boolean | Promise<boolean>;
    productionPlanningUpdateProductionOrderPositionById(payload: ProductionPlanningUpdateProductionOrderPositionByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProductionOrderPosition> | Promise<Nullable<ProductionPlanningProductionOrderPosition>>;
    productionPlanningDeleteProductionOrderPositionById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningProductionOrderPosition> | Promise<Nullable<ProductionPlanningProductionOrderPosition>>;
    productionPlanningCloseProductionOrderPosition(id: string): boolean | Promise<boolean>;
    productionPlanningCreateRoom(payload: ProductionPlanningCreateRoomInput): Nullable<ProductionPlanningRoom> | Promise<Nullable<ProductionPlanningRoom>>;
    productionPlanningUpdateRoomById(payload: ProductionPlanningUpdateRoomByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningRoom> | Promise<Nullable<ProductionPlanningRoom>>;
    productionPlanningDeleteRoomById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ProductionPlanningRoom> | Promise<Nullable<ProductionPlanningRoom>>;
    queueManagerRetryJob(queueName: string, jobId: string): boolean | Promise<boolean>;
    queueManagerRetryAllJobs(queueName: string): boolean | Promise<boolean>;
    queueManagerPromoteJob(queueName: string, jobId: string): boolean | Promise<boolean>;
    queueManagerPromoteAllJobs(queueName: string): boolean | Promise<boolean>;
    queueManagerPauseQueue(queueName: string): boolean | Promise<boolean>;
    queueManagerResumeQueue(queueName: string): boolean | Promise<boolean>;
    queueManagerAddJob(queueName: string, name: string, data: JSON, opts?: Nullable<JSON>): QueueManagerJobJson | Promise<QueueManagerJobJson>;
    queueManagerDuplicateJob(queueName: string, jobId: string, name: string, data: JSON, opts?: Nullable<JSON>): QueueManagerJobJson | Promise<QueueManagerJobJson>;
    queueManagerUpdateJobData(queueName: string, jobId: string, data: JSON): boolean | Promise<boolean>;
    queueManagerCleanQueue(queueName: string, status: string, graceMs: number): boolean | Promise<boolean>;
    queueManagerEmptyQueue(queueName: string): boolean | Promise<boolean>;
    queueManagerObliterateQueue(queueName: string): boolean | Promise<boolean>;
    reportingCreateReportCategory(payload: ReportingCreateReportCategoryInput): Nullable<ReportingReportCategory> | Promise<Nullable<ReportingReportCategory>>;
    reportingUpdateReportCategoryById(payload: ReportingUpdateReportCategoryByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportCategory> | Promise<Nullable<ReportingReportCategory>>;
    reportingUpdateReportCategories(payload: ReportingUpdateReportCategoriesInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportCategory>[] | Promise<Nullable<ReportingReportCategory>[]>;
    reportingDeleteReportCategoryById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportCategory> | Promise<Nullable<ReportingReportCategory>>;
    reportingDeleteReportCategories(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportCategory>[] | Promise<Nullable<ReportingReportCategory>[]>;
    reportingCreateReportFavorite(payload: ReportingCreateReportFavoriteInput): Nullable<ReportingReportFavorite> | Promise<Nullable<ReportingReportFavorite>>;
    reportingCreateReportsFavorites(payload: Nullable<ReportingCreateReportFavoriteInput>[]): boolean | Promise<boolean>;
    reportingUpdateReportFavoriteById(payload: ReportingUpdateReportFavoriteByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportFavorite> | Promise<Nullable<ReportingReportFavorite>>;
    reportingDeleteReportFavoriteById(reportId: string, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportFavorite> | Promise<Nullable<ReportingReportFavorite>>;
    reportingDeleteReportsFavorites(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportFavorite>[] | Promise<Nullable<ReportingReportFavorite>[]>;
    reportingCreateReport(payload: ReportingCreateReportInput): Nullable<ReportingReport> | Promise<Nullable<ReportingReport>>;
    reportingUpdateReportById(payload: ReportingUpdateReportByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReport> | Promise<Nullable<ReportingReport>>;
    reportingUpdateReports(payload: ReportingUpdateReportsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReport>[] | Promise<Nullable<ReportingReport>[]>;
    reportingDeleteReportById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReport> | Promise<Nullable<ReportingReport>>;
    reportingDeleteReports(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReport>[] | Promise<Nullable<ReportingReport>[]>;
    reportingExecuteReportReport(payload: ReportingExecuteReportInput): ReportingReportResult | Promise<ReportingReportResult>;
    reportingToggleReportFavoriteReport(payload: ReportingUpdateReportByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    sapIntegrationCreateSapEventLog(payload: SapIntegrationCreateSapEventLogInput): Nullable<SapIntegrationSapEventLog> | Promise<Nullable<SapIntegrationSapEventLog>>;
    sapIntegrationUpdateSapEventLogById(payload: SapIntegrationUpdateSapEventLogByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapEventLog> | Promise<Nullable<SapIntegrationSapEventLog>>;
    sapIntegrationUpdateSapEventLogs(payload: SapIntegrationUpdateSapEventLogsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapEventLog>[] | Promise<Nullable<SapIntegrationSapEventLog>[]>;
    sapIntegrationUpsertSapEventLog(payload: SapIntegrationUpdateSapEventLogByIdInput): Nullable<SapIntegrationSapEventLog> | Promise<Nullable<SapIntegrationSapEventLog>>;
    sapIntegrationDeleteSapEventLogById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapEventLog> | Promise<Nullable<SapIntegrationSapEventLog>>;
    sapIntegrationDeleteSapEventLogs(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapEventLog>[] | Promise<Nullable<SapIntegrationSapEventLog>[]>;
    sapIntegrationCreateSapSyncError(payload: SapIntegrationCreateSapSyncErrorInput): Nullable<SapIntegrationSapSyncError> | Promise<Nullable<SapIntegrationSapSyncError>>;
    sapIntegrationUpdateSapSyncErrorById(payload: SapIntegrationUpdateSapSyncErrorByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncError> | Promise<Nullable<SapIntegrationSapSyncError>>;
    sapIntegrationUpdateSapSyncErrors(payload: SapIntegrationUpdateSapSyncErrorsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncError>[] | Promise<Nullable<SapIntegrationSapSyncError>[]>;
    sapIntegrationUpsertSapSyncError(payload: SapIntegrationUpdateSapSyncErrorByIdInput): Nullable<SapIntegrationSapSyncError> | Promise<Nullable<SapIntegrationSapSyncError>>;
    sapIntegrationDeleteSapSyncErrorById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncError> | Promise<Nullable<SapIntegrationSapSyncError>>;
    sapIntegrationDeleteSapSyncErrors(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncError>[] | Promise<Nullable<SapIntegrationSapSyncError>[]>;
    sapIntegrationCreateSapSyncState(payload: SapIntegrationCreateSapSyncStateInput): Nullable<SapIntegrationSapSyncState> | Promise<Nullable<SapIntegrationSapSyncState>>;
    sapIntegrationUpdateSapSyncStateById(payload: SapIntegrationUpdateSapSyncStateByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncState> | Promise<Nullable<SapIntegrationSapSyncState>>;
    sapIntegrationUpdateSapSyncStates(payload: SapIntegrationUpdateSapSyncStatesInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncState>[] | Promise<Nullable<SapIntegrationSapSyncState>[]>;
    sapIntegrationUpsertSapSyncState(payload: SapIntegrationUpdateSapSyncStateByIdInput): Nullable<SapIntegrationSapSyncState> | Promise<Nullable<SapIntegrationSapSyncState>>;
    sapIntegrationDeleteSapSyncStateById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncState> | Promise<Nullable<SapIntegrationSapSyncState>>;
    sapIntegrationDeleteSapSyncStates(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncState>[] | Promise<Nullable<SapIntegrationSapSyncState>[]>;
    storageAccountCopyFileManager(src: StorageAccountFileManagerFileInput, dest: StorageAccountFileManagerFileInput): Nullable<StorageAccountFileManagerFile> | Promise<Nullable<StorageAccountFileManagerFile>>;
    storageAccountUploadFileFileManager(file: StorageAccountFileManagerFileUploadedInput): Nullable<StorageAccountFileManagerFile> | Promise<Nullable<StorageAccountFileManagerFile>>;
    storageAccountUploadFilesFileManager(files: StorageAccountFileManagerFileUploadedInput[]): Nullable<StorageAccountFileManagerFile>[] | Promise<Nullable<StorageAccountFileManagerFile>[]>;
    toolsCreateCustomFieldDefinition(payload: ToolsCreateCustomFieldDefinitionInput): Nullable<ToolsCustomFieldDefinition> | Promise<Nullable<ToolsCustomFieldDefinition>>;
    toolsCreateCustomFieldDefinitions(payload: Nullable<ToolsCreateCustomFieldDefinitionInput>[]): boolean | Promise<boolean>;
    toolsUpdateCustomFieldDefinitionById(payload: ToolsUpdateCustomFieldDefinitionByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldDefinition> | Promise<Nullable<ToolsCustomFieldDefinition>>;
    toolsDeleteCustomFieldDefinitionById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldDefinition> | Promise<Nullable<ToolsCustomFieldDefinition>>;
    toolsDeleteCustomFieldDefinitions(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldDefinition>[] | Promise<Nullable<ToolsCustomFieldDefinition>[]>;
    toolsCreateCustomFieldEntity(payload: ToolsCreateCustomFieldEntityInput): Nullable<ToolsCustomFieldEntity> | Promise<Nullable<ToolsCustomFieldEntity>>;
    toolsCreateCustomFieldEntities(payload: Nullable<ToolsCreateCustomFieldEntityInput>[]): boolean | Promise<boolean>;
    toolsUpdateCustomFieldEntityById(payload: ToolsUpdateCustomFieldEntityByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldEntity> | Promise<Nullable<ToolsCustomFieldEntity>>;
    toolsDeleteCustomFieldEntityById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldEntity> | Promise<Nullable<ToolsCustomFieldEntity>>;
    toolsDeleteCustomFieldEntities(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldEntity>[] | Promise<Nullable<ToolsCustomFieldEntity>[]>;
    toolsCreateCustomFieldGroup(payload: ToolsCreateCustomFieldGroupInput): Nullable<ToolsCustomFieldGroup> | Promise<Nullable<ToolsCustomFieldGroup>>;
    toolsCreateCustomFieldGroups(payload: Nullable<ToolsCreateCustomFieldGroupInput>[]): boolean | Promise<boolean>;
    toolsUpdateCustomFieldGroupById(payload: ToolsUpdateCustomFieldGroupByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldGroup> | Promise<Nullable<ToolsCustomFieldGroup>>;
    toolsDeleteCustomFieldGroupById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldGroup> | Promise<Nullable<ToolsCustomFieldGroup>>;
    toolsDeleteCustomFieldGroups(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldGroup>[] | Promise<Nullable<ToolsCustomFieldGroup>[]>;
    toolsCreateCustomFieldOption(payload: ToolsCreateCustomFieldOptionInput): Nullable<ToolsCustomFieldOption> | Promise<Nullable<ToolsCustomFieldOption>>;
    toolsCreateCustomFieldOptions(payload: Nullable<ToolsCreateCustomFieldOptionInput>[]): boolean | Promise<boolean>;
    toolsUpdateCustomFieldOptionById(payload: ToolsUpdateCustomFieldOptionByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldOption> | Promise<Nullable<ToolsCustomFieldOption>>;
    toolsDeleteCustomFieldOptionById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldOption> | Promise<Nullable<ToolsCustomFieldOption>>;
    toolsDeleteCustomFieldOptions(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsCustomFieldOption>[] | Promise<Nullable<ToolsCustomFieldOption>[]>;
    toolsCreateKeyValue(payload: ToolsCreateKeyValueInput): Nullable<ToolsKeyValue> | Promise<Nullable<ToolsKeyValue>>;
    toolsCreateKeyValues(payload: Nullable<ToolsCreateKeyValueInput>[]): boolean | Promise<boolean>;
    toolsUpdateKeyValueById(payload: ToolsUpdateKeyValueByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsKeyValue> | Promise<Nullable<ToolsKeyValue>>;
    toolsDeleteKeyValueById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsKeyValue> | Promise<Nullable<ToolsKeyValue>>;
    toolsDeleteKeyValues(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsKeyValue>[] | Promise<Nullable<ToolsKeyValue>[]>;
    toolsUpdateMigrationById(payload: ToolsUpdateMigrationByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsMigration> | Promise<Nullable<ToolsMigration>>;
    toolsUpdateMigrations(payload: ToolsUpdateMigrationsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsMigration>[] | Promise<Nullable<ToolsMigration>[]>;
    toolsDeleteMigrationById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsMigration> | Promise<Nullable<ToolsMigration>>;
    toolsDeleteMigrations(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsMigration>[] | Promise<Nullable<ToolsMigration>[]>;
    toolsUpScriptMigration(payload: ToolsUpdateMigrationByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    toolsDownScriptMigration(payload: ToolsUpdateMigrationByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    toolsRunScriptsMigration(payload: ToolsUpdateMigrationByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    toolsUpdateProcedureById(payload: ToolsUpdateProcedureByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsProcedure> | Promise<Nullable<ToolsProcedure>>;
    toolsUpdateProcedures(payload: ToolsUpdateProceduresInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsProcedure>[] | Promise<Nullable<ToolsProcedure>[]>;
    toolsDeleteProcedureById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsProcedure> | Promise<Nullable<ToolsProcedure>>;
    toolsDeleteProcedures(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsProcedure>[] | Promise<Nullable<ToolsProcedure>[]>;
    toolsUpScriptProcedure(payload: ToolsUpdateProcedureByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    toolsDownScriptProcedure(payload: ToolsUpdateProcedureByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    toolsCheckScriptProcedure(payload: ToolsUpdateProcedureByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    toolsRunScriptsProcedure(payload: ToolsUpdateProcedureByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
}

export interface BillerBillingPeriod {
    id: string;
    rowId: GraphQLInt;
    period: GraphQLString;
    currentBillingRunId: string;
    currentBillingRun?: Nullable<BillerBillingRun>;
    billedAt?: Nullable<GraphQLISODateTime>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerBillingRunError {
    id: string;
    rowId: GraphQLInt;
    billingRunId: string;
    billingRun?: Nullable<BillerBillingRun>;
    stage: BillerBillingRunErrorStageEnum;
    customerId?: Nullable<string>;
    customer?: Nullable<BillerCustomer>;
    jobId: GraphQLString;
    attempts: GraphQLInt;
    error: GraphQLString;
    recordedAt: GraphQLISODateTime;
    retriedAt?: Nullable<GraphQLISODateTime>;
    isResolved: GraphQLBoolean;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerBillingRunStage {
    id: string;
    rowId: GraphQLInt;
    billingRunId: string;
    billingRun?: Nullable<BillerBillingRun>;
    stage: BillerBillingRunStageStageEnum;
    jobsTotal: GraphQLInt;
    jobsCompleted: GraphQLInt;
    jobsFailed: GraphQLInt;
    jobsPending: GraphQLInt;
    startedAt?: Nullable<GraphQLISODateTime>;
    finishedAt?: Nullable<GraphQLISODateTime>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerBillingRun {
    id: string;
    rowId: GraphQLInt;
    period: GraphQLString;
    billingCycleId: string;
    billingCycle?: Nullable<BillerBillingCycle>;
    reservedPeriod?: Nullable<GraphQLString>;
    state: BillerBillingRunStateEnum;
    launchedByAccountId: string;
    launchedByAccount?: Nullable<IamAccount>;
    customersTotal: GraphQLInt;
    customersOk: GraphQLInt;
    customersFailed: GraphQLInt;
    invoicesCreated: GraphQLInt;
    parameters: JSON;
    failureReason?: Nullable<GraphQLString>;
    startedAt?: Nullable<GraphQLISODateTime>;
    finishedAt?: Nullable<GraphQLISODateTime>;
    cancelledAt?: Nullable<GraphQLISODateTime>;
    stages?: Nullable<Nullable<BillerBillingRunStage>[]>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerCharge {
    id: string;
    rowId: GraphQLInt;
    customerId: string;
    customer?: Nullable<BillerCustomer>;
    deviceId?: Nullable<string>;
    device?: Nullable<BillerDevice>;
    concept: GraphQLString;
    amount: GraphQLFloat;
    chargedAt: GraphQLISODateTime;
    billedAt?: Nullable<GraphQLISODateTime>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerCustomer {
    id: string;
    rowId: GraphQLInt;
    code: GraphQLString;
    name: GraphQLString;
    surname: GraphQLString;
    taxId?: Nullable<GraphQLString>;
    address?: Nullable<GraphQLString>;
    postalCode?: Nullable<GraphQLString>;
    city?: Nullable<GraphQLString>;
    country?: Nullable<GraphQLString>;
    iban?: Nullable<GraphQLString>;
    billingCycleId: string;
    billingCycle?: Nullable<BillerBillingCycle>;
    status: BillerCustomerStatusEnum;
    registeredAt?: Nullable<GraphQLISODateTime>;
    deregisteredAt?: Nullable<GraphQLISODateTime>;
    email?: Nullable<GraphQLString>;
    isBillingFailureSimulated: GraphQLBoolean;
    devices?: Nullable<Nullable<BillerDevice>[]>;
    transits?: Nullable<Nullable<BillerTransit>[]>;
    services?: Nullable<Nullable<BillerService>[]>;
    charges?: Nullable<Nullable<BillerCharge>[]>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerDevice {
    id: string;
    rowId: GraphQLInt;
    customerId: string;
    customer?: Nullable<BillerCustomer>;
    code: GraphQLString;
    tariffId: string;
    tariff?: Nullable<BillerTariff>;
    feeMode: BillerDeviceFeeModeEnum;
    serialNumber?: Nullable<GraphQLString>;
    licensePlate?: Nullable<GraphQLString>;
    status: BillerDeviceStatusEnum;
    deliveredAt: GraphQLISODateTime;
    deregisteredAt?: Nullable<GraphQLISODateTime>;
    payPerUseFrom?: Nullable<GraphQLISODateTime>;
    payPerUseTo?: Nullable<GraphQLISODateTime>;
    transits?: Nullable<Nullable<BillerTransit>[]>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerInvoiceLine {
    id: string;
    rowId: GraphQLInt;
    invoiceId: string;
    invoice?: Nullable<BillerInvoice>;
    concept: GraphQLString;
    deviceId?: Nullable<string>;
    device?: Nullable<BillerDevice>;
    deviceCount: GraphQLInt;
    quantity: GraphQLFloat;
    netAmount: GraphQLFloat;
    taxRate: GraphQLFloat;
    grossAmount: GraphQLFloat;
    sourceRef?: Nullable<GraphQLString>;
    sort?: Nullable<GraphQLInt>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerInvoice {
    id: string;
    rowId: GraphQLInt;
    billingRunId: string;
    billingRun?: Nullable<BillerBillingRun>;
    customerId: string;
    customer?: Nullable<BillerCustomer>;
    period: GraphQLString;
    periodStart: GraphQLISODateTime;
    periodEnd: GraphQLISODateTime;
    issuedAt: GraphQLISODateTime;
    dueDate: GraphQLISODateTime;
    number: GraphQLString;
    idempotencyKey: GraphQLString;
    netTotal: GraphQLFloat;
    taxTotal: GraphQLFloat;
    grossTotal: GraphQLFloat;
    toRefund: GraphQLBoolean;
    remittanceId?: Nullable<string>;
    remittance?: Nullable<BillerRemittance>;
    lines?: Nullable<Nullable<BillerInvoiceLine>[]>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerRemittance {
    id: string;
    rowId: GraphQLInt;
    billingRunId: string;
    billingRun?: Nullable<BillerBillingRun>;
    period: GraphQLString;
    status: BillerRemittanceStatusEnum;
    isPartial: GraphQLBoolean;
    invoiceCount: GraphQLInt;
    totalAmount: GraphQLFloat;
    generatedAt: GraphQLISODateTime;
    invoices?: Nullable<Nullable<BillerInvoice>[]>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerService {
    id: string;
    rowId: GraphQLInt;
    requestId: GraphQLString;
    customerId: string;
    customer?: Nullable<BillerCustomer>;
    deviceCode?: Nullable<GraphQLString>;
    serviceType: BillerServiceServiceTypeEnum;
    occurredAt: GraphQLISODateTime;
    amount: GraphQLFloat;
    discountAmount?: Nullable<GraphQLFloat>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerTariff {
    id: string;
    rowId: GraphQLInt;
    code: GraphQLString;
    name: GraphQLString;
    feeAmount: GraphQLFloat;
    feeMode: BillerTariffFeeModeEnum;
    validFrom: GraphQLISODateTime;
    validTo?: Nullable<GraphQLISODateTime>;
    isActive: GraphQLBoolean;
    devices?: Nullable<Nullable<BillerDevice>[]>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BillerTransit {
    id: string;
    rowId: GraphQLInt;
    externalId: GraphQLString;
    deviceId: string;
    device?: Nullable<BillerDevice>;
    customerId: string;
    customer?: Nullable<BillerCustomer>;
    eventType: BillerTransitEventTypeEnum;
    businessLine: BillerTransitBusinessLineEnum;
    occurredAt: GraphQLISODateTime;
    description?: Nullable<GraphQLString>;
    baseAmount: GraphQLFloat;
    discountAmount: GraphQLFloat;
    taxRate: GraphQLFloat;
    netAmount: GraphQLFloat;
    grossAmount: GraphQLFloat;
    entry?: Nullable<GraphQLString>;
    route?: Nullable<GraphQLString>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BusinessPartnerPortalBusinessPartner {
    id: string;
    tenantId: string;
    tenant?: Nullable<IamTenant>;
    rowId: GraphQLInt;
    externalId?: Nullable<GraphQLString>;
    type: GraphQLString[];
    tin?: Nullable<GraphQLString>;
    email?: Nullable<GraphQLString>;
    website?: Nullable<GraphQLString>;
    phone?: Nullable<GraphQLString>;
    phoneCountryPrefix?: Nullable<GraphQLString>;
    phoneSanitized?: Nullable<GraphQLString>;
    contacts?: Nullable<Nullable<BusinessPartnerPortalPartnerContact>[]>;
    paymentCollectionModes?: Nullable<Nullable<BusinessPartnerPortalPaymentCollectionMode>[]>;
    meta?: Nullable<JSON>;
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

export interface BusinessPartnerPortalPaymentCollectionMode {
    id: string;
    rowId: GraphQLInt;
    businessPartnerId: string;
    businessPartner?: Nullable<BusinessPartnerPortalBusinessPartner>;
    paymentModeId: string;
    paymentMode?: Nullable<BusinessPartnerPortalPaymentMode>;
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

export interface BusinessPartnerPortalPaymentMode {
    id: string;
    rowId: GraphQLInt;
    externalId?: Nullable<GraphQLString>;
    code?: Nullable<GraphQLString>;
    name: GraphQLString;
    description?: Nullable<GraphQLString>;
    type: BusinessPartnerPortalPaymentModeTypeEnum;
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
    externalId?: Nullable<GraphQLString>;
    externalSystemCode?: Nullable<GraphQLString>;
    businessPartnerId: string;
    businessPartner?: Nullable<BusinessPartnerPortalBusinessPartner>;
    invoiceDate: GraphQLISODateTime;
    receivedDate?: Nullable<GraphQLISODateTime>;
    dueDate?: Nullable<GraphQLISODateTime>;
    status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum;
    subtotal: GraphQLFloat;
    taxAmount: GraphQLFloat;
    discountAmount: GraphQLFloat;
    totalAmount: GraphQLFloat;
    paidAmount: GraphQLFloat;
    currencyCode: GraphQLString;
    paymentTermDays?: Nullable<GraphQLInt>;
    notes?: Nullable<GraphQLString>;
    approvalNotes?: Nullable<GraphQLString>;
    positions?: Nullable<Nullable<BusinessPartnerPortalPurchaseInvoicePosition>[]>;
    supplierDocument?: Nullable<BusinessPartnerPortalSupplierDocument>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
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
    taxPercent: GraphQLFloat;
    taxAmount: GraphQLFloat;
    subtotal: GraphQLFloat;
    positionTotal: GraphQLFloat;
    expenseCategory?: Nullable<GraphQLString>;
    notes?: Nullable<GraphQLString>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BusinessPartnerPortalSalesInvoiceHeader {
    id: string;
    rowId: GraphQLInt;
    invoiceNumber: GraphQLString;
    externalId?: Nullable<GraphQLString>;
    externalSystemCode?: Nullable<GraphQLString>;
    businessPartnerId: string;
    businessPartner?: Nullable<BusinessPartnerPortalBusinessPartner>;
    invoiceDate: GraphQLISODateTime;
    dueDate?: Nullable<GraphQLISODateTime>;
    status: BusinessPartnerPortalSalesInvoiceHeaderStatusEnum;
    subtotal: GraphQLFloat;
    taxAmount: GraphQLFloat;
    discountAmount: GraphQLFloat;
    totalAmount: GraphQLFloat;
    paidAmount: GraphQLFloat;
    currencyCode: GraphQLString;
    paymentTermDays?: Nullable<GraphQLInt>;
    notes?: Nullable<GraphQLString>;
    customerNotes?: Nullable<GraphQLString>;
    positions?: Nullable<Nullable<BusinessPartnerPortalSalesInvoicePosition>[]>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BusinessPartnerPortalSalesInvoicePosition {
    id: string;
    rowId: GraphQLInt;
    salesInvoiceHeaderId: string;
    salesInvoiceHeader?: Nullable<BusinessPartnerPortalSalesInvoiceHeader>;
    positionNumber: GraphQLInt;
    description: GraphQLString;
    productCode?: Nullable<GraphQLString>;
    quantity: GraphQLFloat;
    unitPrice: GraphQLFloat;
    discountPercent: GraphQLFloat;
    discountAmount: GraphQLFloat;
    taxPercent: GraphQLFloat;
    taxAmount: GraphQLFloat;
    subtotal: GraphQLFloat;
    positionTotal: GraphQLFloat;
    notes?: Nullable<GraphQLString>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface BusinessPartnerPortalSupplierDocument {
    id: string;
    rowId: GraphQLInt;
    tenantId: string;
    tenant?: Nullable<IamTenant>;
    businessPartnerId: string;
    businessPartner?: Nullable<BusinessPartnerPortalBusinessPartner>;
    documentNumber?: Nullable<GraphQLString>;
    documentType?: Nullable<BusinessPartnerPortalSupplierDocumentDocumentTypeEnum>;
    status: BusinessPartnerPortalSupplierDocumentStatusEnum;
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
    ocrConfidenceScore?: Nullable<GraphQLFloat>;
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

export interface CommonCountry {
    id: string;
    rowId: GraphQLInt;
    iso3166Alpha2: GraphQLString;
    iso3166Alpha3: GraphQLString;
    iso3166Numeric: GraphQLString;
    customCode?: Nullable<GraphQLString>;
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
    customCode?: Nullable<GraphQLString>;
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
    meta?: Nullable<JSON>;
    roles?: Nullable<Nullable<IamRole>[]>;
    tenants?: Nullable<Nullable<IamTenant>[]>;
    user?: Nullable<IamUser>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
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
    rememberToken?: Nullable<GraphQLString>;
    meta?: Nullable<JSON>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface NorthwindShipment {
    id: string;
    rowId: GraphQLInt;
    executedAt: GraphQLISODateTime;
    status: NorthwindShipmentStatusEnum;
    attemptNumber: GraphQLInt;
    payload?: Nullable<JSON>;
    response?: Nullable<GraphQLString>;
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
    token?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    isRevoked: GraphQLBoolean;
    expiresAt?: Nullable<GraphQLISODateTime>;
    refreshToken?: Nullable<OAuthRefreshToken>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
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
    secret?: Nullable<GraphQLString>;
    isMaster: GraphQLBoolean;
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
    expiresAt: GraphQLISODateTime;
    isUsed: GraphQLBoolean;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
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
    createdAt?: Nullable<GraphQLTimestamp>;
    updatedAt?: Nullable<GraphQLTimestamp>;
    deletedAt?: Nullable<GraphQLTimestamp>;
}

export interface OAuthTokens {
    accessToken: string;
    refreshToken: string;
    tokenType: string;
    expiresIn: number;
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
    token?: Nullable<GraphQLString>;
    isRevoked: GraphQLBoolean;
    expiresAt?: Nullable<GraphQLISODateTime>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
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

export interface PartnerPartnerReplica {
    id: string;
    rowId: GraphQLInt;
    businessPartner: GraphQLString;
    name?: Nullable<GraphQLString>;
    active: GraphQLBoolean;
    addressCity?: Nullable<GraphQLString>;
    addressCountry?: Nullable<GraphQLString>;
    syncedAt?: Nullable<GraphQLISODateTime>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ProductionPlanningAccountProductionOrderPosition {
    accountId: string;
    account?: Nullable<IamAccount>;
    productionOrderPositionId: string;
    productionOrderPosition?: Nullable<ProductionPlanningProductionOrderPosition>;
}

export interface ProductionPlanningEquipmentFormat {
    id: string;
    rowId: GraphQLInt;
    name: GraphQLString;
    equipmentId: string;
    equipment?: Nullable<ProductionPlanningEquipment>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ProductionPlanningEquipmentProcess {
    equipmentId: string;
    equipment?: Nullable<ProductionPlanningEquipment>;
    processId: string;
    process?: Nullable<ProductionPlanningProcess>;
}

export interface ProductionPlanningEquipment {
    id: string;
    rowId: GraphQLInt;
    name: GraphQLString;
    type: ProductionPlanningEquipmentTypeEnum;
    processes?: Nullable<Nullable<ProductionPlanningProcess>[]>;
    productionCenterId: string;
    productionCenter?: Nullable<ProductionPlanningProductionCenter>;
    roomId?: Nullable<string>;
    room?: Nullable<ProductionPlanningRoom>;
    equipmentFormats?: Nullable<Nullable<ProductionPlanningEquipmentFormat>[]>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ProductionPlanningIssueType {
    id: string;
    rowId: GraphQLInt;
    name: GraphQLString;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ProductionPlanningProcess {
    id: string;
    rowId: GraphQLInt;
    name: GraphQLString;
    isWeightRequired: GraphQLBoolean;
    isEquipmentRequired: GraphQLBoolean;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ProductionPlanningProduct {
    id: string;
    rowId: GraphQLInt;
    name: GraphQLString;
    reference: GraphQLString;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ProductionPlanningProductionCenter {
    id: string;
    rowId: GraphQLInt;
    name: GraphQLString;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ProductionPlanningProductionOrderHeader {
    id: string;
    rowId: GraphQLInt;
    productionCenterId: string;
    productionCenter?: Nullable<ProductionPlanningProductionCenter>;
    code?: Nullable<GraphQLString>;
    status: ProductionPlanningProductionOrderHeaderStatusEnum;
    productId: string;
    product?: Nullable<ProductionPlanningProduct>;
    estimatedStartDate?: Nullable<GraphQLISODateTime>;
    estimatedEndDate?: Nullable<GraphQLISODateTime>;
    startDate?: Nullable<GraphQLISODateTime>;
    endDate?: Nullable<GraphQLISODateTime>;
    totalEstimatedWeight?: Nullable<GraphQLInt>;
    totalWeight?: Nullable<GraphQLInt>;
    totalProcessedWeight?: Nullable<GraphQLInt>;
    totalDuration?: Nullable<GraphQLInt>;
    positions?: Nullable<Nullable<ProductionPlanningProductionOrderPosition>[]>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ProductionPlanningProductionOrderPositionEvent {
    id: string;
    rowId: GraphQLInt;
    productionOrderPositionId: string;
    productionOrderPosition?: Nullable<ProductionPlanningProductionOrderPosition>;
    accountId?: Nullable<string>;
    account?: Nullable<IamAccount>;
    status: ProductionPlanningProductionOrderPositionEventStatusEnum;
    processId: string;
    process?: Nullable<ProductionPlanningProcess>;
    roomId?: Nullable<string>;
    room?: Nullable<ProductionPlanningRoom>;
    equipmentId?: Nullable<string>;
    equipment?: Nullable<ProductionPlanningEquipment>;
    startAt?: Nullable<GraphQLISODateTime>;
    endAt?: Nullable<GraphQLISODateTime>;
    typeStop: ProductionPlanningProductionOrderPositionEventTypeStopEnum;
    issueTypeId?: Nullable<string>;
    issueType?: Nullable<ProductionPlanningIssueType>;
    totalDuration?: Nullable<GraphQLInt>;
    observations?: Nullable<GraphQLString>;
    totalWeight?: Nullable<GraphQLInt>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ProductionPlanningProductionOrderPosition {
    id: string;
    rowId: GraphQLInt;
    productionOrderHeaderId: string;
    productionOrderHeader?: Nullable<ProductionPlanningProductionOrderHeader>;
    status: ProductionPlanningProductionOrderPositionStatusEnum;
    code?: Nullable<GraphQLString>;
    batch?: Nullable<GraphQLString>;
    roomIds?: Nullable<string[]>;
    equipments?: Nullable<JSON>;
    startDate?: Nullable<GraphQLISODateTime>;
    endDate?: Nullable<GraphQLISODateTime>;
    totalEstimatedWeight?: Nullable<GraphQLInt>;
    totalWeight?: Nullable<GraphQLInt>;
    totalProcessedWeight?: Nullable<GraphQLInt>;
    totalDuration?: Nullable<GraphQLInt>;
    accounts?: Nullable<Nullable<IamAccount>[]>;
    events?: Nullable<Nullable<ProductionPlanningProductionOrderPositionEvent>[]>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ProductionPlanningOperatorAccount {
    id: string;
    username: GraphQLString;
    email?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    surname?: Nullable<GraphQLString>;
}

export interface ProductionPlanningRoom {
    id: string;
    rowId: GraphQLInt;
    name: GraphQLString;
    productionCenterId: string;
    productionCenter?: Nullable<ProductionPlanningProductionCenter>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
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

export interface CoreLang {
    id: GraphQLString;
    name: GraphQLString;
    image?: Nullable<GraphQLString>;
    iso6392: GraphQLString;
    iso6393: GraphQLString;
    ietf: GraphQLString;
    customCode?: Nullable<GraphQLString>;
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
