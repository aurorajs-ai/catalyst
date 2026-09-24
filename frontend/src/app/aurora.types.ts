export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = { [_ in K]?: never };
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  Any: { input: any; output: any; }
  GraphQLBoolean: { input: boolean; output: boolean; }
  GraphQLFloat: { input: number; output: number; }
  GraphQLISODateTime: { input: string; output: string; }
  GraphQLInt: { input: number; output: number; }
  GraphQLString: { input: string; output: string; }
  GraphQLTimestamp: { input: number; output: number; }
  JSON: { input: any; output: any; }
  Upload: { input: File; output: File; }
};

export type BusinessPartnerPortalBusinessPartner = {
  __typename?: 'BusinessPartnerPortalBusinessPartner';
  /** One-to-many relationship with partner contacts. Represents all contact persons associated with this business partner. Each partner can have multiple contacts (e.g., sales representative, technical contact, billing contact). NULL or empty indicates no contacts registered. Used to manage communication channels and relationship points with the partner organization. */
  contacts?: Maybe<Array<Maybe<BusinessPartnerPortalPartnerContact>>>;
  /** Timestamp when the business partner record was created. Automatically set on record creation. Part of the audit trail for tracking partner lifecycle and onboarding history. Used for reporting on partner acquisition patterns. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL indicates an active partner. When set, the partner is hidden from normal queries but preserved for audit purposes and historical data integrity. Deleted partners cannot be used in new transactions but existing relationships and history remain accessible. Used for compliance with data retention policies while maintaining referential integrity. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Primary email address for official communications with the business partner. Used for sending invoices, contracts, notifications, and general correspondence. Should be a valid business email address. NULL indicates no email on record. Not necessarily the email of a specific contact person (use partner-contact for that). */
  email?: Maybe<Scalars['GraphQLString']['output']>;
  /** External system identifier for the business partner. Used to link this record to the source ERP system (e.g., customer/vendor number in SAP, Oracle, or Dynamics). Enables bidirectional synchronization with external systems. NULL indicates standalone operation without ERP integration. Example: "CUST-00012345" or "0000001234" (SAP customer number). */
  externalId?: Maybe<Scalars['GraphQLString']['output']>;
  /** Unique identifier for the business partner. UUID v4 format, generated automatically on creation. Used as primary key for referencing this partner across the system and in all related modules (contacts, collection modes). */
  id: Scalars['ID']['output'];
  meta?: Maybe<Scalars['JSON']['output']>;
  /** One-to-many relationship with payment collection modes. Represents all configured payment collection methods for this business partner (bank accounts, credit cards, payment gateways). Each partner can have multiple payment collection modes for different payment scenarios. NULL or empty indicates no payment collection modes configured. Used during payment processing and invoice generation. */
  paymentCollectionModes?: Maybe<Array<Maybe<BusinessPartnerPortalPaymentCollectionMode>>>;
  phone?: Maybe<Scalars['GraphQLString']['output']>;
  phoneCountryPrefix?: Maybe<Scalars['GraphQLString']['output']>;
  phoneSanitized?: Maybe<Scalars['GraphQLString']['output']>;
  /** Auto-incrementing sequential identifier for the business partner. Used for internal ordering, human-readable reference numbers, and optimized queries. Not exposed in external APIs. Provides a stable, predictable identifier for database operations. */
  rowId: Scalars['GraphQLInt']['output'];
  tenant?: Maybe<IamTenant>;
  /** Foreign key reference to the IAM tenant that owns this business partner. One-to-one relationship — each business partner belongs to exactly one tenant for multi-tenancy data isolation. Required field. Constraint avoided to prevent circular dependencies across bounded contexts (iam ↔ business-partner-portal). */
  tenantId: Scalars['ID']['output'];
  /** Tax identification number or VAT number for the business partner. Format varies by country (e.g., EIN in US, VAT in EU, RFC in Mexico). Used for tax reporting, invoice generation, and legal compliance. NULL indicates no tax ID registered (may be required based on business rules). Must be validated against country-specific formats where applicable. */
  tin?: Maybe<Scalars['GraphQLString']['output']>;
  /** Classification of the business partner relationship. CUSTOMER: Buys products/services. SUPPLIER: Provides goods to the company. VENDOR: Provides services to the company. AFFILIATE: Marketing or referral partner. PARTNER: Strategic business partner. OTHER: Any other relationship type. Used to filter partners and apply specific business rules based on relationship type. */
  type: Array<Scalars['GraphQLString']['output']>;
  /** Timestamp of the last modification to this business partner record. Automatically updated on any field change. Used for tracking partner data evolution, cache invalidation, and audit compliance. Important for monitoring partner data quality and identifying stale records. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Official website URL of the business partner. Used for reference and due diligence. Should be a complete URL including protocol (e.g., https://example.com). NULL indicates no website on record. Not validated for accessibility but should be a well-formed URL. */
  website?: Maybe<Scalars['GraphQLString']['output']>;
};

export type BusinessPartnerPortalBusinessPartnerTenantGroupInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name: Scalars['GraphQLString']['input'];
};

export enum BusinessPartnerPortalBusinessPartnerTypeEnum {
  AFFILIATE = 'AFFILIATE',
  CUSTOMER = 'CUSTOMER',
  OTHER = 'OTHER',
  PARTNER = 'PARTNER',
  SUPPLIER = 'SUPPLIER',
  VENDOR = 'VENDOR'
}

export type BusinessPartnerPortalCreateBusinessPartnerInput = {
  email?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  meta?: InputMaybe<Scalars['JSON']['input']>;
  phone?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneCountryPrefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneSanitized?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenant: BusinessPartnerPortalBusinessPartnerTenantGroupInput;
  tenantId: Scalars['ID']['input'];
  tin?: InputMaybe<Scalars['GraphQLString']['input']>;
  type: Array<Scalars['GraphQLString']['input']>;
  website?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type BusinessPartnerPortalCreateLegalEntityInput = {
  addressLine1?: InputMaybe<Scalars['GraphQLString']['input']>;
  addressLine2?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreaLevel1Id?: InputMaybe<Scalars['ID']['input']>;
  administrativeAreaLevel2Id?: InputMaybe<Scalars['ID']['input']>;
  administrativeAreaLevel3Id?: InputMaybe<Scalars['ID']['input']>;
  city?: InputMaybe<Scalars['GraphQLString']['input']>;
  code: Scalars['GraphQLString']['input'];
  countryId: Scalars['ID']['input'];
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  legalName?: InputMaybe<Scalars['GraphQLString']['input']>;
  mailboxAddress?: InputMaybe<Scalars['GraphQLString']['input']>;
  mailboxCredentials?: InputMaybe<Scalars['GraphQLString']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  name: Scalars['GraphQLString']['input'];
  postalCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  registrationNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  tin: Scalars['GraphQLString']['input'];
};

export type BusinessPartnerPortalCreateOperationTypeInput = {
  code: Scalars['GraphQLString']['input'];
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  name: Scalars['GraphQLString']['input'];
};

export type BusinessPartnerPortalCreatePartnerContactInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  businessPartnerId: Scalars['ID']['input'];
  department?: InputMaybe<Scalars['GraphQLString']['input']>;
  email: Scalars['GraphQLString']['input'];
  firstName: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  isPrincipal: Scalars['GraphQLBoolean']['input'];
  isUser: Scalars['GraphQLBoolean']['input'];
  lastName: Scalars['GraphQLString']['input'];
  mobile?: InputMaybe<Scalars['GraphQLString']['input']>;
  mobileCountryPrefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  mobileSanitized?: InputMaybe<Scalars['GraphQLString']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  password?: InputMaybe<Scalars['GraphQLString']['input']>;
  phone?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneCountryPrefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneSanitized?: InputMaybe<Scalars['GraphQLString']['input']>;
  position?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenantId: Scalars['ID']['input'];
};

export type BusinessPartnerPortalCreatePaymentCollectionModeInput = {
  accountHolderName?: InputMaybe<Scalars['GraphQLString']['input']>;
  accountNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  bankName?: InputMaybe<Scalars['GraphQLString']['input']>;
  businessPartnerId: Scalars['ID']['input'];
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  expirationDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  iban?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  isPrimary: Scalars['GraphQLBoolean']['input'];
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
  lastUsedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  paymentModeId: Scalars['ID']['input'];
  routingNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  swiftCode?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type BusinessPartnerPortalCreatePaymentModeInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isAccountNumberRequired: Scalars['GraphQLBoolean']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  isRecurringSupported: Scalars['GraphQLBoolean']['input'];
  isRoutingInfoRequired: Scalars['GraphQLBoolean']['input'];
  meta?: InputMaybe<Scalars['JSON']['input']>;
  name: Scalars['GraphQLString']['input'];
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  type: BusinessPartnerPortalPaymentModeTypeEnum;
};

export type BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput = {
  approvalNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  businessPartnerId: Scalars['ID']['input'];
  currencyCode: Scalars['GraphQLString']['input'];
  discountAmount: Scalars['GraphQLFloat']['input'];
  dueDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalSystemCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  invoiceDate: Scalars['GraphQLISODateTime']['input'];
  invoiceNumber: Scalars['GraphQLString']['input'];
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  paidAmount: Scalars['GraphQLFloat']['input'];
  paymentTermDays?: InputMaybe<Scalars['GraphQLInt']['input']>;
  receivedDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum;
  subtotal: Scalars['GraphQLFloat']['input'];
  supplierDocument?: InputMaybe<BusinessPartnerPortalCreateSupplierDocumentInput>;
  supplierInvoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  taxAmount: Scalars['GraphQLFloat']['input'];
  totalAmount: Scalars['GraphQLFloat']['input'];
};

export type BusinessPartnerPortalCreatePurchaseInvoicePositionInput = {
  description: Scalars['GraphQLString']['input'];
  discountAmount: Scalars['GraphQLFloat']['input'];
  discountPercent: Scalars['GraphQLFloat']['input'];
  expenseCategory?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  positionNumber: Scalars['GraphQLInt']['input'];
  positionTotal: Scalars['GraphQLFloat']['input'];
  productCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  purchaseInvoiceHeaderId: Scalars['ID']['input'];
  quantity: Scalars['GraphQLFloat']['input'];
  subtotal: Scalars['GraphQLFloat']['input'];
  taxAmount: Scalars['GraphQLFloat']['input'];
  taxPercent: Scalars['GraphQLFloat']['input'];
  unitPrice: Scalars['GraphQLFloat']['input'];
};

export type BusinessPartnerPortalCreateSalesInvoiceHeaderInput = {
  businessPartnerId: Scalars['ID']['input'];
  currencyCode: Scalars['GraphQLString']['input'];
  customerNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  discountAmount: Scalars['GraphQLFloat']['input'];
  dueDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalSystemCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  invoiceDate: Scalars['GraphQLISODateTime']['input'];
  invoiceNumber: Scalars['GraphQLString']['input'];
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  paidAmount: Scalars['GraphQLFloat']['input'];
  paymentTermDays?: InputMaybe<Scalars['GraphQLInt']['input']>;
  status: BusinessPartnerPortalSalesInvoiceHeaderStatusEnum;
  subtotal: Scalars['GraphQLFloat']['input'];
  taxAmount: Scalars['GraphQLFloat']['input'];
  totalAmount: Scalars['GraphQLFloat']['input'];
};

export type BusinessPartnerPortalCreateSalesInvoicePositionInput = {
  description: Scalars['GraphQLString']['input'];
  discountAmount: Scalars['GraphQLFloat']['input'];
  discountPercent: Scalars['GraphQLFloat']['input'];
  id: Scalars['ID']['input'];
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  positionNumber: Scalars['GraphQLInt']['input'];
  positionTotal: Scalars['GraphQLFloat']['input'];
  productCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  quantity: Scalars['GraphQLFloat']['input'];
  salesInvoiceHeaderId: Scalars['ID']['input'];
  subtotal: Scalars['GraphQLFloat']['input'];
  taxAmount: Scalars['GraphQLFloat']['input'];
  taxPercent: Scalars['GraphQLFloat']['input'];
  unitPrice: Scalars['GraphQLFloat']['input'];
};

export type BusinessPartnerPortalCreateSupplierDocumentInput = {
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  documentNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  documentType?: InputMaybe<BusinessPartnerPortalSupplierDocumentDocumentTypeEnum>;
  errorCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  errorMessage?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalCompanyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalDocumentId?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalProcessingStatus?: InputMaybe<Scalars['GraphQLString']['input']>;
  file?: InputMaybe<Scalars['JSON']['input']>;
  fileHash?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isArchived: Scalars['GraphQLBoolean']['input'];
  lastRetryAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  legalEntityId?: InputMaybe<Scalars['ID']['input']>;
  linkedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  ocrConfidenceScore?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  ocrData?: InputMaybe<Scalars['JSON']['input']>;
  processedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  purchaseInvoiceHeaderId?: InputMaybe<Scalars['ID']['input']>;
  receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
  rejectionNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  retryCount: Scalars['GraphQLInt']['input'];
  sentForProcessingAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  status: BusinessPartnerPortalSupplierDocumentStatusEnum;
  supplierInvoiceAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  supplierInvoiceDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  supplierInvoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
};

export type BusinessPartnerPortalLegalEntity = {
  __typename?: 'BusinessPartnerPortalLegalEntity';
  /** First line of the registered legal address (street and number). Printed on invoices as thefiscal address of the entity. Kept as an embedded field instead of a relationship because afull address model (partner-address) is deferred to phase 2; the country and administrativearea still resolve through their own relationships below. */
  addressLine1?: Maybe<Scalars['GraphQLString']['output']>;
  /** Second line of the registered legal address (floor, suite, building). Complements addressLine1on printed documents. NULL when a single line is sufficient. */
  addressLine2?: Maybe<Scalars['GraphQLString']['output']>;
  administrativeAreaLevel1?: Maybe<CommonAdministrativeAreaLevel1>;
  /** Foreign key reference to the first-level administrative division (state, province, region) of the legal entity's registered legal address, from the common bounded context. Links to common/administrative-area-level-1 module for standardized data. Constraint avoided to prevent circular dependencies across bounded contexts. NULL indicates not specified or not applicable. */
  administrativeAreaLevel1Id?: Maybe<Scalars['ID']['output']>;
  administrativeAreaLevel2?: Maybe<CommonAdministrativeAreaLevel2>;
  /** Foreign key reference to the second-level administrative division (county, district, comarca) of the legal entity's registered legal address, from the common bounded context. Links to common/administrative-area-level-2 module for standardized data. Constraint avoided to prevent circular dependencies across bounded contexts. NULL indicates not specified or not applicable. */
  administrativeAreaLevel2Id?: Maybe<Scalars['ID']['output']>;
  administrativeAreaLevel3?: Maybe<CommonAdministrativeAreaLevel3>;
  /** Foreign key reference to the third-level administrative division (municipality, township, city district) of the legal entity's registered legal address, from the common bounded context. Links to common/administrative-area-level-3 module for standardized data. Constraint avoided to prevent circular dependencies across bounded contexts. NULL indicates not specified or not applicable. */
  administrativeAreaLevel3Id?: Maybe<Scalars['ID']['output']>;
  /** City or locality of the registered legal address. Used for document printing and fiscalreporting. */
  city?: Maybe<Scalars['GraphQLString']['output']>;
  /** Internal, human-facing business key of the legal entity within the portal (e.g., "ES-MAD-01"). Chosen by the portal, not by SAP — it does not represent the SAP company code (see externalId for that). Used as the readable identifier in listings and manual document assignment. */
  code: Scalars['GraphQLString']['output'];
  country?: Maybe<CommonCountry>;
  /** Foreign key reference to the country of the legal entity's registered legal address, from the common bounded context. Required field used for fiscal reporting and invoice printing. Links to common/country module for standardized country data. Constraint avoided to prevent circular dependencies across bounded contexts. */
  countryId: Scalars['ID']['output'];
  /** Timestamp when the legal entity record was created. Automatically set on record creation.Part of the audit trail of master data. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL indicates an active record. When set, the legal entity is hiddenfrom normal queries but preserved because historical invoices must keep referencing it. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Company code of this legal entity in SAP (e.g., "1000"), the same externalId pattern used across this bounded context (see business-partner.externalId). Used to address the company when its invoices are sent to SAP. NULL indicates the legal entity is not yet mapped to a SAP company code. */
  externalId?: Maybe<Scalars['GraphQLString']['output']>;
  /** Unique identifier for the legal entity. UUID v4 format, generated automatically on creation.Used as primary key for referencing this legal entity across the system, notably from invoiceheaders as the issuing/receiving company. */
  id: Scalars['ID']['output'];
  /** Indicates whether the legal entity is operational. Inactive entities are preserved forhistorical documents but cannot be assigned to new invoices or configurations. Used to retirecompanies after mergers or closures without losing document history. */
  isActive: Scalars['GraphQLBoolean']['output'];
  /** True when the legal entity has everything the automatic invoice flow needs: externalId, mailboxAddress and mailboxCredentials all present. Maintained by the create and update-by-id handlers, never supplied by the client. Drives the incomplete-configuration indicator and lets ingestion skip incomplete companies. */
  isConfigurationComplete: Scalars['GraphQLBoolean']['output'];
  /** Full registered name of the company as it appears in the commercial registry and on legaldocuments (e.g., "Acme Iberia Sociedad Limitada Unipersonal"). Used for invoice printing andlegal compliance. NULL indicates the trade name is also the legal name. */
  legalName?: Maybe<Scalars['GraphQLString']['output']>;
  /** E-mail address of the mailbox where this legal entity receives supplier invoices. Read by the automatic invoice ingestion process. NULL means the legal entity does not receive invoices by mail yet, and the ingestion process skips it. */
  mailboxAddress?: Maybe<Scalars['GraphQLString']['output']>;
  /** Secret the platform presents to the mail provider to read mailboxAddress. Opaque to this module — its internal format belongs to the mailbox adapter that consumes it. Encrypted at rest, never returned by any read, decrypted only server-side. Always masked to `undefined` by `@Format` on read — declared nullable here to tolerate that. */
  mailboxCredentials?: Maybe<Scalars['GraphQLString']['output']>;
  /** Free-form extension attributes for customer-specific or ERP-specific data that does notwarrant a dedicated column (e.g., fiscal year variant, chart of accounts code). Not queryablethrough indexed filters; promote a key to a real column when it becomes load-bearing. */
  meta?: Maybe<Scalars['JSON']['output']>;
  /** Trade or short name of the legal entity used in listings, selectors, and document headers.May differ from the registered legal name (e.g., "Acme Iberia" vs "Acme Iberia S.L.U.").Indexed to support search by name. */
  name: Scalars['GraphQLString']['output'];
  /** Postal code of the registered legal address. Format varies by country. Used for documentprinting and fiscal reporting. */
  postalCode?: Maybe<Scalars['GraphQLString']['output']>;
  /** Commercial registry identification of the company (e.g., registro mercantil entry in Spain,company number in UK). Used on legal documents and for due diligence. NULL indicates theregistration reference is not recorded. */
  registrationNumber?: Maybe<Scalars['GraphQLString']['output']>;
  /** Auto-incrementing sequential identifier for the legal entity. Used for internal ordering,human-readable reference numbers, and optimized queries. Not exposed in external APIs. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Tax identification number of the legal entity (e.g., NIF/CIF in Spain, VAT number in EU, EINin US). Required because the legal entity is the fiscal party on every invoice it issues orreceives. Format varies by country; must be validated against country-specific formats whereapplicable. */
  tin: Scalars['GraphQLString']['output'];
  /** Timestamp of the last modification to this legal entity record. Automatically updated on anyfield change. Used for audit compliance and ERP synchronization deltas. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type BusinessPartnerPortalOperationType = {
  __typename?: 'BusinessPartnerPortalOperationType';
  /** Unique operation type code used for identification and system integrations. Should be uppercase and alphanumeric (e.g., "NATIONAL", "INTRA_COMMUNITY", "EXTRA_COMMUNITY"). Required and unique across all operation types because tax eligibility rules and integrations reference the type by this stable key instead of by its display name. */
  code: Scalars['GraphQLString']['output'];
  /** Timestamp when the operation type was created. Set automatically on record creation. Part of the audit trail of the catalog, used to know when each classification became available. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Deletion timestamp required by the module contract of the framework. NULL indicates the operation type has not been deleted. Kept for schema consistency with the rest of the bounded context. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Free-text explanation of the operation type, such as when it applies and which tax treatment it usually implies. NULL indicates no explanation was provided. Meant as guidance for users choosing an operation type; it is never used for business logic. */
  description?: Maybe<Scalars['GraphQLString']['output']>;
  /** Unique identifier for the operation type. UUID v4 format, generated automatically on creation. Used as primary key for referencing this operation type from any document or configuration that needs to classify a transaction. */
  id: Scalars['ID']['output'];
  /** Indicates whether the operation type is currently available for use. When false, the operation type should not be offered for new documents, while records that already reference it stay valid. Prefer deactivating over deleting so historical invoices keep their classification. Required field, defaults to true. */
  isActive: Scalars['GraphQLBoolean']['output'];
  /** Human-readable name of the operation type displayed in user interfaces and reports (e.g., "National", "Intra-community", "Extra-community"). Required so users can tell operation types apart in selection lists and on invoices, where the code alone is not descriptive enough. */
  name: Scalars['GraphQLString']['output'];
  /** Auto-incrementing sequential identifier for the operation type. Used for internal ordering, human-readable reference, and optimized queries. Provides a stable identifier for database operations and sorting. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp of the last modification to this operation type. Updated automatically on any change. Used for audit and for cache invalidation of consumers that read the catalog. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type BusinessPartnerPortalPartnerContact = {
  __typename?: 'BusinessPartnerPortalPartnerContact';
  account?: Maybe<IamAccount>;
  /** Foreign key reference to the IAM account for portal authentication. One-to-one relationship - each contact can have at most one account. NULL when isUser is false (contact without portal access). When set, the contact can authenticate using the linked account's credentials. Unique index ensures no two contacts share the same account. Constraint avoided to prevent circular dependencies across bounded contexts (iam ↔ business-partner-portal). */
  accountId?: Maybe<Scalars['ID']['output']>;
  businessPartner?: Maybe<BusinessPartnerPortalBusinessPartner>;
  /** Foreign key reference to the business partner this contact belongs to. Each contact is associated with exactly one partner organization. Required field establishing the many-to-one relationship. Indexed for efficient queries when loading all contacts for a specific partner. Constraint enforced to maintain referential integrity. */
  businessPartnerId: Scalars['ID']['output'];
  /** Timestamp when the contact record was created. Automatically set on record creation. Part of the audit trail for tracking contact management history and relationship development. Used for reporting on contact acquisition patterns. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL indicates an active contact. When set, the contact is hidden from normal queries but preserved for audit purposes and historical communication records. Deleted contacts cannot be used in new communications but existing interaction history remains accessible. Used for compliance with data retention policies while maintaining referential integrity. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Department or division where the contact works (e.g., "Sales", "Procurement", "Finance", "Technical Support"). Used to categorize contacts and route inquiries to the correct department. NULL indicates department not specified. Useful for large partner organizations with multiple departments. */
  department?: Maybe<Scalars['GraphQLString']['output']>;
  /** Business email address of the contact person. Required field for direct communication. Must be a valid, active email address. Used for sending notifications, documents, and correspondence. Indexed for fast lookups. Should be unique per contact but not enforced to allow shared departmental emails in some cases. */
  email: Scalars['GraphQLString']['output'];
  /** First name (given name) of the contact person. Required for personal identification and communication. Used in email greetings, letters, and personal addressing. Should be the preferred first name used by the contact. Cannot be empty to ensure proper identification. */
  firstName: Scalars['GraphQLString']['output'];
  /** Unique identifier for the partner contact. UUID v4 format, generated automatically on creation. Used as primary key for referencing this contact across the system, in communications tracking, and interaction logs. */
  id: Scalars['ID']['output'];
  /** Indicates whether the contact is currently active. When false, the contact is no longer with the organization or should not be contacted. Inactive contacts are preserved for historical records but not used in active communications. Use instead of hard deletion to maintain audit trail. Required field, defaults to true. */
  isActive: Scalars['GraphQLBoolean']['output'];
  /** Indicates if this is the primary contact for the business partner. Primary contact is the main point of contact and receives general communications by default. Only one contact per partner should be primary. When true, this contact is displayed first and used as default in partner communications. Defaults to false. Required field. */
  isPrincipal: Scalars['GraphQLBoolean']['output'];
  /** Indicates whether this contact has portal access credentials. When true, the contact can authenticate to the Business Partner Portal to perform operations like uploading invoices, viewing documents, and managing partner data. The associated account is referenced via accountId. When false, the contact is informational only without system access. Defaults to false. Required field. */
  isUser: Scalars['GraphQLBoolean']['output'];
  /** Last name (family name) of the contact person. Required for personal identification and formal communications. Used in sorting, searching, and formal addressing. Indexed for fast search operations when looking up contacts by last name. Combined with firstName for full name display. */
  lastName: Scalars['GraphQLString']['output'];
  /** Mobile phone number of the contact with full formatting including country prefix (e.g., +54 9 11 1234-5678). Used for display purposes in user-facing interfaces and partner directories. Preferred channel for urgent communications and SMS/WhatsApp notifications. NULL indicates no mobile number provided. Works together with mobileCountryPrefix and mobileSanitized to provide complete mobile handling. */
  mobile?: Maybe<Scalars['GraphQLString']['output']>;
  /** Country calling code for the mobile number without the plus sign (e.g., 54 for Argentina, 1 for USA, 34 for Spain). Used to identify the country for SMS routing, WhatsApp Business API integration, and mobile number validation rules. NULL when no mobile phone is provided. Must be consistent with the country prefix embedded in the mobile field. */
  mobileCountryPrefix?: Maybe<Scalars['GraphQLString']['output']>;
  /** Mobile number stripped of all formatting characters, containing only digits (e.g., 5491112345678). Used for SMS gateway integrations, WhatsApp Business API, and deduplication checks. Hidden from detail views to avoid displaying redundant phone information. NULL when no mobile phone is provided. Automatically derived from the mobile field during creation or update. */
  mobileSanitized?: Maybe<Scalars['GraphQLString']['output']>;
  /** Free-text field for additional notes about the contact. Can include preferences, communication tips, relationship history, or any other relevant observations. NULL indicates no notes. Examples: "Prefers morning calls", "Decision maker for technical purchases", "On vacation until [date]". Not used for structured data or business logic. */
  notes?: Maybe<Scalars['GraphQLString']['output']>;
  /** Landline phone number of the contact with full formatting including country and area codes (e.g., +54 11 4567-8901). Used for display purposes in user-facing interfaces, partner directories, and printed communications. NULL indicates no landline number provided. Works together with phoneCountryPrefix and phoneSanitized to provide complete phone handling. */
  phone?: Maybe<Scalars['GraphQLString']['output']>;
  /** Country calling code for the landline number without the plus sign (e.g., 54 for Argentina, 1 for USA, 34 for Spain). Used to identify the country for call routing and phone number validation rules. NULL when no landline phone is provided. Must be consistent with the country prefix embedded in the phone field. */
  phoneCountryPrefix?: Maybe<Scalars['GraphQLString']['output']>;
  /** Landline number stripped of all formatting characters, containing only digits (e.g., 541145678901). Used for telephony API integrations, automated dialing systems, and deduplication checks. Hidden from detail views to avoid displaying redundant phone information. NULL when no landline phone is provided. Automatically derived from the phone field during creation or update. */
  phoneSanitized?: Maybe<Scalars['GraphQLString']['output']>;
  /** Job title or position of the contact within their organization (e.g., "Sales Manager", "CEO", "Technical Lead", "Purchasing Director"). Used to understand the contact's role, authority level, and area of responsibility. NULL indicates position not specified. Helps route communications to appropriate personnel. */
  position?: Maybe<Scalars['GraphQLString']['output']>;
  /** Auto-incrementing sequential identifier for the partner contact. Used for internal ordering, human-readable reference, and optimized queries. Not exposed in external APIs. Provides a stable identifier for database operations. */
  rowId: Scalars['GraphQLInt']['output'];
  tenant?: Maybe<IamTenant>;
  /** Foreign key reference to the tenant this contact belongs to. Each contact is associated with exactly one tenant organization. Required field establishing the many-to-one relationship. Indexed for efficient queries when loading all contacts for a specific tenant. Constraint enforced to maintain referential integrity. */
  tenantId: Scalars['ID']['output'];
  /** Timestamp of the last modification to this contact record. Automatically updated on any field change. Used for tracking contact data evolution, cache invalidation, and audit compliance. Important for monitoring data quality and identifying outdated contact information. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type BusinessPartnerPortalPaymentCollectionMode = {
  __typename?: 'BusinessPartnerPortalPaymentCollectionMode';
  /** Name of the account holder as it appears on bank statements or credit cards. Used for verification and matching during payment processing. Should match legal name or authorized user. NULL indicates not required or not applicable. Examples: "John Smith", "ABC Corporation", "John Smith DBA Smith's Shop". Important for avoiding payment rejections. */
  accountHolderName?: Maybe<Scalars['GraphQLString']['output']>;
  /** Bank account number, credit card number (last 4 digits only for security), or digital wallet identifier. Required when paymentMode.isAccountNumberRequired is true. Should be masked or partially hidden in UI for security (e.g., show only last 4 digits). NULL indicates not applicable for this payment mode. Used in payment processing. Format varies by payment mode and country. */
  accountNumber?: Maybe<Scalars['GraphQLString']['output']>;
  /** Name of the financial institution or bank. Used for reference and documentation. NULL indicates not applicable (e.g., for digital wallets or credit cards). Examples: "Chase Bank", "HSBC", "Banco Santander". Useful for financial reporting and partner communication. Not used for routing (see routingNumber). */
  bankName?: Maybe<Scalars['GraphQLString']['output']>;
  businessPartner?: Maybe<BusinessPartnerPortalBusinessPartner>;
  /** Foreign key reference to the business partner this payment collection mode belongs to. Each payment collection mode is owned by exactly one partner. Required field establishing the many-to-one relationship. Indexed for efficient queries when loading all payment collection modes for a specific partner. Constraint enforced to maintain referential integrity. Partners can have multiple payment collection modes for different payment scenarios. */
  businessPartnerId: Scalars['ID']['output'];
  /** Timestamp when the payment collection mode was created. Automatically set on record creation. Part of the audit trail for tracking payment method configuration history. Used for reporting on payment method setup patterns and partner onboarding analysis. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** ISO 4217 three-letter currency code for this payment collection mode (e.g., "USD", "EUR", "GBP", "MXN"). Indicates the currency in which payments will be processed. NULL indicates base system currency is used. Important for multi-currency operations and exchange rate calculations. Must be a valid, supported currency in the system. */
  currencyCode?: Maybe<Scalars['GraphQLString']['output']>;
  /** Soft delete timestamp. NULL indicates an active payment collection mode. When set, the payment collection mode is hidden from normal queries but preserved for audit purposes and historical payment records. Deleted payment collection modes cannot be used in new transactions but existing payment history and audit logs remain accessible. Used for compliance with data retention policies, PCI-DSS requirements, and maintaining referential integrity. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Expiration date for time-limited payment methods (credit cards, prepaid cards). NULL indicates no expiration or not applicable. Used to alert users about expiring payment methods and prevent failed transactions. Format: YYYY-MM-DD. System should warn before expiration and block use after expiration. Only month and year are typically relevant (day defaults to last day of month). */
  expirationDate?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** International Bank Account Number (IBAN). ISO 13616 standard format, up to 34 alphanumeric characters. Used for SEPA and international transfers within Europe and supported countries. NULL indicates not applicable or not required. Example: DE89370400440532013000. Validated against checksum algorithm. Required for European bank transfers and recommended for international payments. */
  iban?: Maybe<Scalars['GraphQLString']['output']>;
  /** Unique identifier for the payment collection mode. UUID v4 format, generated automatically on creation. Used as primary key for referencing this collection configuration in payment processing, invoicing, and financial transactions. */
  id: Scalars['ID']['output'];
  /** Indicates whether the payment collection mode is currently valid and usable. When false, the payment method is disabled (e.g., expired card, closed account, payment method removed by partner) but preserved for historical records. Inactive payment collection modes cannot be used in new transactions but existing payment history remains valid. Use instead of hard deletion to maintain audit trail. Required field, defaults to true. */
  isActive: Scalars['GraphQLBoolean']['output'];
  /** Indicates if this is the primary payment collection mode for the business partner. Primary payment collection mode is used as default in payment processing when no specific method is requested. Only one payment collection mode per partner should be primary. When true, this method is displayed first and used as fallback. Defaults to false. Required field. */
  isPrimary: Scalars['GraphQLBoolean']['output'];
  /** User-friendly label or nickname for this payment collection mode (e.g., "Main Bank Account", "Business Credit Card", "Backup Payment Method"). Used for quick identification in selection lists and UI. NULL indicates no label specified (system generates label from payment mode and last digits). Makes it easier to distinguish between multiple payment collection modes of the same type. */
  label?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp of the last successful payment processed using this payment collection mode. NULL indicates never used. Automatically updated when a payment is successfully processed. Used to identify unused payment methods, track payment patterns, and alert about stale configurations. Useful for cleanup and optimization of payment method records. */
  lastUsedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Free-text field for additional notes about this payment collection mode. Can include special instructions, limitations, processing notes, or verification details. NULL indicates no notes. Examples: "Use only for large transactions", "Requires 3D Secure verification", "Partner prefers this for recurring payments", "Contact before processing". Not used for structured data or business logic. */
  notes?: Maybe<Scalars['GraphQLString']['output']>;
  paymentMode?: Maybe<BusinessPartnerPortalPaymentMode>;
  /** Foreign key reference to the payment mode catalog defining the type of payment method (credit card, bank transfer, etc.). Required field establishing the many-to-one relationship. Indexed for efficient queries and reporting by payment type. Constraint enforced to ensure valid payment methods. Determines which fields are required (e.g., account number for bank transfer). */
  paymentModeId: Scalars['ID']['output'];
  /** Bank routing number, SWIFT code, sort code, or other routing identifier. Required when paymentMode.isRoutingInfoRequired is true. Format varies by country and payment network. NULL indicates not required or not applicable. Examples: "026009593" (US routing), "CHASUS33" (SWIFT), "20-00-00" (UK sort code). Critical for wire transfers and international payments. */
  routingNumber?: Maybe<Scalars['GraphQLString']['output']>;
  /** Auto-incrementing sequential identifier for the payment collection mode. Used for internal ordering, human-readable reference, and optimized queries. Not exposed in external APIs. Provides a stable identifier for database operations. */
  rowId: Scalars['GraphQLInt']['output'];
  /** SWIFT/BIC code for international wire transfers. 8 or 11 characters identifying the bank (ISO 9362 standard). Required for cross-border payments outside SEPA zone. NULL indicates not applicable or domestic-only account. Example: COBADEFFXXX. Used together with IBAN for international transfers or with accountNumber for non-IBAN countries. */
  swiftCode?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp of the last modification to this payment collection mode. Automatically updated on any field change. Used for tracking payment configuration evolution, cache invalidation, and audit compliance. Important for monitoring changes to sensitive payment information and security audits. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type BusinessPartnerPortalPaymentMode = {
  __typename?: 'BusinessPartnerPortalPaymentMode';
  /** Unique payment mode code used for identification and system integrations. Should be uppercase, alphanumeric, and follow consistent naming conventions (e.g., "CREDIT_CARD", "BANK_TRANSFER", "CASH", "WIRE", "PAYPAL", "CHECK"). Must be unique across all payment modes. Used in business logic, integrations, and reports. Cannot be changed once assigned to maintain consistency. */
  code?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp when the payment mode was created. Automatically set on record creation. Part of the audit trail for tracking payment method configuration history. Used for reporting on payment method adoption patterns. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL indicates an active payment mode. When set, the payment mode is hidden from normal queries but preserved for audit purposes and historical transaction records. Deleted payment modes cannot be used in new payment-collection-mode configurations but existing configurations and historical data remain accessible. Used for compliance with data retention policies while maintaining referential integrity. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Detailed description of the payment mode, including usage guidelines, processing time, fees, or special considerations. NULL indicates no description provided. Examples: "Credit card payments are processed immediately with a 2.9% fee", "Bank transfers may take 1-3 business days to clear". Used for user guidance and documentation. Not used for business logic. */
  description?: Maybe<Scalars['GraphQLString']['output']>;
  /** External system identifier for the business partner. Used to link this record to the source ERP system (e.g., customer/vendor number in SAP, Oracle, or Dynamics). Enables bidirectional synchronization with external systems. NULL indicates standalone operation without ERP integration. Example: "CUST-00012345" or "0000001234" (SAP customer number). */
  externalId?: Maybe<Scalars['GraphQLString']['output']>;
  /** Unique identifier for the payment mode. UUID v4 format, generated automatically on creation. Used as primary key for referencing this payment method across the system and in payment-collection-mode configurations. */
  id: Scalars['ID']['output'];
  /** Indicates whether this payment mode requires a bank account number or similar identifier. When true, payment-collection-mode records using this payment mode must include account details. Used in validation and form rendering. Examples: true for bank transfers (need account number), false for cash (no account needed). Required field, defaults to false. */
  isAccountNumberRequired: Scalars['GraphQLBoolean']['output'];
  /** Indicates whether the payment mode is currently available for use. When false, the payment mode is disabled and should not appear in selection lists or be available for new payment-collection-mode configurations. Inactive modes are preserved for historical records. Use instead of hard deletion to maintain referential integrity. Required field, defaults to true. */
  isActive: Scalars['GraphQLBoolean']['output'];
  /** Indicates whether this payment mode supports recurring or automatic payments. When true, this payment method can be used for subscriptions, automatic billing, or scheduled payments. Used in subscription management and billing systems. Examples: true for credit cards and direct debit, false for cash or checks. Required field, defaults to false. */
  isRecurringSupported: Scalars['GraphQLBoolean']['output'];
  /** Indicates whether this payment mode requires routing information (routing number, SWIFT code, sort code, etc.). When true, payment-collection-mode records must include routing details. Used in validation for international transfers and bank processing. Examples: true for wire transfers (need SWIFT), false for credit cards (no routing needed). Required field, defaults to false. */
  isRoutingInfoRequired: Scalars['GraphQLBoolean']['output'];
  meta?: Maybe<Scalars['JSON']['output']>;
  /** Human-readable name of the payment mode displayed in user interfaces and reports. Should clearly describe the payment method (e.g., "Credit Card", "Bank Transfer", "Cash Payment", "Wire Transfer", "PayPal"). Required field for user identification. Used in selection lists, invoices, and documents. Can be localized for multi-language support. */
  name: Scalars['GraphQLString']['output'];
  /** Auto-incrementing sequential identifier for the payment mode. Used for internal ordering, human-readable reference, and optimized queries. Not exposed in external APIs. Provides a stable identifier for database operations and sorting. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Sort order for displaying payment modes in user interfaces. Lower numbers appear first. NULL indicates no specific order preference (alphabetical fallback). Used to prioritize common or preferred payment methods in selection lists and forms. Examples: 10 (credit card - most common), 20 (bank transfer), 30 (cash), 100 (other methods). */
  sort?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Classification of the payment mode category. ELECTRONIC: Electronic bank transfers, ACH credit (push payments). CASH: Physical cash payments. CHECK: Paper or electronic checks. CARD: Credit/debit card payments. WIRE: Wire transfers, SWIFT. DIRECT_DEBIT: Direct debit, SEPA DD, ACH debit (pull payments initiated by creditor, requires mandate). DIGITAL_WALLET: PayPal, Apple Pay, Google Pay, etc. OTHER: Any other payment method. Used to apply category-specific business rules and reporting. Required field. */
  type: BusinessPartnerPortalPaymentModeTypeEnum;
  /** Timestamp of the last modification to this payment mode. Automatically updated on any field change. Used for tracking payment method configuration evolution, cache invalidation, and audit compliance. Important for monitoring changes to payment processing rules. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export enum BusinessPartnerPortalPaymentModeTypeEnum {
  CARD = 'CARD',
  CASH = 'CASH',
  CHECK = 'CHECK',
  DIGITAL_WALLET = 'DIGITAL_WALLET',
  DIRECT_DEBIT = 'DIRECT_DEBIT',
  ELECTRONIC = 'ELECTRONIC',
  OTHER = 'OTHER',
  WIRE = 'WIRE'
}

export type BusinessPartnerPortalPurchaseInvoiceHeader = {
  __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader';
  /** Notes from the approval process. Can include approver comments, conditions, or reasons for approval/rejection. NULL indicates no approval notes or invoice not yet reviewed. Used for audit trail, workflow transparency, and communicating approval decisions. Important for internal controls and compliance. */
  approvalNotes?: Maybe<Scalars['GraphQLString']['output']>;
  businessPartner?: Maybe<BusinessPartnerPortalBusinessPartner>;
  /** Foreign key linking to the business partner (supplier/vendor) who issued this invoice. Required field - every purchase invoice must be associated with a supplier. Used to retrieve supplier information, apply supplier-specific terms, and track supplier payment history. Links to the business-partner module. Partner type should typically be SUPPLIER or VENDOR. */
  businessPartnerId: Scalars['ID']['output'];
  /** Timestamp when the purchase invoice was created in our system. Automatically set on record creation. Part of the audit trail for tracking invoice processing workflow. Used for reporting on invoice receipt patterns, processing delays, and accounts payable performance metrics. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** ISO 4217 currency code for this invoice (e.g., USD, EUR, GBP, MXN). All monetary amounts in this invoice are in this currency. Required field, defaults to USD. Used for currency conversion, multi-currency reporting, and payment processing. Must be a valid, supported currency code. Important for international suppliers and foreign exchange management. */
  currencyCode: Scalars['GraphQLString']['output'];
  /** Soft delete timestamp. NULL indicates an active invoice. When set, the invoice is hidden from normal queries but preserved for audit purposes and historical data integrity. Deleted invoices cannot be modified but remain accessible for reporting and compliance. Used for data retention policies while maintaining referential integrity. Consider using CANCELLED status instead for voided invoices. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Total discount amount applied by the supplier. Can include line-level discounts and invoice-level discounts (early payment, volume, promotional). Stored in the invoice currency. Required field, defaults to 0.00. Reduces the total amount owed to supplier. Important for cost analysis and supplier performance evaluation. */
  discountAmount: Scalars['GraphQLFloat']['output'];
  /** Date when payment to the supplier is due. May be specified on supplier invoice or calculated from invoiceDate plus payment terms (paymentTermDays). Used for accounts payable scheduling, cash flow planning, and avoiding late payment penalties. NULL indicates no specific due date or special terms. Important for managing working capital and supplier relationships. */
  dueDate?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** External system document identifier. Links this invoice to the source document in the origin ERP (e.g., SAP vendor invoice number, Oracle AP document ID). Used for data synchronization, cross-reference queries, and audit trails. Distinct from supplierInvoiceNumber which is the vendor's reference. NULL indicates standalone invoice not synchronized from external system. Indexed for efficient lookup during synchronization operations. */
  externalId?: Maybe<Scalars['GraphQLString']['output']>;
  /** Code identifying the source system or company in multi-system environments. Allows filtering invoices by origin when integrating with multiple ERPs or company codes (e.g., "SAP_US", "ORACLE_EU", "D365_MX"). NULL indicates local system or single-ERP environment. Used together with externalId for unique identification across federated systems. */
  externalSystemCode?: Maybe<Scalars['GraphQLString']['output']>;
  /** Unique identifier for the purchase invoice. UUID v4 format, generated automatically on creation. Used as primary key for referencing this invoice across the system and in related modules (invoice lines, payments, accounting entries, expense tracking). */
  id: Scalars['ID']['output'];
  /** Date when the supplier issued their invoice. Used for accounting period classification, aging reports, and legal compliance. Should match the date on the supplier's invoice document. Required field. May differ from the date we received or recorded the invoice. Used as reference point for calculating due dates and payment terms. */
  invoiceDate: Scalars['GraphQLISODateTime']['output'];
  /** Internal unique invoice number for this purchase invoice in our system. Follows company-specific numbering conventions (e.g., "PINV-2024-001", "PO-INV-00123"). Must be unique across all purchase invoices. Used for internal tracking, accounting, and accounts payable management. Cannot be changed once created to maintain audit integrity. Different from supplierInvoiceNumber which is the supplier's reference. */
  invoiceNumber: Scalars['GraphQLString']['output'];
  /** Internal notes or comments about this purchase invoice. Can include approval notes, reconciliation details, payment instructions, or context about the purchase. NULL indicates no notes. Not shared with supplier. Used by accounts payable staff for coordination, issue tracking, and documentation. May include references to purchase orders, delivery notes, or contracts. */
  notes?: Maybe<Scalars['GraphQLString']['output']>;
  /** Amount already paid to the supplier. Accumulated from payment transactions. Stored in the invoice currency. Required field, defaults to 0.00 for new invoices. Used to calculate outstanding balance (totalAmount - paidAmount). When paidAmount equals totalAmount, status should be PAID. When paidAmount is between 0 and totalAmount, status should be PARTIALLY_PAID. Important for cash flow tracking. */
  paidAmount: Scalars['GraphQLFloat']['output'];
  /** Payment terms in days for this specific invoice. Typically matches supplier's standard terms but can vary per invoice. Used to calculate dueDate (invoiceDate + paymentTermDays). NULL indicates special terms or terms specified directly in dueDate. Common values: 0 (immediate), 15 (net 15), 30 (net 30), 45 (net 45), 60 (net 60), 90 (net 90). Important for cash flow planning and supplier relationship management. */
  paymentTermDays?: Maybe<Scalars['GraphQLInt']['output']>;
  /** One-to-many relationship with purchase invoice positions. Each invoice contains one or more positions representing products, services, or expenses received from the supplier. NULL or empty is invalid for a complete invoice (at least one position is required). Positions contain detailed information about quantities, prices, taxes, and expense categories. Used to calculate invoice totals and provide itemized expense tracking. */
  positions?: Maybe<Array<Maybe<BusinessPartnerPortalPurchaseInvoicePosition>>>;
  /** Date when we received the invoice from the supplier. Used for tracking receipt delays, processing time, and workflow monitoring. NULL indicates date not recorded or invoice not yet physically received. May be later than invoiceDate. Important for internal process monitoring and identifying bottlenecks in accounts payable. */
  receivedDate?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Auto-incrementing sequential identifier for the purchase invoice. Used for internal ordering, human-readable reference numbers, and optimized queries. Not exposed in external APIs. Provides a stable, predictable identifier for database operations. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Current status of the purchase invoice. DRAFT: Being prepared, not yet received or fully entered. RECEIVED: Invoice received from supplier, pending approval. APPROVED: Approved for payment, awaiting processing. PAID: Fully paid to supplier. PARTIALLY_PAID: Partial payment made, balance outstanding. OVERDUE: Past due date without full payment. CANCELLED: Voided or rejected. REFUNDED: Paid but refunded by supplier. Used for workflow control, approval routing, and payment scheduling. */
  status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum;
  /** Sum of all line items before taxes and discounts. Calculated automatically from invoice lines (sum of line subtotals). Stored in the invoice currency. Required field, defaults to 0.00 for new invoices. Used as base for tax calculations and for expense categorization. Represents the gross cost of goods/services received. */
  subtotal: Scalars['GraphQLFloat']['output'];
  /** Inverse 1:1 navigation to the supplier-document that originated this purchase invoice. The foreign key lives on the supplier-document side (purchaseInvoiceHeaderId); this side only declares read navigation, no FK column. NULL when no supplier document is linked to this invoice (e.g., invoices entered manually, not sourced from an uploaded document). Enforced 1:1 by a unique index on supplier-document.purchaseInvoiceHeaderId. Used in the invoice detail to view and open the original document (number, status, and its uploaded file). */
  supplierDocument?: Maybe<BusinessPartnerPortalSupplierDocument>;
  /** Invoice number provided by the supplier/vendor on their invoice document. Used for cross-referencing with supplier records, payment verification, and dispute resolution. NULL indicates supplier number not yet recorded. Should match exactly what appears on the supplier's invoice. Important for reconciliation and communication with suppliers. Indexed for fast lookup when referencing supplier documents. */
  supplierInvoiceNumber?: Maybe<Scalars['GraphQLString']['output']>;
  /** Total tax amount on the invoice (VAT, sales tax, etc.). Sum of all taxes from invoice lines. Stored in the invoice currency. Required field, defaults to 0.00. Used for tax recovery/deduction, accounting entries, and financial reporting. Tax treatment depends on applicable regulations and company tax status. */
  taxAmount: Scalars['GraphQLFloat']['output'];
  /** Final total amount owed to the supplier. Calculated as: subtotal + taxAmount - discountAmount. Stored in the invoice currency. Required field, defaults to 0.00. This is the amount we must pay. Used in accounts payable, payment processing, cash flow planning, and expense reporting. Indexed for filtering and sorting. */
  totalAmount: Scalars['GraphQLFloat']['output'];
  /** Timestamp of the last modification to this purchase invoice. Automatically updated on any field change. Used for tracking invoice data evolution, cache invalidation, audit compliance, and workflow monitoring. Important for identifying pending approvals and ensuring timely processing. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export enum BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum {
  APPROVED = 'APPROVED',
  CANCELLED = 'CANCELLED',
  DRAFT = 'DRAFT',
  OVERDUE = 'OVERDUE',
  PAID = 'PAID',
  PARTIALLY_PAID = 'PARTIALLY_PAID',
  RECEIVED = 'RECEIVED',
  REFUNDED = 'REFUNDED'
}

export type BusinessPartnerPortalPurchaseInvoicePosition = {
  __typename?: 'BusinessPartnerPortalPurchaseInvoicePosition';
  /** Timestamp when the purchase invoice position was created. Automatically set on record creation. Part of the audit trail for tracking position entry and processing. Used for reporting on data entry patterns, workflow analysis, and identifying processing delays. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL indicates an active position. When set, the position is hidden from normal queries but preserved for audit purposes and historical data integrity. Deleted positions are excluded from total calculations. Used for data retention policies while maintaining referential integrity. Typically deleted when parent invoice is deleted or when positions are removed during invoice correction or approval process. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Description of the product, service, or expense for this position. Should match or clarify what the supplier listed on their invoice. Required field. Used for expense tracking, accounting categorization, and reconciliation. May include product name, service description, specifications, or expense type. Max 510 characters to allow detailed descriptions while maintaining indexing efficiency. */
  description: Scalars['GraphQLString']['output'];
  /** Absolute discount amount in the invoice currency. Calculated from discountPercent or entered directly for fixed-amount discounts provided by supplier. Required field, defaults to 0.00. Subtracted from subtotalBeforeDiscount to calculate net subtotal. Used for both percentage-based and fixed-amount discounts. Should not exceed subtotalBeforeDiscount. Important for accurate cost tracking. */
  discountAmount: Scalars['GraphQLFloat']['output'];
  /** Discount percentage applied by the supplier to this position (0.00 to 100.00). Required field, defaults to 0.00 (no discount). Used to calculate discountAmount (subtotalBeforeDiscount × discountPercent / 100). Reflects supplier pricing strategies, volume discounts, or promotional offers. Display as "10%" for 10.00 value. Max 100.00 for full discount (free item or promotional sample). */
  discountPercent: Scalars['GraphQLFloat']['output'];
  /** Expense category or account code for this position. Used for accounting classification, budget tracking, and financial reporting (e.g., "Office Supplies", "Marketing", "Travel", "Cost of Goods Sold"). NULL indicates category not yet assigned or not applicable. Should align with company chart of accounts. Indexed for fast expense reporting and analysis. Important for budget control and cost allocation. */
  expenseCategory?: Maybe<Scalars['GraphQLString']['output']>;
  /** Unique identifier for the purchase invoice position. UUID v4 format, generated automatically on creation. Used as primary key for referencing this position across the system and in related operations (accounting entries, expense tracking, inventory receiving, reporting). */
  id: Scalars['ID']['output'];
  /** Additional notes or comments about this specific position. Can include receiving notes, quality issues, special conditions, or reconciliation comments. NULL indicates no notes. Internal use only. Used for documentation, issue tracking, and providing context for accounting staff. May reference purchase orders, delivery receipts, or quality inspections. */
  notes?: Maybe<Scalars['GraphQLString']['output']>;
  /** Sequential position number within the invoice (1, 2, 3, etc.). Used for display order and reference in communications and accounting. Required field. Should be unique within the same invoice. Helps staff identify specific positions when processing, reviewing, or querying the invoice. Typically matches the line numbering on the supplier's invoice document. */
  positionNumber: Scalars['GraphQLInt']['output'];
  /** Final total for this position. Calculated as subtotal - discountAmount + taxAmount. Required field, defaults to 0.00. This is the actual cost contributed by this position to the invoice totalAmount. Used for displaying itemized costs and calculating invoice total. Sum of all position totals across the invoice should equal invoice totalAmount (plus any invoice-level adjustments). Critical for expense reporting. */
  positionTotal: Scalars['GraphQLFloat']['output'];
  /** Product or service code/SKU for this position. May be our internal code or the supplier's product code. Used for inventory receiving, expense categorization, and analytics. NULL indicates a custom item or one-time expense without a standard product code. When set, can be used for automated expense classification and cost analysis. Indexed for fast product-based queries and reporting. */
  productCode?: Maybe<Scalars['GraphQLString']['output']>;
  purchaseInvoiceHeader?: Maybe<BusinessPartnerPortalPurchaseInvoiceHeader>;
  /** Foreign key linking to the parent purchase invoice header. Required field - every position must belong to an invoice. Used to group positions by invoice, calculate invoice totals, and maintain referential integrity. Links to the purchase-invoice-header module. Deleting an invoice should cascade delete or handle its positions appropriately. */
  purchaseInvoiceHeaderId: Scalars['ID']['output'];
  /** Quantity of items or units received for this position. Supports up to 4 decimal places to handle fractional quantities (e.g., 2.5 hours, 1.75 kg, 0.5 units). Required field, defaults to 1.0000. Used to calculate position subtotal (quantity × unitPrice). Must be greater than zero. For service hours, weight-based pricing, bulk materials, or partial units. Decimal precision allows flexible purchase scenarios. */
  quantity: Scalars['GraphQLFloat']['output'];
  /** Auto-incrementing sequential identifier for the purchase invoice position. Used for internal ordering, human-readable reference numbers, and optimized queries. Not exposed in external APIs. Provides a stable, predictable identifier for database operations. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Position subtotal before discounts and taxes. Calculated as quantity × unitPrice. Required field, defaults to 0.00. Used as the base for applying discounts and taxes. Important for expense tracking and cost analysis. This is the gross cost before any adjustments. Part of invoice subtotal calculation. Used for comparing costs across time periods and suppliers. */
  subtotal: Scalars['GraphQLFloat']['output'];
  /** Tax amount in the invoice currency. Calculated from taxPercent applied to the net subtotal (after discount). Required field, defaults to 0.00. Used to calculate position total and contribute to invoice tax total. Should be calculated consistently based on applicable tax rules. May be recoverable/deductible depending on tax status. Part of the final cost for this position. */
  taxAmount: Scalars['GraphQLFloat']['output'];
  /** Tax percentage applied to this position (e.g., VAT, sales tax, import duty). Required field, defaults to 0.00 (no tax or tax-exempt). Used to calculate taxAmount (subtotal after discount × taxPercent / 100). Tax rate depends on product type, location, and tax regulations. Display as "21%" for 21.00 value. Important for tax deduction claims and financial reporting. Multiple tax rates may apply to different positions in the same invoice. */
  taxPercent: Scalars['GraphQLFloat']['output'];
  /** Price per unit in the invoice currency charged by the supplier. Required field, defaults to 0.00 (for complimentary items or to be set later). Used to calculate position subtotal before discounts and taxes (quantity × unitPrice). Should match the unit price on the supplier's invoice. Used for cost analysis and price variance tracking. Stored with 2 decimal places for standard currency precision. */
  unitPrice: Scalars['GraphQLFloat']['output'];
  /** Timestamp of the last modification to this purchase invoice position. Automatically updated on any field change. Used for tracking position evolution, cache invalidation, and audit compliance. Important for monitoring invoice changes, corrections, and identifying modifications after initial entry. Critical for approval workflow tracking. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type BusinessPartnerPortalSalesInvoiceHeader = {
  __typename?: 'BusinessPartnerPortalSalesInvoiceHeader';
  businessPartner?: Maybe<BusinessPartnerPortalBusinessPartner>;
  /** Foreign key linking to the business partner (customer) receiving this invoice. Required field - every sales invoice must be associated with a customer. Used to retrieve customer information, apply customer-specific terms, and track customer purchase history. Links to the business-partner module. */
  businessPartnerId: Scalars['ID']['output'];
  /** Timestamp when the sales invoice was created. Automatically set on record creation. Part of the audit trail for tracking invoice lifecycle and workflow. Used for reporting on invoice creation patterns and aging analysis. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** ISO 4217 currency code for this invoice (e.g., USD, EUR, GBP, MXN). All monetary amounts in this invoice are in this currency. Required field, defaults to USD. Used for currency conversion, multi-currency reporting, and display formatting. Must be a valid, supported currency code. Cannot be changed after invoice is sent to maintain consistency. */
  currencyCode: Scalars['GraphQLString']['output'];
  /** Notes or messages displayed to the customer on the invoice. Can include payment instructions, terms and conditions, thank you messages, or special notices. NULL indicates no customer-facing notes. Appears on the printed/PDF invoice. Used for customer communication and compliance with legal requirements. */
  customerNotes?: Maybe<Scalars['GraphQLString']['output']>;
  /** Soft delete timestamp. NULL indicates an active invoice. When set, the invoice is hidden from normal queries but preserved for audit purposes and historical data integrity. Deleted invoices cannot be modified but remain accessible for reporting and compliance. Used for data retention policies while maintaining referential integrity. Consider using CANCELLED status instead for voided invoices. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Total discount amount applied to the invoice. Can include position-level discounts and invoice-level discounts. Stored in the invoice currency. Required field, defaults to 0.00. Used to track promotional offers, customer-specific pricing, and volume discounts. Reduces the total amount due. */
  discountAmount: Scalars['GraphQLFloat']['output'];
  /** Date when payment is due. Calculated from invoiceDate plus payment terms (paymentTermDays). Used for accounts receivable aging, overdue tracking, and payment reminders. NULL indicates no specific due date (pay on receipt or special terms). When set, invoices become overdue if unpaid after this date. */
  dueDate?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** External system document identifier. Links this invoice to the source document in the origin ERP (e.g., SAP billing document number, Oracle invoice ID). Used for data synchronization, cross-reference queries, and audit trails. NULL indicates standalone invoice not synchronized from external system. Indexed for efficient lookup during synchronization operations. */
  externalId?: Maybe<Scalars['GraphQLString']['output']>;
  /** Code identifying the source system or company in multi-system environments. Allows filtering invoices by origin when integrating with multiple ERPs or company codes (e.g., "SAP_US", "ORACLE_EU", "D365_MX"). NULL indicates local system or single-ERP environment. Used together with externalId for unique identification across federated systems. */
  externalSystemCode?: Maybe<Scalars['GraphQLString']['output']>;
  /** Unique identifier for the sales invoice. UUID v4 format, generated automatically on creation. Used as primary key for referencing this invoice across the system and in related modules (invoice positions, payments, accounting entries). */
  id: Scalars['ID']['output'];
  /** Date when the invoice was issued. Used for accounting period classification, aging reports, and legal compliance. Cannot be in the future. Required field for all invoices. Typically set to today's date when creating new invoices. Used as reference point for calculating due dates and payment terms. */
  invoiceDate: Scalars['GraphQLISODateTime']['output'];
  /** Unique invoice number used for identification and legal compliance. Follows company-specific or country-specific numbering conventions (e.g., "INV-2024-001", "FAC-A-00001234"). Must be unique across all sales invoices. Used in customer communications, accounting, and tax reporting. Cannot be changed once issued to maintain legal and audit integrity. */
  invoiceNumber: Scalars['GraphQLString']['output'];
  /** Internal notes or comments about this invoice. Can include special instructions, payment arrangements, or context about the transaction. NULL indicates no notes. Not displayed to the customer (use customerNotes for customer-facing comments). Used by staff for reference and coordination. */
  notes?: Maybe<Scalars['GraphQLString']['output']>;
  /** Amount already paid by the customer. Accumulated from payment transactions. Stored in the invoice currency. Required field, defaults to 0.00 for new invoices. Used to calculate outstanding balance (totalAmount - paidAmount). When paidAmount equals totalAmount, status should be PAID. When paidAmount is between 0 and totalAmount, status should be PARTIALLY_PAID. */
  paidAmount: Scalars['GraphQLFloat']['output'];
  /** Payment terms in days for this specific invoice. Typically copied from the business partner's default payment terms but can be overridden per invoice. Used to calculate dueDate (invoiceDate + paymentTermDays). NULL indicates special payment terms or pay on receipt. Common values: 0 (immediate), 15 (net 15), 30 (net 30), 60 (net 60), 90 (net 90). */
  paymentTermDays?: Maybe<Scalars['GraphQLInt']['output']>;
  /** One-to-many relationship with sales invoice positions. Each invoice contains one or more positions representing products, services, or charges. NULL or empty is invalid for a complete invoice (at least one position is required). Positions contain detailed information about quantities, prices, taxes, and discounts. Used to calculate invoice totals and provide itemized breakdown to customers. */
  positions?: Maybe<Array<Maybe<BusinessPartnerPortalSalesInvoicePosition>>>;
  /** Auto-incrementing sequential identifier for the sales invoice. Used for internal ordering, human-readable reference numbers, and optimized queries. Not exposed in external APIs. Provides a stable, predictable identifier for database operations. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Current status of the sales invoice. DRAFT: Not yet finalized or sent. SENT: Issued to customer, awaiting payment. PAID: Fully paid. PARTIALLY_PAID: Partial payment received, balance outstanding. OVERDUE: Past due date without full payment. CANCELLED: Voided before payment. REFUNDED: Paid but refunded to customer. Used for workflow control, filtering, and reporting. */
  status: BusinessPartnerPortalSalesInvoiceHeaderStatusEnum;
  /** Sum of all positions before taxes and discounts. Calculated automatically from invoice positions (sum of position subtotals). Stored in the invoice currency. Required field, defaults to 0.00 for new invoices. Used as base for tax calculations and for displaying invoice breakdown to customers. */
  subtotal: Scalars['GraphQLFloat']['output'];
  /** Total tax amount applied to the invoice. Sum of all taxes from invoice positions. Stored in the invoice currency. Required field, defaults to 0.00. Used for tax reporting, accounting entries, and displaying tax breakdown to customers. Tax rates and rules are applied at position level. */
  taxAmount: Scalars['GraphQLFloat']['output'];
  /** Final total amount due from the customer. Calculated as: subtotal + taxAmount - discountAmount. Stored in the invoice currency. Required field, defaults to 0.00. This is the amount the customer must pay. Used in accounts receivable, payment processing, and financial reporting. Indexed for filtering and sorting. */
  totalAmount: Scalars['GraphQLFloat']['output'];
  /** Timestamp of the last modification to this sales invoice. Automatically updated on any field change. Used for tracking invoice data evolution, cache invalidation, and audit compliance. Important for monitoring invoice workflow and identifying stale or problematic invoices. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export enum BusinessPartnerPortalSalesInvoiceHeaderStatusEnum {
  CANCELLED = 'CANCELLED',
  DRAFT = 'DRAFT',
  OVERDUE = 'OVERDUE',
  PAID = 'PAID',
  PARTIALLY_PAID = 'PARTIALLY_PAID',
  REFUNDED = 'REFUNDED',
  SENT = 'SENT'
}

export type BusinessPartnerPortalSalesInvoicePosition = {
  __typename?: 'BusinessPartnerPortalSalesInvoicePosition';
  /** Timestamp when the sales invoice position was created. Automatically set on record creation. Part of the audit trail for tracking position lifecycle. Used for reporting on invoice detail patterns and workflow analysis. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL indicates an active position. When set, the position is hidden from normal queries but preserved for audit purposes and historical data integrity. Deleted positions are excluded from total calculations. Used for data retention policies while maintaining referential integrity. Typically deleted when parent invoice is deleted or when positions are removed during editing. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Description of the product, service, or charge for this position. Should be clear and detailed enough for the customer to understand what they are being charged for. Required field. Displayed on the invoice and used for customer communication. May include product name, model, specifications, or service details. Max 510 characters to allow detailed descriptions while maintaining indexing efficiency. */
  description: Scalars['GraphQLString']['output'];
  /** Absolute discount amount in the invoice currency. Calculated from discountPercent or entered directly for fixed-amount discounts. Required field, defaults to 0.00. Subtracted from subtotalBeforeDiscount to calculate net subtotal. Used for both percentage-based and fixed-amount discounts. Should not exceed subtotalBeforeDiscount. */
  discountAmount: Scalars['GraphQLFloat']['output'];
  /** Discount percentage applied to this position (0.00 to 100.00). Required field, defaults to 0.00 (no discount). Used to calculate discountAmount (subtotalBeforeDiscount × discountPercent / 100). Allows position-level discounts for promotions, volume pricing, or customer-specific agreements. Display as "10%" for 10.00 value. Max 100.00 for full discount (free item). */
  discountPercent: Scalars['GraphQLFloat']['output'];
  /** Unique identifier for the sales invoice position. UUID v4 format, generated automatically on creation. Used as primary key for referencing this position across the system and in related operations (accounting entries, inventory movements, reporting). */
  id: Scalars['ID']['output'];
  /** Additional notes or comments about this specific position. Can include special instructions, customization details, or context. NULL indicates no notes. May be displayed on the invoice or kept internal depending on implementation. Used for clarification, special handling, or customer communication about this item. */
  notes?: Maybe<Scalars['GraphQLString']['output']>;
  /** Sequential position number within the invoice (1, 2, 3, etc.). Used for display order and reference in customer communications. Required field. Should be unique within the same invoice. Helps customers and staff identify specific positions when discussing or querying the invoice. Typically auto-assigned when adding positions. */
  positionNumber: Scalars['GraphQLInt']['output'];
  /** Final total for this position. Calculated as subtotal - discountAmount + taxAmount. Required field, defaults to 0.00. This is the amount contributed by this position to the invoice totalAmount. Used for displaying itemized totals and calculating invoice total. Sum of all position totals across the invoice should equal invoice totalAmount (plus any invoice-level adjustments). */
  positionTotal: Scalars['GraphQLFloat']['output'];
  /** Product or service code/SKU for this position. Used for inventory tracking, product analytics, and integration with catalog systems. NULL indicates a custom item or one-time charge without a standard product code. When set, can be used to auto-populate description, price, and tax information from product catalog. Indexed for fast product-based queries and reporting. */
  productCode?: Maybe<Scalars['GraphQLString']['output']>;
  /** Quantity of items or units for this position. Supports up to 4 decimal places to handle fractional quantities (e.g., 2.5 hours, 1.75 kg, 0.5 units). Required field, defaults to 1.0000. Used to calculate position subtotal (quantity × unitPrice). Must be greater than zero. For service hours, weight-based pricing, or partial units. Decimal precision allows flexible pricing models. */
  quantity: Scalars['GraphQLFloat']['output'];
  /** Auto-incrementing sequential identifier for the sales invoice position. Used for internal ordering, human-readable reference numbers, and optimized queries. Not exposed in external APIs. Provides a stable, predictable identifier for database operations. */
  rowId: Scalars['GraphQLInt']['output'];
  salesInvoiceHeader?: Maybe<BusinessPartnerPortalSalesInvoiceHeader>;
  /** Foreign key linking to the parent sales invoice header. Required field - every position must belong to an invoice. Used to group positions by invoice, calculate invoice totals, and maintain referential integrity. Links to the sales-invoice-header module. Deleting an invoice should cascade delete or handle its positions appropriately. */
  salesInvoiceHeaderId: Scalars['ID']['output'];
  /** Position subtotal before discounts and taxes. Calculated as quantity × unitPrice. Required field, defaults to 0.00. Used as the base for applying discounts and taxes. Important for showing pricing breakdown to customers. This is the gross amount before any adjustments. Part of invoice subtotal calculation. */
  subtotal: Scalars['GraphQLFloat']['output'];
  /** Tax amount in the invoice currency. Calculated from taxPercent applied to the net subtotal (after discount). Required field, defaults to 0.00. Used to calculate position total and contribute to invoice tax total. Should be calculated consistently based on applicable tax rules and regulations. Part of the final amount for this position. */
  taxAmount: Scalars['GraphQLFloat']['output'];
  /** Tax percentage applied to this position (e.g., VAT, sales tax). Required field, defaults to 0.00 (no tax or tax-exempt). Used to calculate taxAmount (subtotal after discount × taxPercent / 100). Tax rate depends on product type, customer location, and tax regulations. Display as "21%" for 21.00 value. Multiple tax rates may apply to different positions in the same invoice. */
  taxPercent: Scalars['GraphQLFloat']['output'];
  /** Price per unit in the invoice currency. Required field, defaults to 0.00 (for complimentary items or to be set later). Used to calculate position subtotal before discounts and taxes (quantity × unitPrice). Should be the standard or agreed-upon price for one unit of the product/service. Can be zero for promotional items. Stored with 2 decimal places for standard currency precision. */
  unitPrice: Scalars['GraphQLFloat']['output'];
  /** Timestamp of the last modification to this sales invoice position. Automatically updated on any field change. Used for tracking position evolution, cache invalidation, and audit compliance. Important for monitoring invoice changes and identifying modifications after initial creation. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type BusinessPartnerPortalSupplierDocument = {
  __typename?: 'BusinessPartnerPortalSupplierDocument';
  businessPartner?: Maybe<BusinessPartnerPortalBusinessPartner>;
  /** Foreign key to the business partner (supplier) who owns this document. NULL until the document is identified: a mailbox or manual reception arrives with no known supplier, and this field is filled in later by the identification flow. A portal upload always supplies it at creation, since the supplier is the authenticated uploader. Used to filter documents by supplier in the portal view once identified. Partner type should be SUPPLIER or VENDOR. */
  businessPartnerId?: Maybe<Scalars['ID']['output']>;
  /** Timestamp when the document record was created (upload initiated). Automatically set on record creation. Part of audit trail for tracking document lifecycle. Used for reporting on upload patterns and SLA calculations. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** ISO 4217 currency code for the invoice amount (e.g., "USD", "EUR", "MXN"). As declared by supplier or extracted by OCR. NULL if not specified. Used for amount validation and purchase invoice creation. */
  currencyCode?: Maybe<Scalars['GraphQLString']['output']>;
  /** Soft delete timestamp. NULL indicates active document. When set, document is hidden from normal queries but preserved for audit purposes. Deleted documents remain accessible for compliance and historical queries. Physical file may be retained per retention policy even when record is soft-deleted. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Unique internal document number assigned on upload. Follows sequential format (e.g., "SDOC-2024-000001"). Used as primary reference in communications with supplier and integration logs. Cannot be changed after creation. Generated automatically by the system. */
  documentNumber?: Maybe<Scalars['GraphQLString']['output']>;
  /** Classification of the uploaded document. INVOICE: Standard supplier invoice for goods/services. CREDIT_NOTE: Adjustment reducing amount owed. DEBIT_NOTE: Adjustment increasing amount owed. PROFORMA: Preliminary invoice for review. OTHER: Miscellaneous supporting documents. Used by the processing system to apply appropriate processing rules. */
  documentType?: Maybe<BusinessPartnerPortalSupplierDocumentDocumentTypeEnum>;
  /** Error code from the external processing system or internal validation when processing fails. NULL if no error. Standardized codes for programmatic handling (e.g., "OCR_FAILED", "INVALID_FORMAT", "DUPLICATE_INVOICE", "VENDOR_MISMATCH", "PROCESSING_TIMEOUT"). Indexed for error analysis and reporting. Used with errorMessage for full context. */
  errorCode?: Maybe<Scalars['GraphQLString']['output']>;
  /** Human-readable error message when processing fails. NULL if no error. Provides detailed explanation for supplier and support staff. May contain technical details from external system or validation rules. Displayed in portal when status is ERROR or REJECTED. Not used for programmatic decisions (use errorCode instead). */
  errorMessage?: Maybe<Scalars['GraphQLString']['output']>;
  /** Company code in the external system where the invoice will be posted. Determined by business rules based on supplier and document type. NULL until external system assignment. Used for routing to correct instance in multi-company environments. */
  externalCompanyCode?: Maybe<Scalars['GraphQLString']['output']>;
  /** Document ID assigned by the external processing system after successful processing. Format depends on external system configuration. NULL until processing completes. Used to query external system for processing results and link back. Primary reference for external integration. Indexed for fast lookups on webhook callbacks. */
  externalDocumentId?: Maybe<Scalars['GraphQLString']['output']>;
  /** Detailed processing status from the external system. Provides granular status beyond our simplified enum (e.g., "OCR_COMPLETE", "VALIDATION_PENDING", "POSTED", "PARKED"). NULL until external system begins processing. Updated via webhook or polling. Used for detailed status display and troubleshooting. */
  externalProcessingStatus?: Maybe<Scalars['GraphQLString']['output']>;
  /** File metadata and storage information in JSON format. Contains file name, original name, MIME type, size in bytes, storage path/URL, and upload timestamp. Used for file retrieval, display in portal, and storage management. NULL if upload not completed. Structure: {fileName: string, originalName: string, mimeType: string, size: number, path: string, uploadedAt: timestamp}. */
  file?: Maybe<Scalars['JSON']['output']>;
  /** SHA-256 hash of the uploaded file content. Used for duplicate detection (prevent same invoice uploaded twice), integrity verification, and audit trail. Calculated server-side after upload completes. NULL during upload or if calculation fails. Indexed for fast duplicate lookups. 64 chars for hex-encoded SHA-256. */
  fileHash?: Maybe<Scalars['GraphQLString']['output']>;
  /** Unique identifier for the supplier document upload. UUID v4 format, generated automatically on creation. Used as primary key for tracking document lifecycle and referencing in external system integration callbacks. */
  id: Scalars['ID']['output'];
  /** Indicates if the document has been archived after successful processing. Archived documents may be moved to cold storage and excluded from active listings. Set to true after document is linked and retention period passes. Used for storage optimization and list filtering. Defaults to false. */
  isArchived: Scalars['GraphQLBoolean']['output'];
  /** Timestamp of the last retry attempt. NULL if never retried. Used for retry scheduling (exponential backoff), preventing too-frequent retries, and audit trail. Updated each time a retry is initiated. */
  lastRetryAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  legalEntity?: Maybe<BusinessPartnerPortalLegalEntity>;
  /** Foreign key to the legal entity (receiving company/"sociedad") this document was received by, for the EMAIL and MANUAL channels. NULL for a PORTAL upload until the receiving company is identified from the invoice's customer tax id — the portal supplier has no notion of which of the organization's legal entities they are invoicing at upload time. */
  legalEntityId?: Maybe<Scalars['ID']['output']>;
  /** Timestamp when purchase invoice was created and linked to this document. NULL until linking occurs. Set when status transitions to LINKED. Represents the moment the supplier's invoice becomes a registered purchase invoice in the system. */
  linkedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Internal notes about the document processing. Can include manual review comments, special handling instructions, or resolution notes for errors. NULL indicates no notes. Not visible to supplier unless explicitly shared. Used by accounts payable staff for coordination and documentation. */
  notes?: Maybe<Scalars['GraphQLString']['output']>;
  /** Overall OCR confidence score from the processing system (0.00 to 100.00). Indicates reliability of extracted data. NULL until OCR completes. Low scores may trigger manual review. Used for quality metrics and processing decisions. Display as percentage in UI. Scores below threshold (e.g., 80%) may require manual verification. */
  ocrConfidenceScore?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** The ORIGINAL OCR extraction results from the processing system, in JSON format. Contains structured data extracted from the document: invoice number, date, line items, amounts, vendor info, tax details, etc. NULL until OCR completes. Write-once: once a value is persisted here, it is never modified afterward — the update-by-id handler rejects a second write that differs from the stored value (an identical echo is accepted). Used to create the purchase invoice and for displaying the extracted data to the supplier for verification. Schema depends on processing system configuration. */
  ocrData?: Maybe<Scalars['JSON']['output']>;
  /** Timestamp when the external system completed processing (success or failure). NULL until processing completes. Used for SLA tracking, processing time metrics, and audit trail. Set when status transitions to PROCESSED, ERROR, or REJECTED. Processing time = processedAt - sentForProcessingAt. */
  processedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  purchaseInvoiceHeader?: Maybe<BusinessPartnerPortalPurchaseInvoiceHeader>;
  /** Foreign key to the purchase invoice header created from this document after processing. NULL until processing completes and invoice is created in our system. Establishes the link between uploaded document and registered invoice. Allows supplier to navigate from their upload to the resulting invoice record. Set when status transitions to LINKED. */
  purchaseInvoiceHeaderId?: Maybe<Scalars['ID']['output']>;
  /** How this document reached the system. Every writer states its channel explicitly (no default). EMAIL: extracted from a legal entity's company mailbox by the ingestion job, with no supplier/tenant known yet. MANUAL: uploaded by back-office staff in the admin panel, also without a known supplier/tenant. PORTAL: uploaded by an authenticated supplier in the portal, which supplies both businessPartnerId and tenantId at creation. Indexed to filter the intake queue by channel. */
  receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;
  /** Notes explaining why the document was rejected. NULL if not rejected. Provides context for suppliers and internal staff. Used for tracking and resolving issues. */
  rejectionNotes?: Maybe<Scalars['GraphQLString']['output']>;
  /** Number of times processing has been retried after failure. Starts at 0. Incremented on each retry attempt. Used to limit automatic retries (e.g., max 3) and track problematic documents. High retry count indicates persistent issues requiring manual intervention. */
  retryCount: Scalars['GraphQLInt']['output'];
  /** Auto-incrementing sequential identifier for the supplier document. Used for internal ordering, human-readable reference (e.g., "DOC-00001234"), and optimized queries. Not exposed in external APIs. Provides stable identifier for database operations. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp when document was transmitted to the external processing system. NULL until transmission occurs. Used for SLA tracking, processing time metrics, and troubleshooting delays. Set when status transitions to SENT_FOR_PROCESSING. */
  sentForProcessingAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Current processing status of the document. PENDING_UPLOAD: Upload initiated but file not yet received. UPLOADED: File received and stored successfully. VALIDATED: Document manually validated by operator, ready to be sent for processing. SENT_FOR_PROCESSING: Document transmitted to external system for OCR processing. PROCESSING: External system actively processing (OCR, data extraction). PROCESSED: Processing completed, data available. LINKED: Purchase invoice created and linked to this document. ERROR: Processing failed (see errorCode/errorMessage). REJECTED: Document rejected by external system or manually. */
  status: BusinessPartnerPortalSupplierDocumentStatusEnum;
  /** Total invoice amount as declared by supplier on upload. Used for initial validation and matching against OCR results. NULL if not provided. Discrepancies between declared and OCR-extracted amounts may trigger review workflow. Stored in supplier's declared currency. */
  supplierInvoiceAmount?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Invoice date as provided by the supplier on upload. Used for reference and initial validation before processing. May be corrected by OCR results. NULL if not provided by supplier. Helps prioritize processing by invoice age. */
  supplierInvoiceDate?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Invoice number as provided by the supplier on upload or extracted from document by OCR. Used for reference before processing completes. May differ from OCR-extracted value (see ocrInvoiceNumber). NULL if not provided by supplier. Indexed for supplier lookups when checking upload status. */
  supplierInvoiceNumber?: Maybe<Scalars['GraphQLString']['output']>;
  /** Notes provided by the supplier during upload. Can include context about the invoice, special instructions, or references to related documents/POs. NULL if no notes provided. Visible to both supplier and internal staff. May be passed to the processing system as additional context. */
  supplierNotes?: Maybe<Scalars['GraphQLString']['output']>;
  tenant?: Maybe<IamTenant>;
  /** Foreign key reference to the tenant this document belongs to. NULL until the document is identified: a mailbox or manual reception arrives with no known tenant, and this field is filled in later by the identification flow. A portal upload always supplies it at creation. Indexed for efficient queries when loading all documents for a specific tenant. Constraint avoided to keep the FK a soft reference, consistent with its nullable, post-hoc nature. */
  tenantId?: Maybe<Scalars['ID']['output']>;
  /** Timestamp of the last modification to this document record. Automatically updated on any field change. Used for tracking document state changes, cache invalidation, and audit compliance. Important for monitoring processing progress. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export enum BusinessPartnerPortalSupplierDocumentDocumentTypeEnum {
  CREDIT_NOTE = 'CREDIT_NOTE',
  DEBIT_NOTE = 'DEBIT_NOTE',
  INVOICE = 'INVOICE',
  OTHER = 'OTHER',
  PROFORMA = 'PROFORMA'
}

export enum BusinessPartnerPortalSupplierDocumentReceptionChannelEnum {
  EMAIL = 'EMAIL',
  MANUAL = 'MANUAL',
  PORTAL = 'PORTAL'
}

export enum BusinessPartnerPortalSupplierDocumentStatusEnum {
  ERROR = 'ERROR',
  LINKED = 'LINKED',
  PENDING_UPLOAD = 'PENDING_UPLOAD',
  PROCESSED = 'PROCESSED',
  PROCESSING = 'PROCESSING',
  REJECTED = 'REJECTED',
  SENT_FOR_PROCESSING = 'SENT_FOR_PROCESSING',
  UPLOADED = 'UPLOADED',
  VALIDATED = 'VALIDATED'
}

export type BusinessPartnerPortalUpdateBusinessPartnerByIdInput = {
  email?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  meta?: InputMaybe<Scalars['JSON']['input']>;
  phone?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneCountryPrefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneSanitized?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenant?: InputMaybe<BusinessPartnerPortalBusinessPartnerTenantGroupInput>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
  tin?: InputMaybe<Scalars['GraphQLString']['input']>;
  type?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  website?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type BusinessPartnerPortalUpdateBusinessPartnersInput = {
  email?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  phone?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneCountryPrefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneSanitized?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
  tin?: InputMaybe<Scalars['GraphQLString']['input']>;
  type?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  website?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type BusinessPartnerPortalUpdateLegalEntitiesInput = {
  addressLine1?: InputMaybe<Scalars['GraphQLString']['input']>;
  addressLine2?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreaLevel1Id?: InputMaybe<Scalars['ID']['input']>;
  administrativeAreaLevel2Id?: InputMaybe<Scalars['ID']['input']>;
  administrativeAreaLevel3Id?: InputMaybe<Scalars['ID']['input']>;
  city?: InputMaybe<Scalars['GraphQLString']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  countryId?: InputMaybe<Scalars['ID']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  legalName?: InputMaybe<Scalars['GraphQLString']['input']>;
  mailboxAddress?: InputMaybe<Scalars['GraphQLString']['input']>;
  mailboxCredentials?: InputMaybe<Scalars['GraphQLString']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  postalCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  registrationNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  tin?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type BusinessPartnerPortalUpdateLegalEntityByIdInput = {
  addressLine1?: InputMaybe<Scalars['GraphQLString']['input']>;
  addressLine2?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreaLevel1Id?: InputMaybe<Scalars['ID']['input']>;
  administrativeAreaLevel2Id?: InputMaybe<Scalars['ID']['input']>;
  administrativeAreaLevel3Id?: InputMaybe<Scalars['ID']['input']>;
  city?: InputMaybe<Scalars['GraphQLString']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  countryId?: InputMaybe<Scalars['ID']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  legalName?: InputMaybe<Scalars['GraphQLString']['input']>;
  mailboxAddress?: InputMaybe<Scalars['GraphQLString']['input']>;
  mailboxCredentials?: InputMaybe<Scalars['GraphQLString']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  postalCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  registrationNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  tin?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type BusinessPartnerPortalUpdateOperationTypeByIdInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type BusinessPartnerPortalUpdateOperationTypesInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type BusinessPartnerPortalUpdatePartnerContactByIdInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  department?: InputMaybe<Scalars['GraphQLString']['input']>;
  email?: InputMaybe<Scalars['GraphQLString']['input']>;
  firstName?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isPrincipal?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isUser?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  lastName?: InputMaybe<Scalars['GraphQLString']['input']>;
  mobile?: InputMaybe<Scalars['GraphQLString']['input']>;
  mobileCountryPrefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  mobileSanitized?: InputMaybe<Scalars['GraphQLString']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  password?: InputMaybe<Scalars['GraphQLString']['input']>;
  phone?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneCountryPrefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneSanitized?: InputMaybe<Scalars['GraphQLString']['input']>;
  position?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
};

export type BusinessPartnerPortalUpdatePartnerContactsInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  department?: InputMaybe<Scalars['GraphQLString']['input']>;
  email?: InputMaybe<Scalars['GraphQLString']['input']>;
  firstName?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isPrincipal?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isUser?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  lastName?: InputMaybe<Scalars['GraphQLString']['input']>;
  mobile?: InputMaybe<Scalars['GraphQLString']['input']>;
  mobileCountryPrefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  mobileSanitized?: InputMaybe<Scalars['GraphQLString']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  phone?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneCountryPrefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  phoneSanitized?: InputMaybe<Scalars['GraphQLString']['input']>;
  position?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
};

export type BusinessPartnerPortalUpdatePaymentCollectionModeByIdInput = {
  accountHolderName?: InputMaybe<Scalars['GraphQLString']['input']>;
  accountNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  bankName?: InputMaybe<Scalars['GraphQLString']['input']>;
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  expirationDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  iban?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isPrimary?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
  lastUsedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  paymentModeId?: InputMaybe<Scalars['ID']['input']>;
  routingNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  swiftCode?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type BusinessPartnerPortalUpdatePaymentCollectionModesInput = {
  accountHolderName?: InputMaybe<Scalars['GraphQLString']['input']>;
  accountNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  bankName?: InputMaybe<Scalars['GraphQLString']['input']>;
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  expirationDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  iban?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isPrimary?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
  lastUsedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  paymentModeId?: InputMaybe<Scalars['ID']['input']>;
  routingNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  swiftCode?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type BusinessPartnerPortalUpdatePaymentModeByIdInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isAccountNumberRequired?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isRecurringSupported?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isRoutingInfoRequired?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  type?: InputMaybe<BusinessPartnerPortalPaymentModeTypeEnum>;
};

export type BusinessPartnerPortalUpdatePaymentModesInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isAccountNumberRequired?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isRecurringSupported?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isRoutingInfoRequired?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  type?: InputMaybe<BusinessPartnerPortalPaymentModeTypeEnum>;
};

export type BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput = {
  approvalNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  discountAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  dueDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalSystemCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  invoiceDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  invoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  paidAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  paymentTermDays?: InputMaybe<Scalars['GraphQLInt']['input']>;
  receivedDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  status?: InputMaybe<BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum>;
  subtotal?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  supplierDocument?: InputMaybe<BusinessPartnerPortalUpdateSupplierDocumentByIdInput>;
  supplierInvoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  taxAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  totalAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type BusinessPartnerPortalUpdatePurchaseInvoiceHeadersInput = {
  approvalNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  discountAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  dueDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalSystemCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  invoiceDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  invoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  paidAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  paymentTermDays?: InputMaybe<Scalars['GraphQLInt']['input']>;
  receivedDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  status?: InputMaybe<BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum>;
  subtotal?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  supplierDocument?: InputMaybe<BusinessPartnerPortalUpdateSupplierDocumentsInput>;
  supplierInvoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  taxAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  totalAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdInput = {
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  discountAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  discountPercent?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  expenseCategory?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  positionNumber?: InputMaybe<Scalars['GraphQLInt']['input']>;
  positionTotal?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  productCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  purchaseInvoiceHeaderId?: InputMaybe<Scalars['ID']['input']>;
  quantity?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  subtotal?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  taxAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  taxPercent?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  unitPrice?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type BusinessPartnerPortalUpdatePurchaseInvoicePositionsInput = {
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  discountAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  discountPercent?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  expenseCategory?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  positionNumber?: InputMaybe<Scalars['GraphQLInt']['input']>;
  positionTotal?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  productCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  purchaseInvoiceHeaderId?: InputMaybe<Scalars['ID']['input']>;
  quantity?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  subtotal?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  taxAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  taxPercent?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  unitPrice?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdInput = {
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  customerNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  discountAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  dueDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalSystemCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  invoiceDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  invoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  paidAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  paymentTermDays?: InputMaybe<Scalars['GraphQLInt']['input']>;
  status?: InputMaybe<BusinessPartnerPortalSalesInvoiceHeaderStatusEnum>;
  subtotal?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  taxAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  totalAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type BusinessPartnerPortalUpdateSalesInvoiceHeadersInput = {
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  customerNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  discountAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  dueDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  externalId?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalSystemCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  invoiceDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  invoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  paidAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  paymentTermDays?: InputMaybe<Scalars['GraphQLInt']['input']>;
  status?: InputMaybe<BusinessPartnerPortalSalesInvoiceHeaderStatusEnum>;
  subtotal?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  taxAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  totalAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type BusinessPartnerPortalUpdateSalesInvoicePositionByIdInput = {
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  discountAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  discountPercent?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id: Scalars['ID']['input'];
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  positionNumber?: InputMaybe<Scalars['GraphQLInt']['input']>;
  positionTotal?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  productCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  quantity?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  salesInvoiceHeaderId?: InputMaybe<Scalars['ID']['input']>;
  subtotal?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  taxAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  taxPercent?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  unitPrice?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type BusinessPartnerPortalUpdateSalesInvoicePositionsInput = {
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  discountAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  discountPercent?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  positionNumber?: InputMaybe<Scalars['GraphQLInt']['input']>;
  positionTotal?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  productCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  quantity?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  salesInvoiceHeaderId?: InputMaybe<Scalars['ID']['input']>;
  subtotal?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  taxAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  taxPercent?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  unitPrice?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type BusinessPartnerPortalUpdateSupplierDocumentByIdInput = {
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  documentNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  documentType?: InputMaybe<BusinessPartnerPortalSupplierDocumentDocumentTypeEnum>;
  errorCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  errorMessage?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalCompanyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalDocumentId?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalProcessingStatus?: InputMaybe<Scalars['GraphQLString']['input']>;
  file?: InputMaybe<Scalars['JSON']['input']>;
  fileHash?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isArchived?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  lastRetryAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  legalEntityId?: InputMaybe<Scalars['ID']['input']>;
  linkedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  ocrConfidenceScore?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  ocrData?: InputMaybe<Scalars['JSON']['input']>;
  processedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  purchaseInvoiceHeaderId?: InputMaybe<Scalars['ID']['input']>;
  receptionChannel?: InputMaybe<BusinessPartnerPortalSupplierDocumentReceptionChannelEnum>;
  rejectionNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  retryCount?: InputMaybe<Scalars['GraphQLInt']['input']>;
  sentForProcessingAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  status?: InputMaybe<BusinessPartnerPortalSupplierDocumentStatusEnum>;
  supplierInvoiceAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  supplierInvoiceDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  supplierInvoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
};

export type BusinessPartnerPortalUpdateSupplierDocumentsInput = {
  businessPartnerId?: InputMaybe<Scalars['ID']['input']>;
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  documentNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  documentType?: InputMaybe<BusinessPartnerPortalSupplierDocumentDocumentTypeEnum>;
  errorCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  errorMessage?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalCompanyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalDocumentId?: InputMaybe<Scalars['GraphQLString']['input']>;
  externalProcessingStatus?: InputMaybe<Scalars['GraphQLString']['input']>;
  file?: InputMaybe<Scalars['JSON']['input']>;
  fileHash?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isArchived?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  lastRetryAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  legalEntityId?: InputMaybe<Scalars['ID']['input']>;
  linkedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  ocrConfidenceScore?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  ocrData?: InputMaybe<Scalars['JSON']['input']>;
  processedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  purchaseInvoiceHeaderId?: InputMaybe<Scalars['ID']['input']>;
  receptionChannel?: InputMaybe<BusinessPartnerPortalSupplierDocumentReceptionChannelEnum>;
  rejectionNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  retryCount?: InputMaybe<Scalars['GraphQLInt']['input']>;
  sentForProcessingAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  status?: InputMaybe<BusinessPartnerPortalSupplierDocumentStatusEnum>;
  supplierInvoiceAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  supplierInvoiceDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  supplierInvoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
};

export type BusinessPartnerPortalUploadFilesSupplierDocumentInput = {
  businessPartnerId: Scalars['ID']['input'];
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  documentNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  documentType?: InputMaybe<BusinessPartnerPortalSupplierDocumentDocumentTypeEnum>;
  files: Array<StorageAccountFileManagerFileUploadedInput>;
  id: Scalars['ID']['input'];
  supplierInvoiceAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  supplierInvoiceDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  supplierInvoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenantId: Scalars['ID']['input'];
};

export type BusinessPartnerPortalUploadFilesSupplierDocumentTenantInput = {
  currencyCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  documentNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  documentType?: InputMaybe<BusinessPartnerPortalSupplierDocumentDocumentTypeEnum>;
  files: Array<StorageAccountFileManagerFileUploadedInput>;
  id: Scalars['ID']['input'];
  supplierInvoiceAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  supplierInvoiceDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  supplierInvoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type CommonAdministrativeAreaLevel1 = {
  __typename?: 'CommonAdministrativeAreaLevel1';
  /** Standard code for the administrative area (e.g., "CA" for California, "TX" for Texas). Must be unique across all level 1 areas. Maximum 8 characters. */
  code: Scalars['GraphQLString']['output'];
  country?: Maybe<CommonCountry>;
  /** Foreign key to the country this administrative area belongs to. Establishes parent-child relationship in geographical hierarchy. */
  countryId: Scalars['ID']['output'];
  /** Timestamp when the record was created. Automatically set on insertion. Part of audit trail. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Optional custom code defined by the organization for internal identification. Must be unique if provided. Can be used for legacy system integration or custom business logic. */
  customCode?: Maybe<Scalars['GraphQLString']['output']>;
  /** Soft delete timestamp. NULL indicates active record. When set, record is excluded from normal queries but preserved for audit and recovery. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Unique identifier for the administrative area level 1. UUID v4 format, generated automatically on creation. */
  id: Scalars['ID']['output'];
  /** Geographical latitude coordinate of the administrative area's center point. Precision of 14 decimal places allows sub-meter accuracy. Used for map visualization and distance calculations. */
  latitude?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Geographical longitude coordinate of the administrative area's center point. Precision of 14 decimal places allows sub-meter accuracy. Used for map visualization and distance calculations. */
  longitude?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Preferred map visualization type for this area. ROADMAP: Street map view. SATELLITE: Aerial imagery. HYBRID: Satellite with road overlay. TERRAIN: Topographic relief map. NULL uses system default. */
  mapType?: Maybe<CommonAdministrativeAreaLevel1MapTypeEnum>;
  /** Full name of the administrative area (e.g., "California", "Texas", "Ontario"). Indexed for efficient searching and sorting. */
  name: Scalars['GraphQLString']['output'];
  /** Auto-incrementing sequential identifier for the administrative area level 1. Used for internal ordering, human-readable reference numbers, and optimized queries. Not exposed in external APIs. Provides a stable, predictable identifier for database operations. */
  rowId: Scalars['GraphQLInt']['output'];
  /** URL-friendly identifier derived from the name. Lowercase, hyphenated format (e.g., "california", "new-york"). Used for SEO-friendly URLs and routing. */
  slug: Scalars['GraphQLString']['output'];
  /** Timestamp of the last update to the record. Automatically updated on modification. Part of audit trail. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Default zoom level for map display when viewing this administrative area. Typical range: 1 (world view) to 21 (building level). Determines initial map scale in UI. */
  zoom?: Maybe<Scalars['GraphQLInt']['output']>;
};

export enum CommonAdministrativeAreaLevel1MapTypeEnum {
  HYBRID = 'HYBRID',
  ROADMAP = 'ROADMAP',
  SATELLITE = 'SATELLITE',
  TERRAIN = 'TERRAIN'
}

export type CommonAdministrativeAreaLevel2 = {
  __typename?: 'CommonAdministrativeAreaLevel2';
  administrativeAreaLevel1?: Maybe<CommonAdministrativeAreaLevel1>;
  /** Foreign key to the parent administrative area level 1. Establishes hierarchical relationship (e.g., county belongs to state). */
  administrativeAreaLevel1Id: Scalars['ID']['output'];
  /** Standard code for the administrative area (e.g., "LAC" for Los Angeles County). Must be unique across all level 2 areas. Maximum 8 characters. */
  code: Scalars['GraphQLString']['output'];
  country?: Maybe<CommonCountry>;
  /** Foreign key to the country this administrative area belongs to. Denormalized from level 1 for efficient querying without joins. */
  countryId: Scalars['ID']['output'];
  /** Timestamp when the record was created. Automatically set on insertion. Part of audit trail. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Optional custom code defined by the organization for internal identification. Must be unique if provided. Can be used for legacy system integration or custom business logic. */
  customCode?: Maybe<Scalars['GraphQLString']['output']>;
  /** Soft delete timestamp. NULL indicates active record. When set, record is excluded from normal queries but preserved for audit and recovery. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Unique identifier for the administrative area level 2. UUID v4 format, generated automatically on creation. */
  id: Scalars['ID']['output'];
  /** Geographical latitude coordinate of the administrative area's center point. Precision of 14 decimal places allows sub-meter accuracy. Used for map visualization and distance calculations. */
  latitude?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Geographical longitude coordinate of the administrative area's center point. Precision of 14 decimal places allows sub-meter accuracy. Used for map visualization and distance calculations. */
  longitude?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Preferred map visualization type for this area. ROADMAP: Street map view. SATELLITE: Aerial imagery. HYBRID: Satellite with road overlay. TERRAIN: Topographic relief map. NULL uses system default. */
  mapType?: Maybe<CommonAdministrativeAreaLevel2MapTypeEnum>;
  /** Full name of the administrative area (e.g., "Los Angeles County", "District of Columbia"). Indexed for efficient searching and sorting. */
  name: Scalars['GraphQLString']['output'];
  /** Auto-incrementing sequential identifier for the administrative area level 2. Used for internal ordering, human-readable reference numbers, and optimized queries. Not exposed in external APIs. Provides a stable, predictable identifier for database operations. */
  rowId: Scalars['GraphQLInt']['output'];
  /** URL-friendly identifier derived from the name. Lowercase, hyphenated format (e.g., "los-angeles-county", "king-county"). Used for SEO-friendly URLs and routing. */
  slug: Scalars['GraphQLString']['output'];
  /** Timestamp of the last update to the record. Automatically updated on modification. Part of audit trail. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Default zoom level for map display when viewing this administrative area. Typical range: 1 (world view) to 21 (building level). Usually higher than level 1 for more detailed view. */
  zoom?: Maybe<Scalars['GraphQLInt']['output']>;
};

export enum CommonAdministrativeAreaLevel2MapTypeEnum {
  HYBRID = 'HYBRID',
  ROADMAP = 'ROADMAP',
  SATELLITE = 'SATELLITE',
  TERRAIN = 'TERRAIN'
}

export type CommonAdministrativeAreaLevel3 = {
  __typename?: 'CommonAdministrativeAreaLevel3';
  administrativeAreaLevel1?: Maybe<CommonAdministrativeAreaLevel1>;
  /** Foreign key to the administrative area level 1. Denormalized from level 2 for efficient querying without joins. Establishes top-level hierarchy. */
  administrativeAreaLevel1Id: Scalars['ID']['output'];
  administrativeAreaLevel2?: Maybe<CommonAdministrativeAreaLevel2>;
  /** Foreign key to the parent administrative area level 2. Establishes direct hierarchical relationship (e.g., city belongs to county). */
  administrativeAreaLevel2Id: Scalars['ID']['output'];
  /** Standard code for the administrative area (e.g., "LA" for Los Angeles city). Must be unique across all level 3 areas. Maximum 8 characters. */
  code: Scalars['GraphQLString']['output'];
  country?: Maybe<CommonCountry>;
  /** Foreign key to the country this administrative area belongs to. Denormalized from level 1 for efficient querying without joins. */
  countryId: Scalars['ID']['output'];
  /** Timestamp when the record was created. Automatically set on insertion. Part of audit trail. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Optional custom code defined by the organization for internal identification. Must be unique if provided. Can be used for legacy system integration or custom business logic. */
  customCode?: Maybe<Scalars['GraphQLString']['output']>;
  /** Soft delete timestamp. NULL indicates active record. When set, record is excluded from normal queries but preserved for audit and recovery. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Unique identifier for the administrative area level 3. UUID v4 format, generated automatically on creation. */
  id: Scalars['ID']['output'];
  /** Geographical latitude coordinate of the administrative area's center point. Precision of 14 decimal places allows sub-meter accuracy. Used for map visualization and distance calculations. */
  latitude?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Geographical longitude coordinate of the administrative area's center point. Precision of 14 decimal places allows sub-meter accuracy. Used for map visualization and distance calculations. */
  longitude?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Preferred map visualization type for this area. ROADMAP: Street map view. SATELLITE: Aerial imagery. HYBRID: Satellite with road overlay. TERRAIN: Topographic relief map. NULL uses system default. */
  mapType?: Maybe<CommonAdministrativeAreaLevel3MapTypeEnum>;
  /** Full name of the administrative area (e.g., "Los Angeles", "Manhattan", "Paris"). Indexed for efficient searching and sorting. */
  name: Scalars['GraphQLString']['output'];
  /** Auto-incrementing sequential identifier for the administrative area level 3. Used for internal ordering, human-readable reference numbers, and optimized queries. Not exposed in external APIs. Provides a stable, predictable identifier for database operations. */
  rowId: Scalars['GraphQLInt']['output'];
  /** URL-friendly identifier derived from the name. Lowercase, hyphenated format (e.g., "los-angeles", "new-york-city"). Used for SEO-friendly URLs and routing. */
  slug: Scalars['GraphQLString']['output'];
  /** Timestamp of the last update to the record. Automatically updated on modification. Part of audit trail. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Default zoom level for map display when viewing this administrative area. Typical range: 1 (world view) to 21 (building level). Usually highest zoom level for detailed city/municipality view. */
  zoom?: Maybe<Scalars['GraphQLInt']['output']>;
};

export enum CommonAdministrativeAreaLevel3MapTypeEnum {
  HYBRID = 'HYBRID',
  ROADMAP = 'ROADMAP',
  SATELLITE = 'SATELLITE',
  TERRAIN = 'TERRAIN'
}

export type CommonCountry = {
  __typename?: 'CommonCountry';
  /** Localized label for administrative area level 1 in this country and language (e.g., "State" in English, "État" in French, "Bundesland" in German). Used for dynamic form labels. */
  administrativeAreaLevel1?: Maybe<Scalars['GraphQLString']['output']>;
  /** Localized label for administrative area level 2 in this country and language (e.g., "County" in English, "Comté" in French, "Landkreis" in German). Used for dynamic form labels. */
  administrativeAreaLevel2?: Maybe<Scalars['GraphQLString']['output']>;
  /** Localized label for administrative area level 3 in this country and language (e.g., "City" in English, "Ville" in French, "Stadt" in German). Used for dynamic form labels. */
  administrativeAreaLevel3?: Maybe<Scalars['GraphQLString']['output']>;
  /** JSON structure defining the administrative divisions hierarchy for this country. Specifies how many levels exist and their names (e.g., state/county/city). Used to configure address forms dynamically. */
  administrativeAreas?: Maybe<Scalars['JSON']['output']>;
  /** Timestamp when the record was created. Automatically set on insertion. Part of audit trail. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Optional custom code defined by the organization for internal identification. Can be used for legacy system integration or custom business logic. Indexed for efficient lookups. */
  customCode?: Maybe<Scalars['GraphQLString']['output']>;
  /** Soft delete timestamp. NULL indicates active record. When set, record is excluded from normal queries but preserved for audit and recovery. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Unique identifier for the country. UUID v4 format, generated automatically on creation. */
  id: Scalars['ID']['output'];
  /** URL or path to country flag image or icon. Used for visual representation in UI. Maximum 1022 characters for long URLs. */
  image?: Maybe<Scalars['GraphQLString']['output']>;
  /** ISO 3166-1 alpha-2 country code (two-letter code, e.g., "US", "GB", "FR"). Standard international identifier for countries. Indexed for efficient lookups. */
  iso3166Alpha2: Scalars['GraphQLString']['output'];
  /** ISO 3166-1 alpha-3 country code (three-letter code, e.g., "USA", "GBR", "FRA"). Alternative standard identifier. Indexed for efficient lookups. */
  iso3166Alpha3: Scalars['GraphQLString']['output'];
  /** ISO 3166-1 numeric country code (three-digit code, e.g., "840", "826", "250"). Numeric standard identifier. Stored as char to preserve leading zeros. Indexed for efficient lookups. */
  iso3166Numeric: Scalars['GraphQLString']['output'];
  /** Geographical latitude coordinate of the country's center point. Precision of 14 decimal places allows sub-meter accuracy. Used for map visualization and initial map positioning. */
  latitude?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Geographical longitude coordinate of the country's center point. Precision of 14 decimal places allows sub-meter accuracy. Used for map visualization and initial map positioning. */
  longitude?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Preferred map visualization type for this country. ROADMAP: Street map view. SATELLITE: Aerial imagery. HYBRID: Satellite with road overlay. TERRAIN: Topographic relief map. NULL uses system default. */
  mapType?: Maybe<CommonCountryMapTypeEnum>;
  /** Localized name of the country in the specified language (e.g., "United States" in English, "États-Unis" in French). Indexed for efficient searching and sorting. */
  name?: Maybe<Scalars['GraphQLString']['output']>;
  /** International dialing prefix for phone numbers (e.g., "+1", "+44", "+33"). Used for phone number validation and formatting. Maximum 5 characters. */
  prefix?: Maybe<Scalars['GraphQLString']['output']>;
  /** Auto-incrementing sequential identifier for the country. Used for internal ordering, human-readable reference numbers, and optimized queries. Not exposed in external APIs. Provides a stable, predictable identifier for database operations. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Localized URL-friendly identifier derived from the translated name. Lowercase, hyphenated format. Used for SEO-friendly multilingual URLs. Indexed for routing. */
  slug?: Maybe<Scalars['GraphQLString']['output']>;
  /** Display order for country lists. Lower values appear first. NULL values typically sorted last or alphabetically. Used for prioritizing commonly selected countries. */
  sort?: Maybe<Scalars['GraphQLInt']['output']>;
  translatedLocales?: Maybe<Array<Scalars['GraphQLString']['output']>>;
  /** Timestamp of the last update to the record. Automatically updated on modification. Part of audit trail. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Default zoom level for map display when viewing this country. Typical range: 1 (world view) to 21 (building level). Lower values for larger countries. Determines initial map scale in UI. */
  zoom?: Maybe<Scalars['GraphQLInt']['output']>;
};

export enum CommonCountryMapTypeEnum {
  HYBRID = 'HYBRID',
  ROADMAP = 'ROADMAP',
  SATELLITE = 'SATELLITE',
  TERRAIN = 'TERRAIN'
}

export type CommonCreateAdministrativeAreaLevel1Input = {
  code: Scalars['GraphQLString']['input'];
  countryId: Scalars['ID']['input'];
  customCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonAdministrativeAreaLevel1MapTypeEnum>;
  name: Scalars['GraphQLString']['input'];
  slug: Scalars['GraphQLString']['input'];
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonCreateAdministrativeAreaLevel2Input = {
  administrativeAreaLevel1Id: Scalars['ID']['input'];
  code: Scalars['GraphQLString']['input'];
  countryId: Scalars['ID']['input'];
  customCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonAdministrativeAreaLevel2MapTypeEnum>;
  name: Scalars['GraphQLString']['input'];
  slug: Scalars['GraphQLString']['input'];
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonCreateAdministrativeAreaLevel3Input = {
  administrativeAreaLevel1Id: Scalars['ID']['input'];
  administrativeAreaLevel2Id: Scalars['ID']['input'];
  code: Scalars['GraphQLString']['input'];
  countryId: Scalars['ID']['input'];
  customCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonAdministrativeAreaLevel3MapTypeEnum>;
  name: Scalars['GraphQLString']['input'];
  slug: Scalars['GraphQLString']['input'];
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonCreateCountryInput = {
  administrativeAreaLevel1?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreaLevel2?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreaLevel3?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreas?: InputMaybe<Scalars['JSON']['input']>;
  customCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  image?: InputMaybe<Scalars['GraphQLString']['input']>;
  iso3166Alpha2: Scalars['GraphQLString']['input'];
  iso3166Alpha3: Scalars['GraphQLString']['input'];
  iso3166Numeric: Scalars['GraphQLString']['input'];
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonCountryMapTypeEnum>;
  name: Scalars['GraphQLString']['input'];
  prefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  slug: Scalars['GraphQLString']['input'];
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonCreateLangInput = {
  customCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  dir: CommonLangDirEnum;
  id: Scalars['ID']['input'];
  ietf: Scalars['GraphQLString']['input'];
  image?: InputMaybe<Scalars['GraphQLString']['input']>;
  isActive: Scalars['GraphQLBoolean']['input'];
  iso6392: Scalars['GraphQLString']['input'];
  iso6393: Scalars['GraphQLString']['input'];
  name: Scalars['GraphQLString']['input'];
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonLang = {
  __typename?: 'CommonLang';
  /** Timestamp when the language was added to the system. Automatically set on insertion. Part of audit trail. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Optional custom code defined by the organization for internal identification. Can be used for legacy system integration or custom business logic. Indexed for efficient lookups. */
  customCode?: Maybe<Scalars['GraphQLString']['output']>;
  /** Soft delete timestamp. NULL indicates active language. When set, language is excluded from normal queries but preserved for data integrity of existing translations and historical records. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Text directionality for the language. LTR: Left-to-right (English, Spanish, French, etc.). RTL: Right-to-left (Arabic, Hebrew, Persian, etc.). Critical for proper UI layout and text rendering. Required field. */
  dir: CommonLangDirEnum;
  /** Unique identifier for the language. UUID v4 format, generated automatically on creation. */
  id: Scalars['ID']['output'];
  /** IETF language tag (BCP 47) for language and region (e.g., "en-US", "es-ES", "fr-FR", "ja-JP"). Combines language code with region/country code. Used for locale-specific formatting (dates, numbers, currency). Indexed for efficient lookups. Required field. */
  ietf: Scalars['GraphQLString']['output'];
  /** Flag country code representing the language (e.g., 'es' for Spanish, 'us' for English), resolved in the frontend against the @ng-icons/flag-icons registry (langFlagIcons in @aurora/modules/lang). Not derivable from iso6392: the language-to-country mapping is a per-language decision (en -> us/gb). Used for visual language identification; falls back to the language name when the flag is not registered. */
  image?: Maybe<Scalars['GraphQLString']['output']>;
  /** Indicates if the language is currently active and available for use. TRUE: Language selectable and content can be translated. FALSE: Language disabled, existing translations preserved but not editable. Used for feature toggles and gradual rollout. Required field. */
  isActive: Scalars['GraphQLBoolean']['output'];
  /** ISO 639-2 two-letter language code (e.g., "en", "es", "fr", "ja"). Standard international identifier for languages. Most commonly used ISO standard. Indexed for efficient lookups. Required field. */
  iso6392: Scalars['GraphQLString']['output'];
  /** ISO 639-3 three-letter language code (e.g., "eng", "spa", "fra", "jpn"). Alternative standard identifier providing more specific language identification. Indexed for efficient lookups. Required field. */
  iso6393: Scalars['GraphQLString']['output'];
  /** Full name of the language in its native form (e.g., "English", "Español", "Français", "日本語"). Used for display in language selectors. Should be recognizable by native speakers. */
  name: Scalars['GraphQLString']['output'];
  /** Auto-incrementing sequential identifier for the lang. Used for internal ordering, human-readable reference numbers, and optimized queries. Not exposed in external APIs. Provides a stable, predictable identifier for database operations. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Display order for language lists in UI. Lower values appear first. NULL values typically sorted last or alphabetically. Used for prioritizing commonly used languages (e.g., English first, then Spanish). */
  sort?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Timestamp of the last update to the language record. Automatically updated on modification. Part of audit trail. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export enum CommonLangDirEnum {
  LTR = 'LTR',
  RTL = 'RTL'
}

export type CommonUpdateAdministrativeAreaLevel1ByIdInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  countryId?: InputMaybe<Scalars['ID']['input']>;
  customCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonAdministrativeAreaLevel1MapTypeEnum>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  slug?: InputMaybe<Scalars['GraphQLString']['input']>;
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonUpdateAdministrativeAreaLevel2ByIdInput = {
  administrativeAreaLevel1Id?: InputMaybe<Scalars['ID']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  countryId?: InputMaybe<Scalars['ID']['input']>;
  customCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonAdministrativeAreaLevel2MapTypeEnum>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  slug?: InputMaybe<Scalars['GraphQLString']['input']>;
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonUpdateAdministrativeAreaLevel3ByIdInput = {
  administrativeAreaLevel1Id?: InputMaybe<Scalars['ID']['input']>;
  administrativeAreaLevel2Id?: InputMaybe<Scalars['ID']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  countryId?: InputMaybe<Scalars['ID']['input']>;
  customCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonAdministrativeAreaLevel3MapTypeEnum>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  slug?: InputMaybe<Scalars['GraphQLString']['input']>;
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonUpdateAdministrativeAreasLevel1Input = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  countryId?: InputMaybe<Scalars['ID']['input']>;
  customCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonAdministrativeAreaLevel1MapTypeEnum>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  slug?: InputMaybe<Scalars['GraphQLString']['input']>;
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonUpdateAdministrativeAreasLevel2Input = {
  administrativeAreaLevel1Id?: InputMaybe<Scalars['ID']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  countryId?: InputMaybe<Scalars['ID']['input']>;
  customCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonAdministrativeAreaLevel2MapTypeEnum>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  slug?: InputMaybe<Scalars['GraphQLString']['input']>;
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonUpdateAdministrativeAreasLevel3Input = {
  administrativeAreaLevel1Id?: InputMaybe<Scalars['ID']['input']>;
  administrativeAreaLevel2Id?: InputMaybe<Scalars['ID']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  countryId?: InputMaybe<Scalars['ID']['input']>;
  customCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonAdministrativeAreaLevel3MapTypeEnum>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  slug?: InputMaybe<Scalars['GraphQLString']['input']>;
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonUpdateCountriesInput = {
  administrativeAreaLevel1?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreaLevel2?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreaLevel3?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreas?: InputMaybe<Scalars['JSON']['input']>;
  customCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  image?: InputMaybe<Scalars['GraphQLString']['input']>;
  iso3166Alpha2?: InputMaybe<Scalars['GraphQLString']['input']>;
  iso3166Alpha3?: InputMaybe<Scalars['GraphQLString']['input']>;
  iso3166Numeric?: InputMaybe<Scalars['GraphQLString']['input']>;
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonCountryMapTypeEnum>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  prefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  slug?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonUpdateCountryByIdInput = {
  administrativeAreaLevel1?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreaLevel2?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreaLevel3?: InputMaybe<Scalars['GraphQLString']['input']>;
  administrativeAreas?: InputMaybe<Scalars['JSON']['input']>;
  customCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  image?: InputMaybe<Scalars['GraphQLString']['input']>;
  iso3166Alpha2?: InputMaybe<Scalars['GraphQLString']['input']>;
  iso3166Alpha3?: InputMaybe<Scalars['GraphQLString']['input']>;
  iso3166Numeric?: InputMaybe<Scalars['GraphQLString']['input']>;
  latitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  longitude?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mapType?: InputMaybe<CommonCountryMapTypeEnum>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  prefix?: InputMaybe<Scalars['GraphQLString']['input']>;
  slug?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  zoom?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonUpdateLangByIdInput = {
  customCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  dir?: InputMaybe<CommonLangDirEnum>;
  id: Scalars['ID']['input'];
  ietf?: InputMaybe<Scalars['GraphQLString']['input']>;
  image?: InputMaybe<Scalars['GraphQLString']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  iso6392?: InputMaybe<Scalars['GraphQLString']['input']>;
  iso6393?: InputMaybe<Scalars['GraphQLString']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CommonUpdateLangsInput = {
  customCode?: InputMaybe<Scalars['GraphQLString']['input']>;
  dir?: InputMaybe<CommonLangDirEnum>;
  id?: InputMaybe<Scalars['ID']['input']>;
  ietf?: InputMaybe<Scalars['GraphQLString']['input']>;
  image?: InputMaybe<Scalars['GraphQLString']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  iso6392?: InputMaybe<Scalars['GraphQLString']['input']>;
  iso6393?: InputMaybe<Scalars['GraphQLString']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type CoreLang = {
  __typename?: 'CoreLang';
  createdAt?: Maybe<Scalars['GraphQLString']['output']>;
  customCode?: Maybe<Scalars['GraphQLString']['output']>;
  deletedAt?: Maybe<Scalars['GraphQLString']['output']>;
  dir: CoreLangDir;
  id: Scalars['GraphQLString']['output'];
  ietf: Scalars['GraphQLString']['output'];
  image?: Maybe<Scalars['GraphQLString']['output']>;
  isActive: Scalars['GraphQLBoolean']['output'];
  iso6392: Scalars['GraphQLString']['output'];
  iso6393: Scalars['GraphQLString']['output'];
  name: Scalars['GraphQLString']['output'];
  sort?: Maybe<Scalars['GraphQLInt']['output']>;
  updatedAt?: Maybe<Scalars['GraphQLString']['output']>;
};

export enum CoreLangDir {
  LTR = 'LTR',
  RTL = 'RTL'
}

export enum CoreSearchKeyLang {
  id = 'id',
  ietf = 'ietf',
  iso6392 = 'iso6392',
  iso6393 = 'iso6393'
}

export type DashboardCreateLayoutInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  roleId?: InputMaybe<Scalars['ID']['input']>;
};

export type DashboardCreateLayoutItemInput = {
  cols: Scalars['GraphQLInt']['input'];
  id: Scalars['ID']['input'];
  layoutId: Scalars['ID']['input'];
  rows: Scalars['GraphQLInt']['input'];
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  widgetId: Scalars['GraphQLString']['input'];
  x: Scalars['GraphQLInt']['input'];
  y: Scalars['GraphQLInt']['input'];
};

export type DashboardLayout = {
  __typename?: 'DashboardLayout';
  account?: Maybe<IamAccount>;
  /** Reference to the IamAccount that owns this layout (per-user case). Nullable because a role-template layout has no account. Resolved exclusively from the JWT principal via @CurrentAccount() — never fetched cross-BC from iam. avoidConstraint: true keeps dashboard and iam decoupled at the database level (no physical FK). */
  accountId?: Maybe<Scalars['ID']['output']>;
  /** Timestamp when this layout record was created. Automatically set on creation. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft-delete timestamp. NULL means the record is active. When set, the layout is excluded from normal queries but preserved for audit trail. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Unique identifier for the dashboard layout. UUID v4 format, generated automatically on creation. */
  id: Scalars['ID']['output'];
  /** The placed widgets that make up this layout. Each item records the widget identifier and its gridster geometry (x, y, cols, rows, sort). The geometry maps 1:1 to the gridster itemChange/itemResize callback payload. */
  items?: Maybe<Array<Maybe<DashboardLayoutItem>>>;
  /** Human-readable label for this layout (e.g., "My dashboard"). Defaults to a localized "My dashboard" in the UI if null. Allows users to name multiple layouts if multi-layout UX is added later. */
  name?: Maybe<Scalars['GraphQLString']['output']>;
  role?: Maybe<IamRole>;
  /** Reference to the IamRole that owns this layout (role-template case, future). Nullable because a per-user layout has no role. avoidConstraint: true keeps dashboard and iam decoupled at the database level. The template resolution logic is deferred; only the column ships now so the model does not require a migration when templates arrive. */
  roleId?: Maybe<Scalars['ID']['output']>;
  /** Auto-incrementing sequential identifier. Used for internal ordering and human-readable references. Not exposed in external APIs. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp of the last modification to this layout. Automatically updated on any field change. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type DashboardLayoutItem = {
  __typename?: 'DashboardLayoutItem';
  /** Width of the widget tile in grid columns. Must satisfy the widget's minCols/maxCols span constraints. Set by the gridster itemResize callback. */
  cols: Scalars['GraphQLInt']['output'];
  /** Timestamp when this item was added to the layout. Automatically set on creation. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft-delete timestamp. NULL means the record is active. When set, the item is excluded from normal queries but preserved for audit trail. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Unique identifier for this layout item. UUID v4 format, generated automatically on creation. */
  id: Scalars['ID']['output'];
  layout?: Maybe<DashboardLayout>;
  /** Foreign key to the parent DashboardLayout. Same bounded context — a physical FK is correct here (avoidConstraint: false). Indexed as dashboard_layout_item_layout_id (well under the 63-char PostgreSQL limit) for efficient per-layout queries and batch-replace operations. */
  layoutId: Scalars['ID']['output'];
  /** Auto-incrementing sequential identifier. Used for internal ordering and stable cursor-based pagination. Not exposed in external APIs. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Height of the widget tile in grid rows. Must satisfy the widget's minRows/maxRows span constraints. Set by the gridster itemResize callback. */
  rows: Scalars['GraphQLInt']['output'];
  /** Optional stable ordering tiebreaker for items at the same geometry. Lower values render first. NULL means no explicit ordering has been set by the user. */
  sort?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Timestamp of the last modification to this item. Automatically updated on any field change. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Namespaced widget identifier matching DashboardWidgetDef.id (e.g. "hub.launcher"). This is a soft/code-side reference — there is no database table for widget declarations. An item whose widgetId does not resolve to a declared, permission-visible widget at render time is skipped without error. Forward-compatible with widget removal or rename. */
  widgetId: Scalars['GraphQLString']['output'];
  /** Gridster column-origin index (zero-based). Records where the widget tile starts horizontally in the grid. Set by the gridster itemChange callback on move/resize. */
  x: Scalars['GraphQLInt']['output'];
  /** Gridster row-origin index (zero-based). Records where the widget tile starts vertically in the grid. Set by the gridster itemChange callback on move/resize. */
  y: Scalars['GraphQLInt']['output'];
};

/**
 * Custom input for the save-my-layout mutation. Carries the layout metadata and
 * the full replacement list of items from the gridster callback payload.
 * The accountId is always resolved from @CurrentAccount() on the server — the
 * client MUST omit it; the server sets it before the XOR guard runs.
 */
export type DashboardSaveMyLayoutInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  items: Array<DashboardSaveMyLayoutItemInput>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

/**
 * Input for a single layout item sent by the gridster callback.
 * widgetId is a soft reference (code-side only, no DB FK to a widgets table).
 */
export type DashboardSaveMyLayoutItemInput = {
  cols: Scalars['GraphQLInt']['input'];
  id?: InputMaybe<Scalars['ID']['input']>;
  rows: Scalars['GraphQLInt']['input'];
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  widgetId: Scalars['GraphQLString']['input'];
  x: Scalars['GraphQLInt']['input'];
  y: Scalars['GraphQLInt']['input'];
};

export type DashboardUpdateLayoutByIdInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  roleId?: InputMaybe<Scalars['ID']['input']>;
};

export type DashboardUpdateLayoutItemByIdInput = {
  cols?: InputMaybe<Scalars['GraphQLInt']['input']>;
  id: Scalars['ID']['input'];
  layoutId?: InputMaybe<Scalars['ID']['input']>;
  rows?: InputMaybe<Scalars['GraphQLInt']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  widgetId?: InputMaybe<Scalars['GraphQLString']['input']>;
  x?: InputMaybe<Scalars['GraphQLInt']['input']>;
  y?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type DashboardUpdateLayoutItemsInput = {
  cols?: InputMaybe<Scalars['GraphQLInt']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  layoutId?: InputMaybe<Scalars['ID']['input']>;
  rows?: InputMaybe<Scalars['GraphQLInt']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  widgetId?: InputMaybe<Scalars['GraphQLString']['input']>;
  x?: InputMaybe<Scalars['GraphQLInt']['input']>;
  y?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type DashboardUpdateLayoutsInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  roleId?: InputMaybe<Scalars['ID']['input']>;
};

export type FixtureCreateCustomFieldChildInput = {
  code: Scalars['GraphQLString']['input'];
  customFieldValues?: InputMaybe<Array<FixtureCustomFieldChildCustomFieldValueInput>>;
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
  parentId: Scalars['ID']['input'];
};

export type FixtureCreateCustomFieldParentInput = {
  code: Scalars['GraphQLString']['input'];
  customFieldValues?: InputMaybe<Array<FixtureCustomFieldParentCustomFieldValueInput>>;
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
};

export type FixtureCustomFieldChild = {
  __typename?: 'FixtureCustomFieldChild';
  /** Stable business identifier for the fixture child record. The e2e suite asserts on thisfield so its scenarios do not depend on which locale answered the request. */
  code: Scalars['GraphQLString']['output'];
  /** Timestamp when the record was created. Automatically set on insertion. Part of the audittrail. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  customFieldValues?: Maybe<Array<Maybe<FixtureCustomFieldChildCustomFieldValue>>>;
  /** Soft delete timestamp. NULL indicates an active record. When set, the record is excludedfrom normal queries but preserved for audit and recovery. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Unique identifier for the fixture child record. UUID v4 format, generated automatically oncreation. */
  id: Scalars['ID']['output'];
  /** Plain, non-translatable display name. Proves `hasCustomFields` on an aggregate thatdeclares no i18n strategy at all, the counterpart to the parent's table-strategy `name`. */
  name: Scalars['GraphQLString']['output'];
  /** Fixture parent this child belongs to */
  parent?: Maybe<FixtureCustomFieldParent>;
  /** Reference to the parent fixture record. Links this child to its parent so thegrid-elements-manager embedded form (and the transactional-create e2e scenario) can provethe relation. */
  parentId: Scalars['ID']['output'];
  /** Auto-incrementing sequential identifier. Used for internal ordering and as a stable,human-readable reference in the e2e suite. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp of the last update to the record. Automatically updated on modification. Part ofthe audit trail. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type FixtureCustomFieldChildCustomFieldValue = {
  __typename?: 'FixtureCustomFieldChildCustomFieldValue';
  createdAt?: Maybe<Scalars['GraphQLTimestamp']['output']>;
  customFieldChildId: Scalars['ID']['output'];
  definitionId: Scalars['ID']['output'];
  id: Scalars['ID']['output'];
  rowId: Scalars['GraphQLInt']['output'];
  updatedAt?: Maybe<Scalars['GraphQLTimestamp']['output']>;
  valueBoolean?: Maybe<Scalars['GraphQLBoolean']['output']>;
  valueDate?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  valueEncrypted?: Maybe<Scalars['GraphQLString']['output']>;
  valueNumber?: Maybe<Scalars['GraphQLFloat']['output']>;
  valueOptionId?: Maybe<Scalars['ID']['output']>;
  valueOptionIds?: Maybe<Array<Scalars['ID']['output']>>;
  valueText?: Maybe<Scalars['GraphQLString']['output']>;
};

export type FixtureCustomFieldChildCustomFieldValueInput = {
  definitionId: Scalars['ID']['input'];
  value?: InputMaybe<Scalars['JSON']['input']>;
};

export type FixtureCustomFieldParent = {
  __typename?: 'FixtureCustomFieldParent';
  /** One-to-many navigation to FixtureCustomFieldChild, rendered with the grid-elements-managerwidget so a hasCustomFields child can be created and edited from inside the parent's owndetail screen. */
  children?: Maybe<Array<Maybe<FixtureCustomFieldChild>>>;
  /** Stable, non-translatable business identifier for the fixture record. The e2e suite assertson this field so its scenarios do not depend on which locale answered the request. */
  code: Scalars['GraphQLString']['output'];
  /** Timestamp when the record was created. Automatically set on insertion. Part of the audittrail. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  customFieldValues?: Maybe<Array<Maybe<FixtureCustomFieldParentCustomFieldValue>>>;
  /** Soft delete timestamp. NULL indicates an active record. When set, the record is excludedfrom normal queries but preserved for audit and recovery. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Unique identifier for the fixture parent record. UUID v4 format, generated automaticallyon creation. */
  id: Scalars['ID']['output'];
  /** Translatable display name. Proves the `i18nStrategy: table` companion-row path (the`common/country` module is the pilot this fixture mirrors) alongside `hasCustomFields` onthe same aggregate. */
  name?: Maybe<Scalars['GraphQLString']['output']>;
  /** Auto-incrementing sequential identifier. Used for internal ordering and as a stable,human-readable reference in the e2e suite. */
  rowId: Scalars['GraphQLInt']['output'];
  translatedLocales?: Maybe<Array<Scalars['GraphQLString']['output']>>;
  /** Timestamp of the last update to the record. Automatically updated on modification. Part ofthe audit trail. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type FixtureCustomFieldParentCustomFieldValue = {
  __typename?: 'FixtureCustomFieldParentCustomFieldValue';
  createdAt?: Maybe<Scalars['GraphQLTimestamp']['output']>;
  customFieldParentId: Scalars['ID']['output'];
  definitionId: Scalars['ID']['output'];
  id: Scalars['ID']['output'];
  rowId: Scalars['GraphQLInt']['output'];
  updatedAt?: Maybe<Scalars['GraphQLTimestamp']['output']>;
  valueBoolean?: Maybe<Scalars['GraphQLBoolean']['output']>;
  valueDate?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  valueEncrypted?: Maybe<Scalars['GraphQLString']['output']>;
  valueNumber?: Maybe<Scalars['GraphQLFloat']['output']>;
  valueOptionId?: Maybe<Scalars['ID']['output']>;
  valueOptionIds?: Maybe<Array<Scalars['ID']['output']>>;
  valueText?: Maybe<Scalars['GraphQLString']['output']>;
};

export type FixtureCustomFieldParentCustomFieldValueInput = {
  definitionId: Scalars['ID']['input'];
  value?: InputMaybe<Scalars['JSON']['input']>;
};

export type FixtureUpdateCustomFieldChildByIdInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  customFieldValues?: InputMaybe<Array<FixtureCustomFieldChildCustomFieldValueInput>>;
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  parentId?: InputMaybe<Scalars['ID']['input']>;
};

export type FixtureUpdateCustomFieldChildrenInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  parentId?: InputMaybe<Scalars['ID']['input']>;
};

export type FixtureUpdateCustomFieldParentByIdInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  customFieldValues?: InputMaybe<Array<FixtureCustomFieldParentCustomFieldValueInput>>;
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type FixtureUpdateCustomFieldParentsInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type HubApp = {
  __typename?: 'HubApp';
  /**
   * Per-user launchpad preferences: the IamAccount records that have starred or placed this app,
   * reached through the HubAppAccount pivot. Cross-bounded-context — IamAccount lives in `iam` — so it
   * resolves through the generated `hubApp.accounts` entry in `@config/drizzle/aurora-drizzle-schema.ts`.
   * Nullable list, per the navigation-field convention.
   */
  accounts?: Maybe<Array<Maybe<IamAccount>>>;
  application?: Maybe<OAuthApplication>;
  /** Foreign-key reference to the OAuthApplication provisioned for this satellite app. One-to-one (avoidConstraint: no physical FK, keeping hub and o-auth decoupled at the DB level). Set during registration by the HUB create-app handler and never updated afterwards. The referenced OAuthApplication holds code = client_id and secret = client_secret used by the satellite's .env. */
  applicationId: Scalars['ID']['output'];
  /** Unique machine-readable identifier for the app (e.g., "facturacion", "inventario", "crm"). Used as the public OAuth client_id (the code of the OAuthApplication provisioned in o-auth) and as the app's reference across the HUB. Must be lowercase, alphanumeric with hyphens only. Immutable after registration to keep the OAuth client_id stable. */
  code: Scalars['GraphQLString']['output'];
  /** Hex color code for the app card in the HUB launchpad (e.g., "#3B82F6"). Used for visual differentiation between apps in the launcher. NULL defaults to the platform's primary color. */
  color?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp when the app was registered in the HUB. Automatically set on record creation. Used for tracking when apps were added to the ecosystem. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /**
   * One-time credential bundle. Populated ONLY on the create mutation response; always NULL on all
   * other queries and mutations. The secret is never stored or retrievable — copy before closing the dialog.
   */
  credentials?: Maybe<HubAppCredentials>;
  /** Soft delete timestamp. NULL indicates an active registration. When set, the app is hidden from the HUB but preserved for historical records and infrastructure cleanup tracking. Deprovisioning infrastructure (DNS, Plesk, database) should be handled separately before soft deletion. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Free-text description of the app's purpose and functionality. Displayed in the HUB app catalog to help users understand what each app does. NULL indicates no description provided. */
  description?: Maybe<Scalars['GraphQLString']['output']>;
  /** URL to the app's logo (SVG or raster image) shown in the HUB launchpad card. Must include protocol (https). Same length convention as `url`. NULL defaults to a generic app icon in the UI. */
  icon?: Maybe<Scalars['GraphQLString']['output']>;
  /** Unique identifier for the registered app. UUID v4 format, generated automatically on creation. Used as primary key for referencing this app across the HUB, in SSO token claims, and CLI provisioning workflows. */
  id: Scalars['ID']['output'];
  /** Indicates whether the app is currently active and accessible. When false, the app is hidden from the HUB launchpad and SSO redirects are blocked. Used to temporarily disable apps for maintenance or decommissioning without removing the registration. Defaults to true. */
  isActive: Scalars['GraphQLBoolean']['output'];
  /** Human-readable display name of the app (e.g., "Sistema de Facturacion", "Control de Inventario"). Shown in the HUB launchpad, app launcher, and navigation menus. Can be updated without affecting infrastructure. */
  name: Scalars['GraphQLString']['output'];
  /** Auto-incrementing sequential identifier for the app. Used for internal ordering, human-readable reference in admin interfaces, and optimized database queries. Not exposed in external APIs. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Display order of the app in the HUB launchpad and app launcher. Lower values appear first. NULL places the app at the end. Allows administrators to prioritize frequently used apps. */
  sort?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Timestamp of the last modification to this app record. Automatically updated on any field change. Used for cache invalidation and audit trail. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Full base URL of the deployed app (e.g., "https://facturacion.tudominio.com"). Used for SSO redirects, health checks, and deep linking from the HUB launchpad. Must include protocol (https). Provided at registration time. */
  url: Scalars['GraphQLString']['output'];
};

export type HubAppAccount = {
  __typename?: 'HubAppAccount';
  account?: Maybe<IamAccount>;
  /** Foreign-key reference to the IamAccount that owns this preference. Composite PK together with appId. avoidConstraint because IamAccount lives in the iam bounded context; the account is always resolved from the JWT principal, never from the wire. */
  accountId: Scalars['ID']['output'];
  app?: Maybe<HubApp>;
  /** Foreign-key reference to the HubApp this preference row belongs to. Composite PK together with accountId. avoidConstraint mirrors HubApp.applicationId convention for cross-BC decoupling. */
  appId: Scalars['ID']['output'];
  /** Whether the account has marked this app as a favorite. Defaults to false on lazy upsert when the first interaction is a drag-and-drop reorder (not a star). Flipped by toggle-favorite; never deleted. */
  isFavorite: Scalars['GraphQLBoolean']['output'];
  /** Canonical desktop column position for this app in the account's launchpad grid — the ONLY horizontal position state. Favorites (isFavorite=true) live in the single-row dock: x = dock order (left-to-right), y is always 0. Non-favorites live in the 2D all-apps grid (grid-fixed, float:false / gravity — tiles pack toward the top-left, NO gaps): x is the column position. Null means the account has never placed the tile; the frontend falls back to flow placement within the group. */
  x?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Canonical desktop row position for this app in the account's launchpad grid — the ONLY vertical position state. Favorites (isFavorite=true) always have y=0 (single-row dock). Non-favorites have a row position in the 2D all-apps grid (grid-fixed, float:false / gravity — tiles pack upward, NO gaps above a tile). Null means the account has never placed the tile; the frontend falls back to flow placement within the group. */
  y?: Maybe<Scalars['GraphQLInt']['output']>;
};

/**
 * One-time credential bundle returned on HubApp creation.
 * The secret is shown ONCE and never retrievable again.
 */
export type HubAppCredentials = {
  __typename?: 'HubAppCredentials';
  /** Public OAuth client_id (= HubApp.code = OAuthApplication.code). Used as OAUTH_APPLICATION_CODE. */
  code: Scalars['GraphQLString']['output'];
  /** This central backend's public base URL. Satellites consume it as OAUTH_HUB_SERVER_URL in their .env. */
  hubServerUrl: Scalars['GraphQLString']['output'];
  /** Redirect URI registered for this satellite app. Used as OAUTH_REDIRECT_URI. */
  redirectUri: Scalars['GraphQLString']['output'];
  /** Client secret for the satellite OAuth application. Used as OAUTH_APPLICATION_SECRET. SHOWN ONCE — copy before closing. */
  secret: Scalars['GraphQLString']['output'];
};

/**
 * A single per-user preference row returned by my-preferences.
 * (x, y) replaces the removed sort field — they are the sole canonical desktop position.
 */
export type HubAppPreference = {
  __typename?: 'HubAppPreference';
  appId: Scalars['ID']['output'];
  isFavorite: Scalars['GraphQLBoolean']['output'];
  /**
   * Horizontal cell position (SMALLINT). Null = unplaced (flow fallback on load).
   * Favorites: dock order (x). Non-favorites: free column in the 2D grid.
   */
  x?: Maybe<Scalars['GraphQLInt']['output']>;
  /**
   * Vertical cell position (SMALLINT). Null = unplaced (flow fallback on load).
   * Favorites: always 0. Non-favorites: free row in the 2D grid.
   */
  y?: Maybe<Scalars['GraphQLInt']['output']>;
};

export type HubCreateAppAccountInput = {
  accountId: Scalars['ID']['input'];
  appId: Scalars['ID']['input'];
  isFavorite: Scalars['GraphQLBoolean']['input'];
  x?: InputMaybe<Scalars['GraphQLInt']['input']>;
  y?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type HubCreateAppInput = {
  applicationId: Scalars['ID']['input'];
  code: Scalars['GraphQLString']['input'];
  color?: InputMaybe<Scalars['GraphQLString']['input']>;
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  icon?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  name: Scalars['GraphQLString']['input'];
  /**
   * Redirect URI for the OAuth Authorization Code flow. Must be an absolute http(s) URL without fragment.
   * Validated server-side before provisioning. Used as OAuthClient.redirect (read by BR-OAUTH-AUTHCODE-005).
   */
  redirectUri: Scalars['GraphQLString']['input'];
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  url: Scalars['GraphQLString']['input'];
};

/**
 * Input for saveMyLaunchpadLayout: the complete layout to persist for the current account.
 * Full-replaces all (appId, accountId) rows for this principal.
 * accountId is always resolved from @CurrentAccount() — any wire accountId is ignored.
 */
export type HubSaveMyLaunchpadLayoutInput = {
  /**
   * Ordered list of per-app position entries. Max MAX_LAUNCHPAD_ENTRIES items.
   * Each appId must be a valid UUID; duplicates are rejected before any DB write.
   */
  items: Array<HubSaveMyLaunchpadLayoutItemInput>;
};

/**
 * A single item in the saveMyLaunchpadLayout payload.
 * Carries the app identifier, group membership, and 2D position.
 * accountId is always resolved from the JWT principal — never from the wire.
 */
export type HubSaveMyLaunchpadLayoutItemInput = {
  /** UUID of the app to place. Must be a valid RFC 4122 UUID; duplicates within a call are rejected. */
  appId: Scalars['ID']['input'];
  /**
   * Whether this app belongs to the favorites dock (true) or the all-apps grid (false).
   * Favorites: y = 0, x = dock order. Non-favorites: free (x, y).
   */
  isFavorite: Scalars['GraphQLBoolean']['input'];
  /**
   * Horizontal cell position (SMALLINT -32768..32767). Null = unplaced; the frontend falls back to flow placement.
   * Favorites: dock left-to-right order. Non-favorites: free column in the 2D grid.
   */
  x?: InputMaybe<Scalars['GraphQLInt']['input']>;
  /**
   * Vertical cell position (SMALLINT -32768..32767). Null = unplaced; the frontend falls back to flow placement.
   * Favorites: always 0 (single-row dock). Non-favorites: free row in the 2D grid.
   */
  y?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

/** Input for toggle-favorite: only the app identifier — accountId is always derived from the JWT principal. */
export type HubToggleFavoriteAppInput = {
  appId: Scalars['ID']['input'];
};

/** Result of a toggle-favorite operation: the new favorite state for the affected app. */
export type HubToggleFavoriteResult = {
  __typename?: 'HubToggleFavoriteResult';
  appId: Scalars['ID']['output'];
  isFavorite: Scalars['GraphQLBoolean']['output'];
};

export type HubUpdateAppAccountByIdInput = {
  accountId: Scalars['ID']['input'];
  appId: Scalars['ID']['input'];
  isFavorite?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  x?: InputMaybe<Scalars['GraphQLInt']['input']>;
  y?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type HubUpdateAppByIdInput = {
  applicationId?: InputMaybe<Scalars['ID']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  color?: InputMaybe<Scalars['GraphQLString']['input']>;
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  icon?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  url?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type HubUpdateAppsAccountsInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  appId?: InputMaybe<Scalars['ID']['input']>;
  isFavorite?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  x?: InputMaybe<Scalars['GraphQLInt']['input']>;
  y?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type HubUpdateAppsInput = {
  applicationId?: InputMaybe<Scalars['ID']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  color?: InputMaybe<Scalars['GraphQLString']['input']>;
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  icon?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  url?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type IamAccount = {
  __typename?: 'IamAccount';
  client?: Maybe<OAuthClient>;
  /** Reference to the OAuth client application that this account belongs to. Each account must be associated with exactly one OAuth client for proper authentication and authorization scoping. The client determines available permissions and resources for the account. */
  clientId: Scalars['ID']['output'];
  /** Optional unique identifier code for the account, typically used for external system integrations or customer-facing account numbers. Must be unique across all accounts. Can be NULL for accounts that don't require external identification codes. */
  code?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp when the account was created. Automatically set on record insertion. Part of audit trail. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Denormalized array of application codes that this account has access to. Stored for query performance optimization to avoid joins. Should be kept in sync with the account's roles and permissions. Updated automatically when roles or permissions change. Required field - empty array indicates no application access. */
  dApplicationCodes: Array<Scalars['GraphQLString']['output']>;
  /** Denormalized JSON structure containing the flattened permission tree for this account. Combines permissions from all assigned roles for fast authorization checks. Structure: { "all": ["permission.name", ...], "[roleId]": ["permission.name", ...] }. Recalculated on account create, on account update with roleIds, and on every token issuance (password / authorization_code / refresh_token grants). Persist is write-only-if-changed: no UPDATE is issued when the snapshot is already current. A recalculation failure at token issuance is fail-soft (the stored snapshot is returned and the error is logged; the token issuance always succeeds). Required field - empty object indicates no permissions granted. Uses JSONB for efficient querying and indexing in PostgreSQL. */
  dPermissions: Scalars['JSON']['output'];
  /** Denormalized array of tenant IDs that this account belongs to. Stored for query performance to quickly filter data by tenant access. Should match the many-to-many relationship in the tenants field. Updated automatically when tenant associations change. Required field - empty array indicates no tenant access. */
  dTenants: Array<Scalars['ID']['output']>;
  /** Soft delete timestamp. NULL indicates an active (non-deleted) account. When set, the account is excluded from normal queries but preserved for audit trail and potential recovery. Soft-deleted accounts cannot authenticate. This is different from isActive=false: deleted accounts are permanently removed from operations, while inactive accounts can be reactivated. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Primary email address for the account. Used for authentication and notifications. Must be unique across all accounts. Can be NULL for service accounts that don't require email-based communication. Validated against RFC 5322 format. */
  email?: Maybe<Scalars['GraphQLString']['output']>;
  /** Controls whether dTenants is widened to include descendant tenants of the account's direct tenant associations. When true, every recalculation of dTenants (account create, account update, and the token-issuance refresh) unions the direct tenants with their current descendants in the tenant tree; when false, dTenants holds only the direct associations. Persisted so that the token-issuance refresh - which has no other way to know the caller's original intent - can honor the same choice made when the account was created or last updated. Defaults to false, preserving today's behavior of no expansion unless explicitly requested. */
  hasAddChildTenants: Scalars['GraphQLBoolean']['output'];
  /** Unique identifier for the account. Used as primary key across the system. */
  id: Scalars['ID']['output'];
  /** Indicates whether the account is currently active and allowed to authenticate. Defaults to false (inactive) for security - accounts must be explicitly activated after creation, typically after email verification or admin approval. Inactive accounts cannot log in or access protected resources. This is separate from soft-delete (deletedAt) - inactive accounts can be reactivated. */
  isActive: Scalars['GraphQLBoolean']['output'];
  /** Optional JSON field for storing custom account metadata and properties. Use for application-specific data that doesn't warrant dedicated columns. Examples: UI preferences, feature flags, custom fields, integration metadata. NULL indicates no custom metadata. No schema validation - use carefully. */
  meta?: Maybe<Scalars['JSON']['output']>;
  /** Many-to-many relationship defining the roles assigned to this account. An account can have zero or more roles. Roles determine the permissions and access levels for the account. NULL or empty indicates no roles assigned (account has no permissions). When roles change, denormalizedPermissions and denormalizedApplicationCodes are automatically updated. */
  roles?: Maybe<Array<Maybe<IamRole>>>;
  /** Auto-incrementing sequential identifier for the account. Used for internal ordering and legacy system compatibility. Unlike the UUID 'id', this provides a human-readable sequential number. */
  rowId: Scalars['GraphQLInt']['output'];
  /** OAuth 2.0 scopes defining the access permissions for this account. Scopes limit what resources and operations the account can access. Each scope is a string up to 64 characters (e.g., "read:users", "write:posts"). NULL indicates default scope set. Used by OAuth authorization flows. */
  scopes?: Maybe<Array<Scalars['GraphQLString']['output']>>;
  /** Optional array of tags for categorizing and filtering accounts. Each tag is limited to 64 characters. Uses GIN index for efficient array search operations. Common uses: department tags, customer segments, feature flags, or custom organizational categories. NULL indicates no tags assigned. */
  tags?: Maybe<Array<Scalars['GraphQLString']['output']>>;
  /** Many-to-many relationship defining which tenants (organizations) this account belongs to. Enables multi-tenancy where one account can access multiple organizations. NULL or empty indicates no tenant associations. When tenants change, denormalizedTenantIds is automatically updated. Used for data isolation and access control in multi-tenant environments. */
  tenants?: Maybe<Array<Maybe<IamTenant>>>;
  /** Type of account determining authentication and authorization behavior. USER: Regular user account with login credentials, associated with a person. SERVICE: Service account for API integrations and automated systems, typically without login UI access. Service accounts may have different permission scopes. */
  type: IamAccountTypeEnum;
  /** Timestamp when the account was last updated. Automatically updated on any field modification. Part of audit trail. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** One-to-one relationship to the user profile containing personal information. For USER type accounts, this links to the associated user profile with name, surname, password, and other personal details. NULL for SERVICE type accounts which don't have user profiles. The user entity contains authentication credentials and personal data. */
  user?: Maybe<IamUser>;
  /** Unique username for account identification and login. Must be uniqueacross all accounts. Required for all account types. Typically followsnaming conventions: lowercase, alphanumeric with hyphens/underscores. */
  username: Scalars['GraphQLString']['output'];
};

export enum IamAccountTypeEnum {
  SERVICE = 'SERVICE',
  USER = 'USER'
}

export type IamBoundedContext = {
  __typename?: 'IamBoundedContext';
  /** Timestamp when the bounded context was created. Automatically set on record creation. Used for audit trail and historical tracking. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL indicates active record. When set, the bounded context is excluded from normal queries but preserved for audit and recovery purposes. Cascade affects associated permissions. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Unique identifier for the bounded context. UUID v4 format, generated automatically on creation. Used as primary key and for references. */
  id: Scalars['ID']['output'];
  /** Indicates if the bounded context is currently active and available. Inactive bounded contexts are hidden from UI and their permissions are not enforced. Use for temporary disabling without deletion. */
  isActive: Scalars['GraphQLBoolean']['output'];
  /** Human-readable name of the bounded context. Used for display purposes in UI and documentation. Should be unique and descriptive of the domain area it represents (e.g., 'Identity and Access Management', 'Library Management'). */
  name: Scalars['GraphQLString']['output'];
  /** Collection of permissions associated with this bounded context. Each permission defines access to specific operations within the bounded context's modules. Managed through the grid elements manager component. */
  permissions?: Maybe<Array<Maybe<IamPermission>>>;
  /** Root directory path where the bounded context code is located. Typically matches the module structure (e.g., 'iam', 'library', 'catalog'). Used by code generation tools and for file organization. Must match actual filesystem structure. */
  root: Scalars['GraphQLString']['output'];
  /** Auto-incremented sequential identifier for internal database indexing. Used for ordered retrieval and performance optimization. Unique across all bounded contexts. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Display order for UI lists and navigation menus. Lower numbers appear first. NULL values are sorted last. Allows manual organization of bounded contexts in administrative interfaces. */
  sort?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Timestamp when the bounded context was last updated. Automatically updated on any modification. Used for audit trail and change tracking. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type IamCreateAccountInput = {
  clientId: Scalars['ID']['input'];
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  email?: InputMaybe<Scalars['GraphQLString']['input']>;
  hasAddChildTenants: Scalars['GraphQLBoolean']['input'];
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  meta?: InputMaybe<Scalars['JSON']['input']>;
  roleIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  scopes?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  tags?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  tenantIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  type: IamAccountTypeEnum;
  user?: InputMaybe<IamCreateUserInput>;
  username: Scalars['GraphQLString']['input'];
};

export type IamCreateBoundedContextInput = {
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  name: Scalars['GraphQLString']['input'];
  root: Scalars['GraphQLString']['input'];
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type IamCreatePermissionInput = {
  boundedContextId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
  roleIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type IamCreatePermissionRoleInput = {
  permissionId: Scalars['ID']['input'];
  roleId: Scalars['ID']['input'];
};

export type IamCreateRoleAccountInput = {
  accountId: Scalars['ID']['input'];
  roleId: Scalars['ID']['input'];
};

export type IamCreateRoleInput = {
  accountIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  defaultRedirection?: InputMaybe<Scalars['GraphQLString']['input']>;
  hasHiddenVerticalNavigation?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  id: Scalars['ID']['input'];
  isMaster: Scalars['GraphQLBoolean']['input'];
  name: Scalars['GraphQLString']['input'];
  permissionIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type IamCreateTagInput = {
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
};

export type IamCreateTenantAccountInput = {
  accountId: Scalars['ID']['input'];
  tenantId: Scalars['ID']['input'];
};

export type IamCreateTenantInput = {
  accountIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  logo?: InputMaybe<Scalars['JSON']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  name: Scalars['GraphQLString']['input'];
  parentId?: InputMaybe<Scalars['ID']['input']>;
};

export type IamCreateUserInput = {
  accountId: Scalars['ID']['input'];
  avatar?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isTwoFactorAuthenticationEnabled: Scalars['GraphQLBoolean']['input'];
  langId?: InputMaybe<Scalars['ID']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  mobile?: InputMaybe<Scalars['GraphQLString']['input']>;
  name: Scalars['GraphQLString']['input'];
  password: Scalars['GraphQLString']['input'];
  rememberToken?: InputMaybe<Scalars['GraphQLString']['input']>;
  surname?: InputMaybe<Scalars['GraphQLString']['input']>;
  twoFactorAuthenticationSecret?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type IamPermission = {
  __typename?: 'IamPermission';
  /** Bounded context object relationship to permission */
  boundedContext?: Maybe<IamBoundedContext>;
  /** Foreign key reference to the bounded context this permission belongs to. Each permission is scoped to a specific bounded context, grouping all permissions related to a particular business domain. Used to organize permissions by functional areas of the application. */
  boundedContextId: Scalars['ID']['output'];
  /** Timestamp when the permission was created. Automatically set on record creation. Part of the audit trail for tracking permission lifecycle. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL indicates an active permission. When set, the permission is hidden from normal queries but preserved for audit purposes. Permissions with deletedAt set cannot be assigned to new roles. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Unique identifier for the permission. UUID v4 format, generated automatically on creation. Used as primary key for referencing this permission across the system. */
  id: Scalars['ID']['output'];
  /** Unique permission name used to evaluate authorization. Format follows convention: [BoundedContext].[Action][Resource] (e.g., 'Iam.CreateUser'). Used by the authorization system to check if a user can access specific resources or perform certain actions. */
  name: Scalars['GraphQLString']['output'];
  /** Many-to-many relationship with roles. Represents all roles that have been granted this permission. Used to determine which roles can perform the actions covered by this permission. */
  roles?: Maybe<Array<Maybe<IamRole>>>;
  /** Unique sequential identifier for internal database operations. Auto-incremented integer used for ordering and optimized queries. Not exposed in the API. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp of the last modification to this permission. Automatically updated on any change. Used for tracking permission evolution and cache invalidation. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type IamPermissionRole = {
  __typename?: 'IamPermissionRole';
  permission?: Maybe<IamPermission>;
  permissionId: Scalars['ID']['output'];
  role?: Maybe<IamRole>;
  roleId: Scalars['ID']['output'];
};

export type IamRole = {
  __typename?: 'IamRole';
  /** Many-to-many relationship with accounts that have been assigned this role. An account can have multiple roles, and a role can be assigned to multiple accounts. This enables flexible RBAC where users inherit permissions from all their assigned roles. Managed through the iam_roles_accounts pivot table. When this relationship changes, the affected accounts' denormalized permission structures (denormalizedPermissions, denormalizedApplicationCodes) are automatically recalculated for fast authorization. NULL or empty indicates a role not yet assigned to any accounts. */
  accounts?: Maybe<Array<Maybe<IamAccount>>>;
  /** Optional unique identifier code for the role, typically used for short references, URL slugs, or integration identifiers. Must be unique across all roles when provided. Common formats: uppercase acronyms (e.g., "ADMIN"), lowercase slugs (e.g., "content-editor"), or external system IDs. NULL indicates no code assigned. Useful for API integrations, subdomain generation, or customer-facing role identification without exposing UUIDs. Maximum 64 characters for flexibility with various coding schemes. */
  code?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp when the role was created. Automatically set on record creation. Part of the audit trail for tracking role lifecycle and compliance requirements. Used for reporting on role creation patterns and security audits. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Default landing page URL after successful authentication. Users with this role will be redirected to this path after login. Must be a valid relative or absolute URL (max 2046 characters per RFC 3986 recommendations). NULL indicates system default redirection will be used. Used to create role-specific workflows and user experiences. Example values: /dashboard, /reports/overview, https://external-app.com/portal. */
  defaultRedirection?: Maybe<Scalars['GraphQLString']['output']>;
  /** Soft delete timestamp. NULL indicates an active role. When set, the role is hidden from normal queries but preserved for audit purposes and historical data integrity. Deleted roles cannot be assigned to new accounts, but existing assignments remain in the database for audit trails. Master roles (isMaster=true) are protected and cannot be deleted. Used for compliance with data retention policies while maintaining referential integrity. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Controls visibility of the vertical navigation menu in the UI for users with this role. When true, the left sidebar navigation is hidden, creating a simplified interface. Useful for restricted roles that should only access specific pages via direct links or custom dashboards (e.g., kiosk mode, limited-access users). Defaults to false (navigation visible). NULL treated as false. */
  hasHiddenVerticalNavigation?: Maybe<Scalars['GraphQLBoolean']['output']>;
  /** Unique identifier for the role. UUID v4 format, generated automatically on creation. Used as primary key for referencing this role across the system. */
  id: Scalars['ID']['output'];
  /** Indicates if the role is created by default and cannot be deleted. Master roles are system-defined, typically created during application bootstrap (e.g., "SuperAdmin", "SystemAdmin"). They are protected from deletion to ensure system integrity and prevent lockout scenarios. Custom roles have isMaster=false and can be deleted if not in use. Required field, defaults to false. */
  isMaster: Scalars['GraphQLBoolean']['output'];
  /** Human-readable name for the role (e.g., "Administrator", "Content Editor"). Must be unique across all roles. Used in UI displays and audit logs. Should clearly indicate the role's purpose and permissions scope. Cannot be empty and must be meaningful for access control documentation. */
  name: Scalars['GraphQLString']['output'];
  /** Many-to-many relationship defining the permissions granted to this role. Each role can have zero or more permissions representing specific capabilities (e.g., "Iam.CreateUser", "Sales.ViewReports"). Users assigned this role inherit all associated permissions for authorization checks. Managed through the iam_permissions_roles pivot table. Changes to role permissions automatically trigger updates to denormalized permission data in all associated accounts. NULL or empty indicates a role with no permissions (no access granted). */
  permissions?: Maybe<Array<Maybe<IamPermission>>>;
  /** Auto-incrementing sequential identifier for the role. Used for internal ordering and optimized queries. Unlike the UUID 'id', this provides a human-readable sequential number for database operations. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp of the last modification to this role. Automatically updated on any field change. Used for tracking role evolution, cache invalidation, and audit compliance. Particularly important for security audits to track when role permissions or settings were modified. Critical for compliance with access control change tracking requirements. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type IamRoleAccount = {
  __typename?: 'IamRoleAccount';
  account?: Maybe<IamAccount>;
  /** Reference to the account in this account-role association */
  accountId: Scalars['ID']['output'];
  role?: Maybe<IamRole>;
  /** Reference to the role in this account-role association */
  roleId: Scalars['ID']['output'];
};

export type IamTag = {
  __typename?: 'IamTag';
  /** Timestamp when the tag was created. Automatically set on record insertion. Part of the audit trail for tracking tag lifecycle and usage patterns. Used for reporting on tag creation and organizational metadata evolution. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL indicates an active tag. When set, the tag is excluded from normal queries but preserved for audit trail and historical data integrity. Soft-deleted tags remain referenced in account.tags arrays until those accounts are updated. Used for maintaining data consistency while allowing tag cleanup. Tags can be recovered by setting this to NULL. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Unique identifier for the tag. UUID v4 format, generated automatically on creation. Used as primary key and for referencing this tag across the system. */
  id: Scalars['ID']['output'];
  /** The tag name or label (e.g., "VIP", "Beta-Tester", "EMEA-Region", "Finance-Department"). Limited to 64 characters for consistency with account.tags array elements. Should be descriptive and follow organizational naming conventions. Case-sensitive for precise matching. Recommended format: PascalCase or kebab-case for multi-word tags. Cannot be empty. Enforced as unique at database level to prevent duplicate tags and ensure consistent referencing across accounts. */
  name: Scalars['GraphQLString']['output'];
  /** Auto-incrementing sequential identifier for the tag. Used for internal ordering, efficient queries, and legacy system compatibility. Unlike the UUID "id", this provides a human-readable sequential number that maintains insertion order. Useful for pagination and sorting operations. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp of the last modification to this tag. Automatically updated on any field change (typically name changes). Used for tracking tag evolution and cache invalidation. Helps identify recently modified tags for synchronization and audit purposes. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type IamTenant = {
  __typename?: 'IamTenant';
  /** Many-to-many relationship defining which accounts (users/services) belong to this tenant. An account can be associated with multiple tenants, enabling cross-organizational access (e.g., consultants working with multiple clients, shared service accounts). A tenant typically has many accounts representing its users and service integrations. When accounts are added/removed from a tenant, the denormalizedTenantIds array in the account entity is automatically updated for query performance optimization. NULL or empty indicates a tenant with no assigned users (new or archived tenant). Critical for multi-tenancy data isolation and access control enforcement. */
  accounts?: Maybe<Array<Maybe<IamAccount>>>;
  /** Optional unique identifier code for the tenant, typically used for short references, URL slugs, or integration identifiers. Must be unique across all tenants when provided. Common formats: uppercase acronyms (e.g., "ACME"), lowercase slugs (e.g., "acme-corp"), or external system IDs. NULL indicates no code assigned. Useful for API integrations, subdomain generation, or customer-facing tenant identification without exposing UUIDs. Maximum 64 characters for flexibility with various coding schemes. */
  code?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp when the tenant was created. Automatically set on record creation. Part of the audit trail for tracking organizational onboarding and lifecycle. Used for tenant age calculations, subscription start dates, and compliance reporting. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL indicates an active tenant. When set, the tenant is hidden from normal queries but preserved for audit purposes, historical data integrity, and potential recovery. Deleted tenants cannot authenticate or be selected in tenant context switches, but their data remains accessible for administrative review and compliance audits. Accounts associated with deleted tenants retain the relationship for historical tracking. Used for compliance with data retention policies while maintaining multi-tenancy referential integrity. Consider data archival before deletion. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Unique identifier for the tenant. UUID v4 format, generated automatically on creation. Used as primary key for referencing this tenant across the system and in all tenant-scoped data queries. Critical for data isolation and multi-tenancy enforcement. */
  id: Scalars['ID']['output'];
  /** Indicates whether the tenant is currently active and allowed to access the system. Defaults to false (inactive) for controlled onboarding - tenants must be explicitly activated after setup, typically after subscription verification or configuration completion. Inactive tenants cannot authenticate or access any resources, effectively suspending the entire organization's access. Used for subscription management, payment enforcement, or temporary suspension scenarios. This is separate from soft-delete (deletedAt) - inactive tenants can be reactivated without data restoration. */
  isActive: Scalars['GraphQLBoolean']['output'];
  /** Optional JSON structure storing tenant branding logo information. Typically contains image metadata such as file paths, URLs, dimensions, or base64 data. Example structure: { "url": "/assets/logos/tenant-123.png", "width": 200, "height": 60 }. Used for white-labeling and customizing the UI per tenant. NULL indicates default system logo should be used. JSONB format allows flexible storage of various image metadata formats while supporting efficient querying in PostgreSQL. */
  logo?: Maybe<Scalars['JSON']['output']>;
  /** Optional JSON field for storing custom tenant metadata and configuration properties. Use for tenant-specific settings that don't warrant dedicated columns. Examples: subscription tier, feature flags, billing information, contact details, time zone preferences, localization settings, custom branding colors, or integration configuration. NULL indicates no custom metadata. No schema validation enforced - use carefully with application-level validation. JSONB format enables efficient querying and indexing of specific metadata keys in PostgreSQL. */
  meta?: Maybe<Scalars['JSON']['output']>;
  /** Display name of the tenant organization (e.g., "Acme Corporation", "Sales Department"). Required field used throughout the UI for identifying the tenant context. Should be meaningful and recognizable to users. Used in tenant selection interfaces, headers, and audit logs. Maximum 128 characters to accommodate full legal names or descriptive departmental identifiers. */
  name: Scalars['GraphQLString']['output'];
  parent?: Maybe<IamTenant>;
  /** Self-referential relationship to parent tenant, enabling hierarchical organizational structures. NULL indicates a root-level tenant with no parent. Non-null values create parent-child relationships for modeling company divisions, subsidiary organizations, or departmental hierarchies. Constraint avoided to prevent circular dependency issues during tenant creation and reorganization. Used for permission inheritance patterns and aggregated reporting across organizational hierarchies. */
  parentId?: Maybe<Scalars['ID']['output']>;
  /** Auto-incrementing sequential identifier for the tenant. Used for internal ordering, reporting, and legacy system compatibility. Unlike the UUID 'id', this provides a human-readable sequential number useful for tenant numbering schemes and administrative reference. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp of the last modification to this tenant. Automatically updated on any field change (name, code, logo, isActive, meta, or relationship changes). Used for tracking tenant evolution, cache invalidation, and audit compliance. Important for monitoring organizational changes and maintaining synchronization with external systems. Critical for compliance with organizational change tracking. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type IamTenantAccount = {
  __typename?: 'IamTenantAccount';
  account?: Maybe<IamAccount>;
  /** Reference to the account in this account-tenant association */
  accountId: Scalars['ID']['output'];
  tenant?: Maybe<IamTenant>;
  /** Reference to the tenant in this account-tenant association */
  tenantId: Scalars['ID']['output'];
};

export type IamUpdateAccountByIdInput = {
  clientId?: InputMaybe<Scalars['ID']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  email?: InputMaybe<Scalars['GraphQLString']['input']>;
  hasAddChildTenants?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  roleIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  scopes?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  tags?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  tenantIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  type?: InputMaybe<IamAccountTypeEnum>;
  user?: InputMaybe<IamUpdateUserByIdInput>;
  username?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type IamUpdateAccountsInput = {
  clientId?: InputMaybe<Scalars['ID']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  email?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  roleIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  scopes?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  tags?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  tenantIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  type?: InputMaybe<IamAccountTypeEnum>;
  user?: InputMaybe<IamUpdateUsersInput>;
  username?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type IamUpdateBoundedContextByIdInput = {
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  root?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type IamUpdateBoundedContextsInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  root?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type IamUpdatePermissionByIdInput = {
  boundedContextId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  roleIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type IamUpdatePermissionRoleByIdInput = {
  permissionId: Scalars['ID']['input'];
  roleId: Scalars['ID']['input'];
};

export type IamUpdatePermissionsInput = {
  boundedContextId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  roleIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type IamUpdatePermissionsRolesInput = {
  permissionId?: InputMaybe<Scalars['ID']['input']>;
  roleId?: InputMaybe<Scalars['ID']['input']>;
};

export type IamUpdateRoleAccountByIdInput = {
  accountId: Scalars['ID']['input'];
  roleId: Scalars['ID']['input'];
};

export type IamUpdateRoleByIdInput = {
  accountIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  defaultRedirection?: InputMaybe<Scalars['GraphQLString']['input']>;
  hasHiddenVerticalNavigation?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  id: Scalars['ID']['input'];
  isMaster?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  permissionIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type IamUpdateRolesAccountsInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  roleId?: InputMaybe<Scalars['ID']['input']>;
};

export type IamUpdateRolesInput = {
  accountIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  defaultRedirection?: InputMaybe<Scalars['GraphQLString']['input']>;
  hasHiddenVerticalNavigation?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isMaster?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  permissionIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type IamUpdateTagByIdInput = {
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type IamUpdateTagsInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type IamUpdateTenantAccountByIdInput = {
  accountId: Scalars['ID']['input'];
  tenantId: Scalars['ID']['input'];
};

export type IamUpdateTenantByIdInput = {
  accountIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  logo?: InputMaybe<Scalars['JSON']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  parentId?: InputMaybe<Scalars['ID']['input']>;
};

export type IamUpdateTenantsAccountsInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
};

export type IamUpdateTenantsInput = {
  accountIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  logo?: InputMaybe<Scalars['JSON']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  parentId?: InputMaybe<Scalars['ID']['input']>;
};

export type IamUpdateUserByIdInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  avatar?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isTwoFactorAuthenticationEnabled?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  langId?: InputMaybe<Scalars['ID']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  mobile?: InputMaybe<Scalars['GraphQLString']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  password?: InputMaybe<Scalars['GraphQLString']['input']>;
  rememberToken?: InputMaybe<Scalars['GraphQLString']['input']>;
  surname?: InputMaybe<Scalars['GraphQLString']['input']>;
  twoFactorAuthenticationSecret?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type IamUpdateUsersInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  avatar?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isTwoFactorAuthenticationEnabled?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  langId?: InputMaybe<Scalars['ID']['input']>;
  meta?: InputMaybe<Scalars['JSON']['input']>;
  mobile?: InputMaybe<Scalars['GraphQLString']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  password?: InputMaybe<Scalars['GraphQLString']['input']>;
  rememberToken?: InputMaybe<Scalars['GraphQLString']['input']>;
  surname?: InputMaybe<Scalars['GraphQLString']['input']>;
  twoFactorAuthenticationSecret?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type IamUser = {
  __typename?: 'IamUser';
  account?: Maybe<IamAccount>;
  /** Reference to the associated account entity (one-to-one relationship). Each user must be linked to exactly one account, which handles authentication, authorization, and role assignments. The account contains type, email, username, and OAuth client information. This separation allows service accounts to exist without user profiles, while user accounts always have profile data. Must reference an existing active account. */
  accountId: Scalars['ID']['output'];
  /** URL or file path to the user's profile picture/avatar image. Maximum 255 characters for file path or URL. NULL indicates no avatar set (system should display default placeholder). Should reference secure storage (cloud storage bucket, CDN, or protected local path). For security, validate file type and size before storage. Used in UI headers, comments, and user listings. Example formats: /storage/avatars/uuid.jpg or https://cdn.example.com/avatars/uuid.png. */
  avatar?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp when the user profile was created. Automatically set on record insertion. Part of audit trail for compliance and user lifecycle tracking. Used for reporting on user registration patterns and account age calculations. Important for GDPR data retention policies and user activity analysis. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp for user accounts. NULL indicates an active user. When set, the user is excluded from normal queries but preserved for audit trail, legal compliance, and data retention policies. Soft-deleted users cannot authenticate or be assigned to new resources. Used for GDPR "right to be forgotten" compliance while maintaining referential integrity for historical records (orders, audit logs, etc.). Consider anonymization of PII data (name, email, mobile) after soft delete for privacy compliance. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Unique identifier for the user. UUID v4 format, generated automatically on creation. Used as primary key for referencing this user across the system. */
  id: Scalars['ID']['output'];
  /** Indicates whether two-factor authentication (2FA/MFA) is enabled for this user. When true, login requires both password AND time-based one-time password (TOTP) from authenticator app. Defaults to false (2FA disabled) - users must explicitly enable and configure 2FA. When enabled, twoFactorAuthenticationSecret must be set. Enhances account security by requiring a second authentication factor. Cannot be disabled without proper identity verification to prevent account takeover. */
  isTwoFactorAuthenticationEnabled: Scalars['GraphQLBoolean']['output'];
  /** Reference to the user's preferred language/locale for UI and communications. Links to common/lang module for internationalization (i18n) support. NULL indicates system default language should be used. When set, all emails, notifications, and UI elements should be rendered in this language. Example: links to 'en-US', 'es-ES', 'fr-FR' language records. Used by frontend for locale selection and backend for localized email templates. */
  langId?: Maybe<Scalars['ID']['output']>;
  /** Optional JSONB field for storing custom user metadata and preferences. Use for application-specific data that doesn't warrant dedicated columns. Common uses: UI preferences (theme, layout), notification settings, onboarding status, feature flags, custom profile fields, integration metadata. NULL indicates no custom metadata. Uses JSONB (PostgreSQL) for efficient querying and indexing. No schema validation - structure determined by application. Example: {"theme": "dark", "emailNotifications": true, "onboardingComplete": true} Avoid storing sensitive data here - use dedicated encrypted fields instead. */
  meta?: Maybe<Scalars['JSON']['output']>;
  /** User's mobile phone number in international format. Optional field (NULL allowed). Maximum 64 characters to accommodate international numbers with country codes and extensions. Should be stored in E.164 format when possible (e.g., +14155552671) for consistency. Used for SMS notifications, 2FA via SMS, and emergency contact. NULL indicates no mobile number provided. Consider GDPR implications for storage. */
  mobile?: Maybe<Scalars['GraphQLString']['output']>;
  /** User's first name or given name. Required field for all user accounts. Used in UI displays, email communications, and audit logs. Maximum 128 characters to accommodate international names with special characters. Should be stored as provided by the user without normalization to respect cultural naming conventions. This is separate from the account username used for authentication. */
  name: Scalars['GraphQLString']['output'];
  /** Hashed password for user authentication. NEVER stored in plain text. Aurora automatically applies bcrypt hashing with salt (work factor 10-12). Maximum 255 characters to accommodate hashed output (bcrypt produces 60 chars, but allows room for future algorithm changes). Required field - users must set password on creation. Updated through secure password change flows with current password verification. Used in authentication middleware for login validation. Password reset flows bypass this through token-based validation (see rememberToken). Minimum requirements enforced at application layer: 8+ characters, complexity rules. Always masked to `undefined` by `@Format` on read — declared nullable here to tolerate that. */
  password?: Maybe<Scalars['GraphQLString']['output']>;
  /** Secure token for "remember me" functionality and password reset workflows. NULL when not in use. Generated as cryptographically secure random string (recommended: 64+ characters, URL-safe). Used for two purposes: 1) Password reset: Temporary token sent via email, single-use, expires after 15-60 minutes. Invalidated after use or password change.2) Remember me: Long-lived token stored in browser cookie for auto-login, expires after 30-90 days of inactivity.Should be hashed before storage for security. Regenerated on each use or invalidated on security events (password change, logout from all devices). NEVER expose in logs or error messages. Always masked to `undefined` by `@Format` on read — declared nullable here to tolerate that. */
  rememberToken?: Maybe<Scalars['GraphQLString']['output']>;
  /** Auto-incrementing sequential identifier for the user. Used for internal ordering, optimized queries, and legacy system compatibility. Unlike the UUID 'id', this provides a human-readable sequential number. */
  rowId: Scalars['GraphQLInt']['output'];
  /** User's last name or family name. Optional field (NULL allowed) as some cultures may not use surnames. Maximum 255 characters to accommodate compound or hyphenated surnames. Used together with 'name' for full name display and formal communications. NULL indicates no surname provided or applicable. */
  surname?: Maybe<Scalars['GraphQLString']['output']>;
  /** Base32-encoded secret key for TOTP (Time-based One-Time Password) generation. Up to 32 characters in Base32 alphabet (A-Z, 2-7) per RFC 4648 and RFC 6238. Longer secrets (160+ bits) provide stronger security against brute-force attacks. NULL when 2FA is disabled. Generated during 2FA setup and shared with user via QR code for authenticator app (Google Authenticator, Authy, etc.). MUST be stored encrypted at rest for security. Used by authentication service to validate TOTP codes during login. Should NEVER be exposed in APIs or logs. If compromised, must be regenerated through 2FA reset flow. Paired with isTwoFactorAuthenticationEnabled. Always masked to `undefined` by `@Format` on read — declared nullable here to tolerate that. */
  twoFactorAuthenticationSecret?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp of the last modification to this user profile. Automatically updated on any field change. Used for tracking profile changes, cache invalidation, and security audits. Important for detecting suspicious account modifications and compliance with data change tracking requirements. Critical for audit logs when combined with hasAuditing=true for tracking who made changes. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type NorthwindCreateShipmentInput = {
  attemptNumber: Scalars['GraphQLInt']['input'];
  executedAt: Scalars['GraphQLISODateTime']['input'];
  id: Scalars['ID']['input'];
  payload?: InputMaybe<Scalars['JSON']['input']>;
  response?: InputMaybe<Scalars['GraphQLString']['input']>;
  status: NorthwindShipmentStatusEnum;
};

export type NorthwindShipment = {
  __typename?: 'NorthwindShipment';
  /** Ordinal number of this attempt within the scheduled run (1, 2, or 3). The sync policyallows up to 3 attempts with a 15-minute gap between each. Knowing the attempt numberlets operations staff determine whether a FAIL was a transient issue (attempt 1) or apersistent failure (attempt 3), and correlate multiple Shipment records to the samescheduled trigger. */
  attemptNumber: Scalars['GraphQLInt']['output'];
  /** Timestamp when the Shipment record was inserted into the database. Automatically seton creation. Part of the Aurora standard audit trail; distinct from executedAt (whichis the sync start time set by the cron service, not the DB insertion time). */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft-delete timestamp. NULL indicates an active record. When set, the record isexcluded from normal queries but preserved for audit trail and historical integrity.Shipment records are operational logs and should rarely be deleted; this field supportsthe Aurora soft-delete pattern for data-lifecycle compliance if needed. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp at which the synchronization attempt was executed (start time). Indexed toallow efficient filtering of the dashboard by date range. Stored as UTC; the frontendconverts to local time for display. Used together with attemptNumber to identify allattempts within a single scheduled run. */
  executedAt: Scalars['GraphQLISODateTime']['output'];
  /** Unique identifier for the shipment record. UUID v4 format, generated automatically oncreation. Used as primary key and for querying the detail of a specific sync attempt. */
  id: Scalars['ID']['output'];
  /** JSON body sent to the Northwind API in this attempt. Stored for forensic debugging: if aFAIL occurs, operations staff can inspect the exact data that was pushed withoutre-running the sync. NULL when the failure happened before the push step (e.g., duringSAP pull or transformation), meaning no payload was ever sent. */
  payload?: Maybe<Scalars['JSON']['output']>;
  /** Raw response body received from the Northwind API (or the error message when no HTTPresponse was available). Stored as text because the upstream API response format maychange over time and we want to preserve the exact string for debugging. NULL on apre-push failure or when the API returned an empty body. */
  response?: Maybe<Scalars['GraphQLString']['output']>;
  /** Auto-incrementing sequential identifier. Provides a human-readable insertion-ordernumber useful for pagination and correlating log lines with records during incidentinvestigation. Required by Aurora aggregate conventions. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Final outcome of the synchronization attempt. SUCCESS means the payload was acceptedby the Northwind API. FAIL means the attempt did not complete successfully (network error,upstream rejection, or unhandled exception). Indexed to support filtering the dashboardby outcome, which is the primary triage dimension for operations staff. */
  status: NorthwindShipmentStatusEnum;
  /** Timestamp of the last modification to this Shipment record. Automatically updated onany field change. In normal operation Shipment records are write-once, so this willequal createdAt. Present for Aurora standard compliance and soft-delete mechanics. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export enum NorthwindShipmentStatusEnum {
  FAIL = 'FAIL',
  SUCCESS = 'SUCCESS'
}

export type NorthwindUpdateShipmentByIdInput = {
  attemptNumber?: InputMaybe<Scalars['GraphQLInt']['input']>;
  executedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  payload?: InputMaybe<Scalars['JSON']['input']>;
  response?: InputMaybe<Scalars['GraphQLString']['input']>;
  status?: InputMaybe<NorthwindShipmentStatusEnum>;
};

export type NorthwindUpdateShipmentsInput = {
  attemptNumber?: InputMaybe<Scalars['GraphQLInt']['input']>;
  executedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  payload?: InputMaybe<Scalars['JSON']['input']>;
  response?: InputMaybe<Scalars['GraphQLString']['input']>;
  status?: InputMaybe<NorthwindShipmentStatusEnum>;
};

export type Mutation = {
  __typename?: 'Mutation';
  businessPartnerPortalCreateBusinessPartner?: Maybe<BusinessPartnerPortalBusinessPartner>;
  businessPartnerPortalCreateLegalEntity?: Maybe<BusinessPartnerPortalLegalEntity>;
  businessPartnerPortalCreateOperationType?: Maybe<BusinessPartnerPortalOperationType>;
  businessPartnerPortalCreatePartnerContact?: Maybe<BusinessPartnerPortalPartnerContact>;
  businessPartnerPortalCreatePartnerContactTenant: Scalars['Boolean']['output'];
  businessPartnerPortalCreatePaymentCollectionMode?: Maybe<BusinessPartnerPortalPaymentCollectionMode>;
  businessPartnerPortalCreatePaymentMode?: Maybe<BusinessPartnerPortalPaymentMode>;
  businessPartnerPortalCreatePurchaseInvoiceHeader?: Maybe<BusinessPartnerPortalPurchaseInvoiceHeader>;
  businessPartnerPortalCreatePurchaseInvoicePosition?: Maybe<BusinessPartnerPortalPurchaseInvoicePosition>;
  businessPartnerPortalCreateSalesInvoiceHeader?: Maybe<BusinessPartnerPortalSalesInvoiceHeader>;
  businessPartnerPortalCreateSalesInvoicePosition?: Maybe<BusinessPartnerPortalSalesInvoicePosition>;
  businessPartnerPortalCreateSupplierDocument?: Maybe<BusinessPartnerPortalSupplierDocument>;
  businessPartnerPortalCreateSupplierDocumentTenant: Scalars['Boolean']['output'];
  businessPartnerPortalDeleteBusinessPartnerById?: Maybe<BusinessPartnerPortalBusinessPartner>;
  businessPartnerPortalDeleteByIdPartnerContactTenant: Scalars['Boolean']['output'];
  businessPartnerPortalDeleteByIdSupplierDocumentTenant: Scalars['Boolean']['output'];
  businessPartnerPortalDeleteLegalEntityById?: Maybe<BusinessPartnerPortalLegalEntity>;
  businessPartnerPortalDeleteOperationTypeById?: Maybe<BusinessPartnerPortalOperationType>;
  businessPartnerPortalDeleteOperationTypes: Array<Maybe<BusinessPartnerPortalOperationType>>;
  businessPartnerPortalDeletePartnerContactById?: Maybe<BusinessPartnerPortalPartnerContact>;
  businessPartnerPortalDeletePaymentCollectionModeById?: Maybe<BusinessPartnerPortalPaymentCollectionMode>;
  businessPartnerPortalDeletePaymentModeById?: Maybe<BusinessPartnerPortalPaymentMode>;
  businessPartnerPortalDeletePurchaseInvoiceHeaderById?: Maybe<BusinessPartnerPortalPurchaseInvoiceHeader>;
  businessPartnerPortalDeletePurchaseInvoicePositionById?: Maybe<BusinessPartnerPortalPurchaseInvoicePosition>;
  businessPartnerPortalDeleteSalesInvoiceHeaderById?: Maybe<BusinessPartnerPortalSalesInvoiceHeader>;
  businessPartnerPortalDeleteSalesInvoicePositionById?: Maybe<BusinessPartnerPortalSalesInvoicePosition>;
  businessPartnerPortalDeleteSupplierDocumentById?: Maybe<BusinessPartnerPortalSupplierDocument>;
  businessPartnerPortalRecoverSupplierDocument: Scalars['Boolean']['output'];
  businessPartnerPortalRejectSupplierDocument: Scalars['Boolean']['output'];
  businessPartnerPortalUpdateBusinessPartnerById?: Maybe<BusinessPartnerPortalBusinessPartner>;
  businessPartnerPortalUpdateByIdPartnerContactTenant: Scalars['Boolean']['output'];
  businessPartnerPortalUpdateLegalEntityById?: Maybe<BusinessPartnerPortalLegalEntity>;
  businessPartnerPortalUpdateOperationTypeById?: Maybe<BusinessPartnerPortalOperationType>;
  businessPartnerPortalUpdateOperationTypes: Array<Maybe<BusinessPartnerPortalOperationType>>;
  businessPartnerPortalUpdatePartnerContactById?: Maybe<BusinessPartnerPortalPartnerContact>;
  businessPartnerPortalUpdatePartnerContacts: Array<Maybe<BusinessPartnerPortalPartnerContact>>;
  businessPartnerPortalUpdatePaymentCollectionModeById?: Maybe<BusinessPartnerPortalPaymentCollectionMode>;
  businessPartnerPortalUpdatePaymentModeById?: Maybe<BusinessPartnerPortalPaymentMode>;
  businessPartnerPortalUpdatePurchaseInvoiceHeaderById?: Maybe<BusinessPartnerPortalPurchaseInvoiceHeader>;
  businessPartnerPortalUpdatePurchaseInvoicePositionById?: Maybe<BusinessPartnerPortalPurchaseInvoicePosition>;
  businessPartnerPortalUpdateSalesInvoiceHeaderById?: Maybe<BusinessPartnerPortalSalesInvoiceHeader>;
  businessPartnerPortalUpdateSalesInvoicePositionById?: Maybe<BusinessPartnerPortalSalesInvoicePosition>;
  businessPartnerPortalUpdateSupplierDocumentById?: Maybe<BusinessPartnerPortalSupplierDocument>;
  businessPartnerPortalUploadFilesSupplierDocument?: Maybe<BusinessPartnerPortalSupplierDocument>;
  businessPartnerPortalUploadFilesSupplierDocumentTenant?: Maybe<BusinessPartnerPortalSupplierDocument>;
  businessPartnerPortalValidateSupplierDocument: Scalars['Boolean']['output'];
  commonCreateAdministrativeAreaLevel1?: Maybe<CommonAdministrativeAreaLevel1>;
  commonCreateAdministrativeAreaLevel2?: Maybe<CommonAdministrativeAreaLevel2>;
  commonCreateAdministrativeAreaLevel3?: Maybe<CommonAdministrativeAreaLevel3>;
  commonCreateAdministrativeAreasLevel1: Scalars['Boolean']['output'];
  commonCreateAdministrativeAreasLevel2: Scalars['Boolean']['output'];
  commonCreateAdministrativeAreasLevel3: Scalars['Boolean']['output'];
  commonCreateCountries: Scalars['Boolean']['output'];
  commonCreateCountry?: Maybe<CommonCountry>;
  commonCreateLang?: Maybe<CommonLang>;
  commonCreateLangs: Scalars['Boolean']['output'];
  commonDeleteAdministrativeAreaLevel1ById?: Maybe<CommonAdministrativeAreaLevel1>;
  commonDeleteAdministrativeAreaLevel2ById?: Maybe<CommonAdministrativeAreaLevel2>;
  commonDeleteAdministrativeAreaLevel3ById?: Maybe<CommonAdministrativeAreaLevel3>;
  commonDeleteCountries: Array<Maybe<CommonCountry>>;
  commonDeleteCountryById?: Maybe<CommonCountry>;
  commonDeleteLangById?: Maybe<CommonLang>;
  commonUpdateAdministrativeAreaLevel1ById?: Maybe<CommonAdministrativeAreaLevel1>;
  commonUpdateAdministrativeAreaLevel2ById?: Maybe<CommonAdministrativeAreaLevel2>;
  commonUpdateAdministrativeAreaLevel3ById?: Maybe<CommonAdministrativeAreaLevel3>;
  commonUpdateCountries: Array<Maybe<CommonCountry>>;
  commonUpdateCountryById?: Maybe<CommonCountry>;
  commonUpdateLangById?: Maybe<CommonLang>;
  dashboardSaveMyLayoutLayout: Scalars['Boolean']['output'];
  fixtureCreateCustomFieldChild?: Maybe<FixtureCustomFieldChild>;
  fixtureCreateCustomFieldChildren: Scalars['Boolean']['output'];
  fixtureCreateCustomFieldParent?: Maybe<FixtureCustomFieldParent>;
  fixtureCreateCustomFieldParents: Scalars['Boolean']['output'];
  fixtureDeleteCustomFieldChildById?: Maybe<FixtureCustomFieldChild>;
  fixtureDeleteCustomFieldChildren: Array<Maybe<FixtureCustomFieldChild>>;
  fixtureDeleteCustomFieldParentById?: Maybe<FixtureCustomFieldParent>;
  fixtureDeleteCustomFieldParents: Array<Maybe<FixtureCustomFieldParent>>;
  fixtureUpdateCustomFieldChildById?: Maybe<FixtureCustomFieldChild>;
  fixtureUpdateCustomFieldChildren: Array<Maybe<FixtureCustomFieldChild>>;
  fixtureUpdateCustomFieldParentById?: Maybe<FixtureCustomFieldParent>;
  fixtureUpdateCustomFieldParents: Array<Maybe<FixtureCustomFieldParent>>;
  fixtureUpsertCustomFieldChild?: Maybe<FixtureCustomFieldChild>;
  hubCreateApp?: Maybe<HubApp>;
  hubCreateAppAccount?: Maybe<HubAppAccount>;
  hubCreateAppsAccounts: Scalars['Boolean']['output'];
  hubDeleteAppAccountById?: Maybe<HubAppAccount>;
  hubDeleteAppById?: Maybe<HubApp>;
  hubDeleteAppsAccounts: Array<Maybe<HubAppAccount>>;
  hubSaveMyLaunchpadLayoutApp: Scalars['GraphQLBoolean']['output'];
  hubToggleFavoriteApp: HubToggleFavoriteResult;
  hubUpdateAppAccountById?: Maybe<HubAppAccount>;
  hubUpdateAppById?: Maybe<HubApp>;
  iamCreateAccount?: Maybe<IamAccount>;
  iamCreateBoundedContext?: Maybe<IamBoundedContext>;
  iamCreateBoundedContexts: Scalars['Boolean']['output'];
  iamCreatePermission?: Maybe<IamPermission>;
  iamCreatePermissionRole?: Maybe<IamPermissionRole>;
  iamCreatePermissions: Scalars['Boolean']['output'];
  iamCreatePermissionsRoles: Scalars['Boolean']['output'];
  iamCreateRole?: Maybe<IamRole>;
  iamCreateRoleAccount?: Maybe<IamRoleAccount>;
  iamCreateRoles: Scalars['Boolean']['output'];
  iamCreateRolesAccounts: Scalars['Boolean']['output'];
  iamCreateTag?: Maybe<IamTag>;
  iamCreateTenant?: Maybe<IamTenant>;
  iamCreateTenantAccount?: Maybe<IamTenantAccount>;
  iamCreateTenants: Scalars['Boolean']['output'];
  iamCreateTenantsAccounts: Scalars['Boolean']['output'];
  iamDeleteAccountById?: Maybe<IamAccount>;
  iamDeleteAccounts: Array<Maybe<IamAccount>>;
  iamDeleteBoundedContextById?: Maybe<IamBoundedContext>;
  iamDeleteBoundedContexts: Array<Maybe<IamBoundedContext>>;
  iamDeletePermissionById?: Maybe<IamPermission>;
  iamDeletePermissionRoleById?: Maybe<IamPermissionRole>;
  iamDeletePermissions: Array<Maybe<IamPermission>>;
  iamDeletePermissionsRoles: Array<Maybe<IamPermissionRole>>;
  iamDeleteRoleAccountById?: Maybe<IamRoleAccount>;
  iamDeleteRoleById?: Maybe<IamRole>;
  iamDeleteRoles: Array<Maybe<IamRole>>;
  iamDeleteRolesAccounts: Array<Maybe<IamRoleAccount>>;
  iamDeleteTagById?: Maybe<IamTag>;
  iamDeleteTenantAccountById?: Maybe<IamTenantAccount>;
  iamDeleteTenantById?: Maybe<IamTenant>;
  iamDeleteTenants: Array<Maybe<IamTenant>>;
  iamDeleteTenantsAccounts: Array<Maybe<IamTenantAccount>>;
  iamDeleteUserById?: Maybe<IamUser>;
  iamDeleteUsers: Array<Maybe<IamUser>>;
  iamForgotPasswordUser: Scalars['Boolean']['output'];
  iamInheritPermissionsRoleRole: Scalars['Boolean']['output'];
  iamResetPasswordUser: Scalars['Boolean']['output'];
  iamUpdateAccountById?: Maybe<IamAccount>;
  iamUpdateAccounts: Array<Maybe<IamAccount>>;
  iamUpdateBoundedContextById?: Maybe<IamBoundedContext>;
  iamUpdateBoundedContexts: Array<Maybe<IamBoundedContext>>;
  iamUpdateMeAccount: Scalars['Boolean']['output'];
  iamUpdatePermissionById?: Maybe<IamPermission>;
  iamUpdatePermissionRoleById?: Maybe<IamPermissionRole>;
  iamUpdatePermissions: Array<Maybe<IamPermission>>;
  iamUpdatePermissionsRoles: Array<Maybe<IamPermissionRole>>;
  iamUpdateRoleAccountById?: Maybe<IamRoleAccount>;
  iamUpdateRoleById?: Maybe<IamRole>;
  iamUpdateRoles: Array<Maybe<IamRole>>;
  iamUpdateRolesAccounts: Array<Maybe<IamRoleAccount>>;
  iamUpdateTagById?: Maybe<IamTag>;
  iamUpdateTenantAccountById?: Maybe<IamTenantAccount>;
  iamUpdateTenantById?: Maybe<IamTenant>;
  iamUpdateTenants: Array<Maybe<IamTenant>>;
  iamUpdateTenantsAccounts: Array<Maybe<IamTenantAccount>>;
  iamUpdateUserById?: Maybe<IamUser>;
  iamUpdateUsers: Array<Maybe<IamUser>>;
  northwindCreateShipment?: Maybe<NorthwindShipment>;
  oAuthCreateApplication?: Maybe<OAuthApplication>;
  oAuthCreateApplicationClient?: Maybe<OAuthApplicationClient>;
  oAuthCreateApplicationsClients: Scalars['Boolean']['output'];
  oAuthCreateAuthorizationCode?: Maybe<OAuthAuthorizationCode>;
  oAuthCreateClient?: Maybe<OAuthClient>;
  /**
   * Issues a short-lived, non-renewable access token that acts as the target account, on behalf of
   * the JWT-authenticated caller. Guarded by `@Auth('oAuth.credential.impersonalize')`. Refuses
   * (403 Forbidden) impersonating a peer permission holder, chaining impersonations, or
   * self-impersonation; refuses (404/400) an unusable target. Delegates to the same composite
   * handler as `POST /api/o-auth/impersonate`.
   */
  oAuthCreateImpersonateToken: OAuthImpersonateTokens;
  oAuthCreateScope?: Maybe<OAuthScope>;
  /**
   * GraphQL twin of `POST /api/o-auth/token`. Delegates to the same Phase 2 handlers
   * (`OAuthCreateTokenPasswordService`, `OAuthCreateTokenRefreshService`,
   * `OAuthCreateTokenAuthorizationCodeService`). Supports PASSWORD, REFRESH_TOKEN, and
   * AUTHORIZATION_CODE grant types. External clients should prefer the REST endpoint with
   * HTTP Basic auth.
   */
  oAuthCreateToken: OAuthTokens;
  oAuthDeleteAccessTokenById?: Maybe<OAuthAccessToken>;
  oAuthDeleteApplicationById?: Maybe<OAuthApplication>;
  oAuthDeleteApplicationClientById?: Maybe<OAuthApplicationClient>;
  oAuthDeleteApplicationsClients: Array<Maybe<OAuthApplicationClient>>;
  oAuthDeleteAuthorizationCodeById?: Maybe<OAuthAuthorizationCode>;
  oAuthDeleteAuthorizationCodes: Array<Maybe<OAuthAuthorizationCode>>;
  oAuthDeleteClientById?: Maybe<OAuthClient>;
  oAuthDeleteRefreshTokenById?: Maybe<OAuthRefreshToken>;
  oAuthDeleteScopeById?: Maybe<OAuthScope>;
  /**
   * GraphQL twin of `POST /api/o-auth/revoke` (RFC 7009 token revocation). Delegates to
   * `OAuthRevokeTokenHandler`. Always returns `true` (idempotent, non-enumerable per RFC 7009
   * §2.2); raises `invalid_client` for an unauthenticated client and `invalid_request` for a
   * missing token. External clients should prefer the REST endpoint with HTTP Basic auth.
   */
  oAuthRevokeToken: Scalars['Boolean']['output'];
  oAuthUpdateApplicationById?: Maybe<OAuthApplication>;
  oAuthUpdateApplicationClientById?: Maybe<OAuthApplicationClient>;
  oAuthUpdateAuthorizationCodeById?: Maybe<OAuthAuthorizationCode>;
  oAuthUpdateClientById?: Maybe<OAuthClient>;
  oAuthUpdateScopeById?: Maybe<OAuthScope>;
  partnerCreatePartnerReplica?: Maybe<PartnerPartnerReplica>;
  partnerDeletePartnerReplicaById?: Maybe<PartnerPartnerReplica>;
  partnerDeletePartnerReplicas: Array<Maybe<PartnerPartnerReplica>>;
  partnerUpdatePartnerReplicaById?: Maybe<PartnerPartnerReplica>;
  partnerUpdatePartnerReplicas: Array<Maybe<PartnerPartnerReplica>>;
  partnerUpsertPartnerReplica?: Maybe<PartnerPartnerReplica>;
  productionPlanningCloseProductionOrderPosition: Scalars['Boolean']['output'];
  productionPlanningCreateAccountProductionOrderPosition?: Maybe<ProductionPlanningAccountProductionOrderPosition>;
  productionPlanningCreateAccountsProductionOrderPositions: Scalars['Boolean']['output'];
  productionPlanningCreateEquipment?: Maybe<ProductionPlanningEquipment>;
  productionPlanningCreateEquipmentFormat?: Maybe<ProductionPlanningEquipmentFormat>;
  productionPlanningCreateEquipmentProcess?: Maybe<ProductionPlanningEquipmentProcess>;
  productionPlanningCreateEquipmentsProcesses: Scalars['Boolean']['output'];
  productionPlanningCreateIssueType?: Maybe<ProductionPlanningIssueType>;
  productionPlanningCreateProcess?: Maybe<ProductionPlanningProcess>;
  productionPlanningCreateProcesses: Scalars['Boolean']['output'];
  productionPlanningCreateProduct?: Maybe<ProductionPlanningProduct>;
  productionPlanningCreateProductionCenter?: Maybe<ProductionPlanningProductionCenter>;
  productionPlanningCreateProductionOrderHeader?: Maybe<ProductionPlanningProductionOrderHeader>;
  productionPlanningCreateProductionOrderPosition?: Maybe<ProductionPlanningProductionOrderPosition>;
  productionPlanningCreateProductionOrderPositionEvent?: Maybe<ProductionPlanningProductionOrderPositionEvent>;
  productionPlanningCreateProductionOrderPositions: Scalars['Boolean']['output'];
  productionPlanningCreateRoom?: Maybe<ProductionPlanningRoom>;
  productionPlanningDeleteAccountProductionOrderPositionById?: Maybe<ProductionPlanningAccountProductionOrderPosition>;
  productionPlanningDeleteAccountsProductionOrderPositions: Array<Maybe<ProductionPlanningAccountProductionOrderPosition>>;
  productionPlanningDeleteEquipmentById?: Maybe<ProductionPlanningEquipment>;
  productionPlanningDeleteEquipmentFormatById?: Maybe<ProductionPlanningEquipmentFormat>;
  productionPlanningDeleteEquipmentProcessById?: Maybe<ProductionPlanningEquipmentProcess>;
  productionPlanningDeleteEquipmentsProcesses: Array<Maybe<ProductionPlanningEquipmentProcess>>;
  productionPlanningDeleteIssueTypeById?: Maybe<ProductionPlanningIssueType>;
  productionPlanningDeleteProcessById?: Maybe<ProductionPlanningProcess>;
  productionPlanningDeleteProductById?: Maybe<ProductionPlanningProduct>;
  productionPlanningDeleteProductionCenterById?: Maybe<ProductionPlanningProductionCenter>;
  productionPlanningDeleteProductionOrderHeaderById?: Maybe<ProductionPlanningProductionOrderHeader>;
  productionPlanningDeleteProductionOrderPositionById?: Maybe<ProductionPlanningProductionOrderPosition>;
  productionPlanningDeleteProductionOrderPositionEventById?: Maybe<ProductionPlanningProductionOrderPositionEvent>;
  productionPlanningDeleteRoomById?: Maybe<ProductionPlanningRoom>;
  productionPlanningFinishProductionProductionOrderPositionEvent: Scalars['Boolean']['output'];
  productionPlanningProvisionProductionOrderHeader: Scalars['Boolean']['output'];
  productionPlanningUpdateAccountProductionOrderPositionById?: Maybe<ProductionPlanningAccountProductionOrderPosition>;
  productionPlanningUpdateEquipmentById?: Maybe<ProductionPlanningEquipment>;
  productionPlanningUpdateEquipmentFormatById?: Maybe<ProductionPlanningEquipmentFormat>;
  productionPlanningUpdateEquipmentProcessById?: Maybe<ProductionPlanningEquipmentProcess>;
  productionPlanningUpdateIssueTypeById?: Maybe<ProductionPlanningIssueType>;
  productionPlanningUpdateProcessById?: Maybe<ProductionPlanningProcess>;
  productionPlanningUpdateProductById?: Maybe<ProductionPlanningProduct>;
  productionPlanningUpdateProductionCenterById?: Maybe<ProductionPlanningProductionCenter>;
  productionPlanningUpdateProductionOrderHeaderById?: Maybe<ProductionPlanningProductionOrderHeader>;
  productionPlanningUpdateProductionOrderPositionById?: Maybe<ProductionPlanningProductionOrderPosition>;
  productionPlanningUpdateProductionOrderPositionEventById?: Maybe<ProductionPlanningProductionOrderPositionEvent>;
  productionPlanningUpdateRoomById?: Maybe<ProductionPlanningRoom>;
  queueManagerAddJob: QueueManagerJobJson;
  queueManagerCleanQueue: Scalars['Boolean']['output'];
  queueManagerDuplicateJob: QueueManagerJobJson;
  queueManagerEmptyQueue: Scalars['Boolean']['output'];
  queueManagerObliterateQueue: Scalars['Boolean']['output'];
  queueManagerPauseQueue: Scalars['Boolean']['output'];
  queueManagerPromoteAllJobs: Scalars['Boolean']['output'];
  queueManagerPromoteJob: Scalars['Boolean']['output'];
  queueManagerResumeQueue: Scalars['Boolean']['output'];
  queueManagerRetryAllJobs: Scalars['Boolean']['output'];
  queueManagerRetryJob: Scalars['Boolean']['output'];
  queueManagerUpdateJobData: Scalars['Boolean']['output'];
  reportingCreateReport?: Maybe<ReportingReport>;
  reportingCreateReportCategory?: Maybe<ReportingReportCategory>;
  reportingCreateReportFavorite?: Maybe<ReportingReportFavorite>;
  reportingCreateReportsFavorites: Scalars['Boolean']['output'];
  reportingDeleteReportById?: Maybe<ReportingReport>;
  reportingDeleteReportCategories: Array<Maybe<ReportingReportCategory>>;
  reportingDeleteReportCategoryById?: Maybe<ReportingReportCategory>;
  reportingDeleteReportFavoriteById?: Maybe<ReportingReportFavorite>;
  reportingDeleteReports: Array<Maybe<ReportingReport>>;
  reportingDeleteReportsFavorites: Array<Maybe<ReportingReportFavorite>>;
  reportingExecuteReportReport: ReportingReportResult;
  reportingToggleReportFavoriteReport: Scalars['Boolean']['output'];
  reportingUpdateReportById?: Maybe<ReportingReport>;
  reportingUpdateReportCategories: Array<Maybe<ReportingReportCategory>>;
  reportingUpdateReportCategoryById?: Maybe<ReportingReportCategory>;
  reportingUpdateReportFavoriteById?: Maybe<ReportingReportFavorite>;
  reportingUpdateReports: Array<Maybe<ReportingReport>>;
  sapIntegrationCreateSapEventLog?: Maybe<SapIntegrationSapEventLog>;
  sapIntegrationCreateSapSyncError?: Maybe<SapIntegrationSapSyncError>;
  sapIntegrationCreateSapSyncState?: Maybe<SapIntegrationSapSyncState>;
  sapIntegrationDeleteSapEventLogById?: Maybe<SapIntegrationSapEventLog>;
  sapIntegrationDeleteSapEventLogs: Array<Maybe<SapIntegrationSapEventLog>>;
  sapIntegrationDeleteSapSyncErrorById?: Maybe<SapIntegrationSapSyncError>;
  sapIntegrationDeleteSapSyncErrors: Array<Maybe<SapIntegrationSapSyncError>>;
  sapIntegrationDeleteSapSyncStateById?: Maybe<SapIntegrationSapSyncState>;
  sapIntegrationDeleteSapSyncStates: Array<Maybe<SapIntegrationSapSyncState>>;
  sapIntegrationUpdateSapEventLogById?: Maybe<SapIntegrationSapEventLog>;
  sapIntegrationUpdateSapEventLogs: Array<Maybe<SapIntegrationSapEventLog>>;
  sapIntegrationUpdateSapSyncErrorById?: Maybe<SapIntegrationSapSyncError>;
  sapIntegrationUpdateSapSyncErrors: Array<Maybe<SapIntegrationSapSyncError>>;
  sapIntegrationUpdateSapSyncStateById?: Maybe<SapIntegrationSapSyncState>;
  sapIntegrationUpdateSapSyncStates: Array<Maybe<SapIntegrationSapSyncState>>;
  sapIntegrationUpsertSapEventLog?: Maybe<SapIntegrationSapEventLog>;
  sapIntegrationUpsertSapSyncError?: Maybe<SapIntegrationSapSyncError>;
  sapIntegrationUpsertSapSyncState?: Maybe<SapIntegrationSapSyncState>;
  storageAccountCopyFileManager?: Maybe<StorageAccountFileManagerFile>;
  storageAccountUploadFileFileManager?: Maybe<StorageAccountFileManagerFile>;
  storageAccountUploadFilesFileManager: Array<Maybe<StorageAccountFileManagerFile>>;
  toolsCheckScriptProcedure: Scalars['Boolean']['output'];
  toolsCreateCustomFieldDefinition?: Maybe<ToolsCustomFieldDefinition>;
  toolsCreateCustomFieldDefinitions: Scalars['Boolean']['output'];
  toolsCreateCustomFieldEntities: Scalars['Boolean']['output'];
  toolsCreateCustomFieldEntity?: Maybe<ToolsCustomFieldEntity>;
  toolsCreateCustomFieldGroup?: Maybe<ToolsCustomFieldGroup>;
  toolsCreateCustomFieldGroups: Scalars['Boolean']['output'];
  toolsCreateCustomFieldOption?: Maybe<ToolsCustomFieldOption>;
  toolsCreateCustomFieldOptions: Scalars['Boolean']['output'];
  toolsCreateKeyValue?: Maybe<ToolsKeyValue>;
  toolsCreateKeyValues: Scalars['Boolean']['output'];
  toolsDeleteCustomFieldDefinitionById?: Maybe<ToolsCustomFieldDefinition>;
  toolsDeleteCustomFieldDefinitions: Array<Maybe<ToolsCustomFieldDefinition>>;
  toolsDeleteCustomFieldEntities: Array<Maybe<ToolsCustomFieldEntity>>;
  toolsDeleteCustomFieldEntityById?: Maybe<ToolsCustomFieldEntity>;
  toolsDeleteCustomFieldGroupById?: Maybe<ToolsCustomFieldGroup>;
  toolsDeleteCustomFieldGroups: Array<Maybe<ToolsCustomFieldGroup>>;
  toolsDeleteCustomFieldOptionById?: Maybe<ToolsCustomFieldOption>;
  toolsDeleteCustomFieldOptions: Array<Maybe<ToolsCustomFieldOption>>;
  toolsDeleteKeyValueById?: Maybe<ToolsKeyValue>;
  toolsDeleteKeyValues: Array<Maybe<ToolsKeyValue>>;
  toolsDeleteMigrationById?: Maybe<ToolsMigration>;
  toolsDeleteMigrations: Array<Maybe<ToolsMigration>>;
  toolsDeleteProcedureById?: Maybe<ToolsProcedure>;
  toolsDeleteProcedures: Array<Maybe<ToolsProcedure>>;
  toolsDownScriptMigration: Scalars['Boolean']['output'];
  toolsDownScriptProcedure: Scalars['Boolean']['output'];
  toolsRunScriptsMigration: Scalars['Boolean']['output'];
  toolsRunScriptsProcedure: Scalars['Boolean']['output'];
  toolsUpScriptMigration: Scalars['Boolean']['output'];
  toolsUpScriptProcedure: Scalars['Boolean']['output'];
  toolsUpdateCustomFieldDefinitionById?: Maybe<ToolsCustomFieldDefinition>;
  toolsUpdateCustomFieldEntityById?: Maybe<ToolsCustomFieldEntity>;
  toolsUpdateCustomFieldGroupById?: Maybe<ToolsCustomFieldGroup>;
  toolsUpdateCustomFieldOptionById?: Maybe<ToolsCustomFieldOption>;
  toolsUpdateKeyValueById?: Maybe<ToolsKeyValue>;
  toolsUpdateMigrationById?: Maybe<ToolsMigration>;
  toolsUpdateMigrations: Array<Maybe<ToolsMigration>>;
  toolsUpdateProcedureById?: Maybe<ToolsProcedure>;
  toolsUpdateProcedures: Array<Maybe<ToolsProcedure>>;
};


export type MutationBusinessPartnerPortalCreateBusinessPartnerArgs = {
  payload: BusinessPartnerPortalCreateBusinessPartnerInput;
};


export type MutationBusinessPartnerPortalCreateLegalEntityArgs = {
  payload: BusinessPartnerPortalCreateLegalEntityInput;
};


export type MutationBusinessPartnerPortalCreateOperationTypeArgs = {
  payload: BusinessPartnerPortalCreateOperationTypeInput;
};


export type MutationBusinessPartnerPortalCreatePartnerContactArgs = {
  payload: BusinessPartnerPortalCreatePartnerContactInput;
};


export type MutationBusinessPartnerPortalCreatePartnerContactTenantArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: BusinessPartnerPortalUpdatePartnerContactByIdInput;
};


export type MutationBusinessPartnerPortalCreatePaymentCollectionModeArgs = {
  payload: BusinessPartnerPortalCreatePaymentCollectionModeInput;
};


export type MutationBusinessPartnerPortalCreatePaymentModeArgs = {
  payload: BusinessPartnerPortalCreatePaymentModeInput;
};


export type MutationBusinessPartnerPortalCreatePurchaseInvoiceHeaderArgs = {
  payload: BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput;
};


export type MutationBusinessPartnerPortalCreatePurchaseInvoicePositionArgs = {
  payload: BusinessPartnerPortalCreatePurchaseInvoicePositionInput;
};


export type MutationBusinessPartnerPortalCreateSalesInvoiceHeaderArgs = {
  payload: BusinessPartnerPortalCreateSalesInvoiceHeaderInput;
};


export type MutationBusinessPartnerPortalCreateSalesInvoicePositionArgs = {
  payload: BusinessPartnerPortalCreateSalesInvoicePositionInput;
};


export type MutationBusinessPartnerPortalCreateSupplierDocumentArgs = {
  payload: BusinessPartnerPortalCreateSupplierDocumentInput;
};


export type MutationBusinessPartnerPortalCreateSupplierDocumentTenantArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput;
};


export type MutationBusinessPartnerPortalDeleteBusinessPartnerByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationBusinessPartnerPortalDeleteByIdPartnerContactTenantArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: BusinessPartnerPortalUpdatePartnerContactByIdInput;
};


export type MutationBusinessPartnerPortalDeleteByIdSupplierDocumentTenantArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput;
};


export type MutationBusinessPartnerPortalDeleteLegalEntityByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationBusinessPartnerPortalDeleteOperationTypeByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationBusinessPartnerPortalDeleteOperationTypesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationBusinessPartnerPortalDeletePartnerContactByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationBusinessPartnerPortalDeletePaymentCollectionModeByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationBusinessPartnerPortalDeletePaymentModeByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationBusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationBusinessPartnerPortalDeletePurchaseInvoicePositionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationBusinessPartnerPortalDeleteSalesInvoiceHeaderByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationBusinessPartnerPortalDeleteSalesInvoicePositionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationBusinessPartnerPortalDeleteSupplierDocumentByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationBusinessPartnerPortalRecoverSupplierDocumentArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput;
};


export type MutationBusinessPartnerPortalRejectSupplierDocumentArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput;
};


export type MutationBusinessPartnerPortalUpdateBusinessPartnerByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: BusinessPartnerPortalUpdateBusinessPartnerByIdInput;
};


export type MutationBusinessPartnerPortalUpdateByIdPartnerContactTenantArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: BusinessPartnerPortalUpdatePartnerContactByIdInput;
};


export type MutationBusinessPartnerPortalUpdateLegalEntityByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: BusinessPartnerPortalUpdateLegalEntityByIdInput;
};


export type MutationBusinessPartnerPortalUpdateOperationTypeByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: BusinessPartnerPortalUpdateOperationTypeByIdInput;
};


export type MutationBusinessPartnerPortalUpdateOperationTypesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: BusinessPartnerPortalUpdateOperationTypesInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationBusinessPartnerPortalUpdatePartnerContactByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: BusinessPartnerPortalUpdatePartnerContactByIdInput;
};


export type MutationBusinessPartnerPortalUpdatePartnerContactsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: BusinessPartnerPortalUpdatePartnerContactsInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationBusinessPartnerPortalUpdatePaymentCollectionModeByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: BusinessPartnerPortalUpdatePaymentCollectionModeByIdInput;
};


export type MutationBusinessPartnerPortalUpdatePaymentModeByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: BusinessPartnerPortalUpdatePaymentModeByIdInput;
};


export type MutationBusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput;
};


export type MutationBusinessPartnerPortalUpdatePurchaseInvoicePositionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdInput;
};


export type MutationBusinessPartnerPortalUpdateSalesInvoiceHeaderByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdInput;
};


export type MutationBusinessPartnerPortalUpdateSalesInvoicePositionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: BusinessPartnerPortalUpdateSalesInvoicePositionByIdInput;
};


export type MutationBusinessPartnerPortalUpdateSupplierDocumentByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput;
};


export type MutationBusinessPartnerPortalUploadFilesSupplierDocumentArgs = {
  payload: BusinessPartnerPortalUploadFilesSupplierDocumentInput;
};


export type MutationBusinessPartnerPortalUploadFilesSupplierDocumentTenantArgs = {
  payload: BusinessPartnerPortalUploadFilesSupplierDocumentTenantInput;
};


export type MutationBusinessPartnerPortalValidateSupplierDocumentArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput;
};


export type MutationCommonCreateAdministrativeAreaLevel1Args = {
  payload: CommonCreateAdministrativeAreaLevel1Input;
};


export type MutationCommonCreateAdministrativeAreaLevel2Args = {
  payload: CommonCreateAdministrativeAreaLevel2Input;
};


export type MutationCommonCreateAdministrativeAreaLevel3Args = {
  payload: CommonCreateAdministrativeAreaLevel3Input;
};


export type MutationCommonCreateAdministrativeAreasLevel1Args = {
  payload: Array<InputMaybe<CommonCreateAdministrativeAreaLevel1Input>>;
};


export type MutationCommonCreateAdministrativeAreasLevel2Args = {
  payload: Array<InputMaybe<CommonCreateAdministrativeAreaLevel2Input>>;
};


export type MutationCommonCreateAdministrativeAreasLevel3Args = {
  payload: Array<InputMaybe<CommonCreateAdministrativeAreaLevel3Input>>;
};


export type MutationCommonCreateCountriesArgs = {
  payload: Array<InputMaybe<CommonCreateCountryInput>>;
};


export type MutationCommonCreateCountryArgs = {
  payload: CommonCreateCountryInput;
};


export type MutationCommonCreateLangArgs = {
  payload: CommonCreateLangInput;
};


export type MutationCommonCreateLangsArgs = {
  payload: Array<InputMaybe<CommonCreateLangInput>>;
};


export type MutationCommonDeleteAdministrativeAreaLevel1ByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationCommonDeleteAdministrativeAreaLevel2ByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationCommonDeleteAdministrativeAreaLevel3ByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationCommonDeleteCountriesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationCommonDeleteCountryByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationCommonDeleteLangByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationCommonUpdateAdministrativeAreaLevel1ByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: CommonUpdateAdministrativeAreaLevel1ByIdInput;
};


export type MutationCommonUpdateAdministrativeAreaLevel2ByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: CommonUpdateAdministrativeAreaLevel2ByIdInput;
};


export type MutationCommonUpdateAdministrativeAreaLevel3ByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: CommonUpdateAdministrativeAreaLevel3ByIdInput;
};


export type MutationCommonUpdateCountriesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: CommonUpdateCountriesInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationCommonUpdateCountryByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: CommonUpdateCountryByIdInput;
};


export type MutationCommonUpdateLangByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: CommonUpdateLangByIdInput;
};


export type MutationDashboardSaveMyLayoutLayoutArgs = {
  payload: DashboardSaveMyLayoutInput;
};


export type MutationFixtureCreateCustomFieldChildArgs = {
  payload: FixtureCreateCustomFieldChildInput;
};


export type MutationFixtureCreateCustomFieldChildrenArgs = {
  payload: Array<InputMaybe<FixtureCreateCustomFieldChildInput>>;
};


export type MutationFixtureCreateCustomFieldParentArgs = {
  payload: FixtureCreateCustomFieldParentInput;
};


export type MutationFixtureCreateCustomFieldParentsArgs = {
  payload: Array<InputMaybe<FixtureCreateCustomFieldParentInput>>;
};


export type MutationFixtureDeleteCustomFieldChildByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationFixtureDeleteCustomFieldChildrenArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationFixtureDeleteCustomFieldParentByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationFixtureDeleteCustomFieldParentsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationFixtureUpdateCustomFieldChildByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: FixtureUpdateCustomFieldChildByIdInput;
};


export type MutationFixtureUpdateCustomFieldChildrenArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: FixtureUpdateCustomFieldChildrenInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationFixtureUpdateCustomFieldParentByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: FixtureUpdateCustomFieldParentByIdInput;
};


export type MutationFixtureUpdateCustomFieldParentsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: FixtureUpdateCustomFieldParentsInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationFixtureUpsertCustomFieldChildArgs = {
  payload: FixtureUpdateCustomFieldChildByIdInput;
};


export type MutationHubCreateAppArgs = {
  payload: HubCreateAppInput;
};


export type MutationHubCreateAppAccountArgs = {
  payload: HubCreateAppAccountInput;
};


export type MutationHubCreateAppsAccountsArgs = {
  payload: Array<InputMaybe<HubCreateAppAccountInput>>;
};


export type MutationHubDeleteAppAccountByIdArgs = {
  accountId: Scalars['ID']['input'];
  appId: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
};


export type MutationHubDeleteAppByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationHubDeleteAppsAccountsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationHubSaveMyLaunchpadLayoutAppArgs = {
  payload: HubSaveMyLaunchpadLayoutInput;
};


export type MutationHubToggleFavoriteAppArgs = {
  payload: HubToggleFavoriteAppInput;
};


export type MutationHubUpdateAppAccountByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: HubUpdateAppAccountByIdInput;
};


export type MutationHubUpdateAppByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: HubUpdateAppByIdInput;
};


export type MutationIamCreateAccountArgs = {
  payload: IamCreateAccountInput;
};


export type MutationIamCreateBoundedContextArgs = {
  payload: IamCreateBoundedContextInput;
};


export type MutationIamCreateBoundedContextsArgs = {
  payload: Array<InputMaybe<IamCreateBoundedContextInput>>;
};


export type MutationIamCreatePermissionArgs = {
  payload: IamCreatePermissionInput;
};


export type MutationIamCreatePermissionRoleArgs = {
  payload: IamCreatePermissionRoleInput;
};


export type MutationIamCreatePermissionsArgs = {
  payload: Array<InputMaybe<IamCreatePermissionInput>>;
};


export type MutationIamCreatePermissionsRolesArgs = {
  payload: Array<InputMaybe<IamCreatePermissionRoleInput>>;
};


export type MutationIamCreateRoleArgs = {
  payload: IamCreateRoleInput;
};


export type MutationIamCreateRoleAccountArgs = {
  payload: IamCreateRoleAccountInput;
};


export type MutationIamCreateRolesArgs = {
  payload: Array<InputMaybe<IamCreateRoleInput>>;
};


export type MutationIamCreateRolesAccountsArgs = {
  payload: Array<InputMaybe<IamCreateRoleAccountInput>>;
};


export type MutationIamCreateTagArgs = {
  payload: IamCreateTagInput;
};


export type MutationIamCreateTenantArgs = {
  payload: IamCreateTenantInput;
};


export type MutationIamCreateTenantAccountArgs = {
  payload: IamCreateTenantAccountInput;
};


export type MutationIamCreateTenantsArgs = {
  payload: Array<InputMaybe<IamCreateTenantInput>>;
};


export type MutationIamCreateTenantsAccountsArgs = {
  payload: Array<InputMaybe<IamCreateTenantAccountInput>>;
};


export type MutationIamDeleteAccountByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationIamDeleteAccountsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationIamDeleteBoundedContextByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationIamDeleteBoundedContextsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationIamDeletePermissionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationIamDeletePermissionRoleByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  permissionId: Scalars['ID']['input'];
  roleId: Scalars['ID']['input'];
};


export type MutationIamDeletePermissionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationIamDeletePermissionsRolesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationIamDeleteRoleAccountByIdArgs = {
  accountId: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
  roleId: Scalars['ID']['input'];
};


export type MutationIamDeleteRoleByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationIamDeleteRolesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationIamDeleteRolesAccountsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationIamDeleteTagByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationIamDeleteTenantAccountByIdArgs = {
  accountId: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
  tenantId: Scalars['ID']['input'];
};


export type MutationIamDeleteTenantByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationIamDeleteTenantsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationIamDeleteTenantsAccountsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationIamDeleteUserByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationIamDeleteUsersArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationIamForgotPasswordUserArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdateUserByIdInput;
};


export type MutationIamInheritPermissionsRoleRoleArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdateRoleByIdInput;
};


export type MutationIamResetPasswordUserArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdateUserByIdInput;
};


export type MutationIamUpdateAccountByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdateAccountByIdInput;
};


export type MutationIamUpdateAccountsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdateAccountsInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationIamUpdateBoundedContextByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdateBoundedContextByIdInput;
};


export type MutationIamUpdateBoundedContextsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdateBoundedContextsInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationIamUpdateMeAccountArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdateAccountByIdInput;
};


export type MutationIamUpdatePermissionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdatePermissionByIdInput;
};


export type MutationIamUpdatePermissionRoleByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdatePermissionRoleByIdInput;
};


export type MutationIamUpdatePermissionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdatePermissionsInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationIamUpdatePermissionsRolesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdatePermissionsRolesInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationIamUpdateRoleAccountByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdateRoleAccountByIdInput;
};


export type MutationIamUpdateRoleByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdateRoleByIdInput;
};


export type MutationIamUpdateRolesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdateRolesInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationIamUpdateRolesAccountsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdateRolesAccountsInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationIamUpdateTagByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdateTagByIdInput;
};


export type MutationIamUpdateTenantAccountByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdateTenantAccountByIdInput;
};


export type MutationIamUpdateTenantByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdateTenantByIdInput;
};


export type MutationIamUpdateTenantsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdateTenantsInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationIamUpdateTenantsAccountsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdateTenantsAccountsInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationIamUpdateUserByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdateUserByIdInput;
};


export type MutationIamUpdateUsersArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: IamUpdateUsersInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationNorthwindCreateShipmentArgs = {
  payload: NorthwindCreateShipmentInput;
};


export type MutationOAuthCreateApplicationArgs = {
  payload: OAuthCreateApplicationInput;
};


export type MutationOAuthCreateApplicationClientArgs = {
  payload: OAuthCreateApplicationClientInput;
};


export type MutationOAuthCreateApplicationsClientsArgs = {
  payload: Array<InputMaybe<OAuthCreateApplicationClientInput>>;
};


export type MutationOAuthCreateAuthorizationCodeArgs = {
  payload: OAuthCreateAuthorizationCodeInput;
};


export type MutationOAuthCreateClientArgs = {
  payload: OAuthCreateClientInput;
};


export type MutationOAuthCreateImpersonateTokenArgs = {
  payload: OAuthCreateImpersonateTokenInput;
};


export type MutationOAuthCreateScopeArgs = {
  payload: OAuthCreateScopeInput;
};


export type MutationOAuthCreateTokenArgs = {
  payload: OAuthCreateTokenInput;
};


export type MutationOAuthDeleteAccessTokenByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationOAuthDeleteApplicationByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationOAuthDeleteApplicationClientByIdArgs = {
  applicationId: Scalars['ID']['input'];
  clientId: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
};


export type MutationOAuthDeleteApplicationsClientsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationOAuthDeleteAuthorizationCodeByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationOAuthDeleteAuthorizationCodesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationOAuthDeleteClientByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationOAuthDeleteRefreshTokenByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationOAuthDeleteScopeByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationOAuthRevokeTokenArgs = {
  payload: OAuthRevokeTokenInput;
};


export type MutationOAuthUpdateApplicationByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: OAuthUpdateApplicationByIdInput;
};


export type MutationOAuthUpdateApplicationClientByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: OAuthUpdateApplicationClientByIdInput;
};


export type MutationOAuthUpdateAuthorizationCodeByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: OAuthUpdateAuthorizationCodeByIdInput;
};


export type MutationOAuthUpdateClientByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: OAuthUpdateClientByIdInput;
};


export type MutationOAuthUpdateScopeByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: OAuthUpdateScopeByIdInput;
};


export type MutationPartnerCreatePartnerReplicaArgs = {
  payload: PartnerCreatePartnerReplicaInput;
};


export type MutationPartnerDeletePartnerReplicaByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationPartnerDeletePartnerReplicasArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationPartnerUpdatePartnerReplicaByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: PartnerUpdatePartnerReplicaByIdInput;
};


export type MutationPartnerUpdatePartnerReplicasArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: PartnerUpdatePartnerReplicasInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationPartnerUpsertPartnerReplicaArgs = {
  payload: PartnerUpdatePartnerReplicaByIdInput;
};


export type MutationProductionPlanningCloseProductionOrderPositionArgs = {
  id: Scalars['ID']['input'];
};


export type MutationProductionPlanningCreateAccountProductionOrderPositionArgs = {
  payload: ProductionPlanningCreateAccountProductionOrderPositionInput;
};


export type MutationProductionPlanningCreateAccountsProductionOrderPositionsArgs = {
  payload: Array<InputMaybe<ProductionPlanningCreateAccountProductionOrderPositionInput>>;
};


export type MutationProductionPlanningCreateEquipmentArgs = {
  payload: ProductionPlanningCreateEquipmentInput;
};


export type MutationProductionPlanningCreateEquipmentFormatArgs = {
  payload: ProductionPlanningCreateEquipmentFormatInput;
};


export type MutationProductionPlanningCreateEquipmentProcessArgs = {
  payload: ProductionPlanningCreateEquipmentProcessInput;
};


export type MutationProductionPlanningCreateEquipmentsProcessesArgs = {
  payload: Array<InputMaybe<ProductionPlanningCreateEquipmentProcessInput>>;
};


export type MutationProductionPlanningCreateIssueTypeArgs = {
  payload: ProductionPlanningCreateIssueTypeInput;
};


export type MutationProductionPlanningCreateProcessArgs = {
  payload: ProductionPlanningCreateProcessInput;
};


export type MutationProductionPlanningCreateProcessesArgs = {
  payload: Array<InputMaybe<ProductionPlanningCreateProcessInput>>;
};


export type MutationProductionPlanningCreateProductArgs = {
  payload: ProductionPlanningCreateProductInput;
};


export type MutationProductionPlanningCreateProductionCenterArgs = {
  payload: ProductionPlanningCreateProductionCenterInput;
};


export type MutationProductionPlanningCreateProductionOrderHeaderArgs = {
  payload: ProductionPlanningCreateProductionOrderHeaderInput;
};


export type MutationProductionPlanningCreateProductionOrderPositionArgs = {
  payload: ProductionPlanningCreateProductionOrderPositionInput;
};


export type MutationProductionPlanningCreateProductionOrderPositionEventArgs = {
  payload: ProductionPlanningCreateProductionOrderPositionEventInput;
};


export type MutationProductionPlanningCreateProductionOrderPositionsArgs = {
  payload: Array<InputMaybe<ProductionPlanningCreateProductionOrderPositionInput>>;
};


export type MutationProductionPlanningCreateRoomArgs = {
  payload: ProductionPlanningCreateRoomInput;
};


export type MutationProductionPlanningDeleteAccountProductionOrderPositionByIdArgs = {
  accountId: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
  productionOrderPositionId: Scalars['ID']['input'];
};


export type MutationProductionPlanningDeleteAccountsProductionOrderPositionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationProductionPlanningDeleteEquipmentByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationProductionPlanningDeleteEquipmentFormatByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationProductionPlanningDeleteEquipmentProcessByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  equipmentId: Scalars['ID']['input'];
  processId: Scalars['ID']['input'];
};


export type MutationProductionPlanningDeleteEquipmentsProcessesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationProductionPlanningDeleteIssueTypeByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationProductionPlanningDeleteProcessByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationProductionPlanningDeleteProductByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationProductionPlanningDeleteProductionCenterByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationProductionPlanningDeleteProductionOrderHeaderByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationProductionPlanningDeleteProductionOrderPositionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationProductionPlanningDeleteProductionOrderPositionEventByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationProductionPlanningDeleteRoomByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationProductionPlanningFinishProductionProductionOrderPositionEventArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ProductionPlanningUpdateProductionOrderPositionEventByIdInput;
};


export type MutationProductionPlanningProvisionProductionOrderHeaderArgs = {
  id: Scalars['ID']['input'];
};


export type MutationProductionPlanningUpdateAccountProductionOrderPositionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ProductionPlanningUpdateAccountProductionOrderPositionByIdInput;
};


export type MutationProductionPlanningUpdateEquipmentByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ProductionPlanningUpdateEquipmentByIdInput;
};


export type MutationProductionPlanningUpdateEquipmentFormatByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ProductionPlanningUpdateEquipmentFormatByIdInput;
};


export type MutationProductionPlanningUpdateEquipmentProcessByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ProductionPlanningUpdateEquipmentProcessByIdInput;
};


export type MutationProductionPlanningUpdateIssueTypeByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ProductionPlanningUpdateIssueTypeByIdInput;
};


export type MutationProductionPlanningUpdateProcessByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ProductionPlanningUpdateProcessByIdInput;
};


export type MutationProductionPlanningUpdateProductByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ProductionPlanningUpdateProductByIdInput;
};


export type MutationProductionPlanningUpdateProductionCenterByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ProductionPlanningUpdateProductionCenterByIdInput;
};


export type MutationProductionPlanningUpdateProductionOrderHeaderByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ProductionPlanningUpdateProductionOrderHeaderByIdInput;
};


export type MutationProductionPlanningUpdateProductionOrderPositionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ProductionPlanningUpdateProductionOrderPositionByIdInput;
};


export type MutationProductionPlanningUpdateProductionOrderPositionEventByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ProductionPlanningUpdateProductionOrderPositionEventByIdInput;
};


export type MutationProductionPlanningUpdateRoomByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ProductionPlanningUpdateRoomByIdInput;
};


export type MutationQueueManagerAddJobArgs = {
  data: Scalars['JSON']['input'];
  name: Scalars['String']['input'];
  opts?: InputMaybe<Scalars['JSON']['input']>;
  queueName: Scalars['String']['input'];
};


export type MutationQueueManagerCleanQueueArgs = {
  graceMs: Scalars['Float']['input'];
  queueName: Scalars['String']['input'];
  status: Scalars['String']['input'];
};


export type MutationQueueManagerDuplicateJobArgs = {
  data: Scalars['JSON']['input'];
  jobId: Scalars['String']['input'];
  name: Scalars['String']['input'];
  opts?: InputMaybe<Scalars['JSON']['input']>;
  queueName: Scalars['String']['input'];
};


export type MutationQueueManagerEmptyQueueArgs = {
  queueName: Scalars['String']['input'];
};


export type MutationQueueManagerObliterateQueueArgs = {
  queueName: Scalars['String']['input'];
};


export type MutationQueueManagerPauseQueueArgs = {
  queueName: Scalars['String']['input'];
};


export type MutationQueueManagerPromoteAllJobsArgs = {
  queueName: Scalars['String']['input'];
};


export type MutationQueueManagerPromoteJobArgs = {
  jobId: Scalars['String']['input'];
  queueName: Scalars['String']['input'];
};


export type MutationQueueManagerResumeQueueArgs = {
  queueName: Scalars['String']['input'];
};


export type MutationQueueManagerRetryAllJobsArgs = {
  queueName: Scalars['String']['input'];
};


export type MutationQueueManagerRetryJobArgs = {
  jobId: Scalars['String']['input'];
  queueName: Scalars['String']['input'];
};


export type MutationQueueManagerUpdateJobDataArgs = {
  data: Scalars['JSON']['input'];
  jobId: Scalars['String']['input'];
  queueName: Scalars['String']['input'];
};


export type MutationReportingCreateReportArgs = {
  payload: ReportingCreateReportInput;
};


export type MutationReportingCreateReportCategoryArgs = {
  payload: ReportingCreateReportCategoryInput;
};


export type MutationReportingCreateReportFavoriteArgs = {
  payload: ReportingCreateReportFavoriteInput;
};


export type MutationReportingCreateReportsFavoritesArgs = {
  payload: Array<InputMaybe<ReportingCreateReportFavoriteInput>>;
};


export type MutationReportingDeleteReportByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationReportingDeleteReportCategoriesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationReportingDeleteReportCategoryByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationReportingDeleteReportFavoriteByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  reportId: Scalars['ID']['input'];
};


export type MutationReportingDeleteReportsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationReportingDeleteReportsFavoritesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationReportingExecuteReportReportArgs = {
  payload: ReportingExecuteReportInput;
};


export type MutationReportingToggleReportFavoriteReportArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ReportingUpdateReportByIdInput;
};


export type MutationReportingUpdateReportByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ReportingUpdateReportByIdInput;
};


export type MutationReportingUpdateReportCategoriesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ReportingUpdateReportCategoriesInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationReportingUpdateReportCategoryByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ReportingUpdateReportCategoryByIdInput;
};


export type MutationReportingUpdateReportFavoriteByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ReportingUpdateReportFavoriteByIdInput;
};


export type MutationReportingUpdateReportsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ReportingUpdateReportsInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationSapIntegrationCreateSapEventLogArgs = {
  payload: SapIntegrationCreateSapEventLogInput;
};


export type MutationSapIntegrationCreateSapSyncErrorArgs = {
  payload: SapIntegrationCreateSapSyncErrorInput;
};


export type MutationSapIntegrationCreateSapSyncStateArgs = {
  payload: SapIntegrationCreateSapSyncStateInput;
};


export type MutationSapIntegrationDeleteSapEventLogByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationSapIntegrationDeleteSapEventLogsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationSapIntegrationDeleteSapSyncErrorByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationSapIntegrationDeleteSapSyncErrorsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationSapIntegrationDeleteSapSyncStateByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationSapIntegrationDeleteSapSyncStatesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationSapIntegrationUpdateSapEventLogByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: SapIntegrationUpdateSapEventLogByIdInput;
};


export type MutationSapIntegrationUpdateSapEventLogsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: SapIntegrationUpdateSapEventLogsInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationSapIntegrationUpdateSapSyncErrorByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: SapIntegrationUpdateSapSyncErrorByIdInput;
};


export type MutationSapIntegrationUpdateSapSyncErrorsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: SapIntegrationUpdateSapSyncErrorsInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationSapIntegrationUpdateSapSyncStateByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: SapIntegrationUpdateSapSyncStateByIdInput;
};


export type MutationSapIntegrationUpdateSapSyncStatesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: SapIntegrationUpdateSapSyncStatesInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationSapIntegrationUpsertSapEventLogArgs = {
  payload: SapIntegrationUpdateSapEventLogByIdInput;
};


export type MutationSapIntegrationUpsertSapSyncErrorArgs = {
  payload: SapIntegrationUpdateSapSyncErrorByIdInput;
};


export type MutationSapIntegrationUpsertSapSyncStateArgs = {
  payload: SapIntegrationUpdateSapSyncStateByIdInput;
};


export type MutationStorageAccountCopyFileManagerArgs = {
  dest: StorageAccountFileManagerFileInput;
  src: StorageAccountFileManagerFileInput;
};


export type MutationStorageAccountUploadFileFileManagerArgs = {
  file: StorageAccountFileManagerFileUploadedInput;
};


export type MutationStorageAccountUploadFilesFileManagerArgs = {
  files: Array<StorageAccountFileManagerFileUploadedInput>;
};


export type MutationToolsCheckScriptProcedureArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ToolsUpdateProcedureByIdInput;
};


export type MutationToolsCreateCustomFieldDefinitionArgs = {
  payload: ToolsCreateCustomFieldDefinitionInput;
};


export type MutationToolsCreateCustomFieldDefinitionsArgs = {
  payload: Array<InputMaybe<ToolsCreateCustomFieldDefinitionInput>>;
};


export type MutationToolsCreateCustomFieldEntitiesArgs = {
  payload: Array<InputMaybe<ToolsCreateCustomFieldEntityInput>>;
};


export type MutationToolsCreateCustomFieldEntityArgs = {
  payload: ToolsCreateCustomFieldEntityInput;
};


export type MutationToolsCreateCustomFieldGroupArgs = {
  payload: ToolsCreateCustomFieldGroupInput;
};


export type MutationToolsCreateCustomFieldGroupsArgs = {
  payload: Array<InputMaybe<ToolsCreateCustomFieldGroupInput>>;
};


export type MutationToolsCreateCustomFieldOptionArgs = {
  payload: ToolsCreateCustomFieldOptionInput;
};


export type MutationToolsCreateCustomFieldOptionsArgs = {
  payload: Array<InputMaybe<ToolsCreateCustomFieldOptionInput>>;
};


export type MutationToolsCreateKeyValueArgs = {
  payload: ToolsCreateKeyValueInput;
};


export type MutationToolsCreateKeyValuesArgs = {
  payload: Array<InputMaybe<ToolsCreateKeyValueInput>>;
};


export type MutationToolsDeleteCustomFieldDefinitionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationToolsDeleteCustomFieldDefinitionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationToolsDeleteCustomFieldEntitiesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationToolsDeleteCustomFieldEntityByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationToolsDeleteCustomFieldGroupByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationToolsDeleteCustomFieldGroupsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationToolsDeleteCustomFieldOptionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationToolsDeleteCustomFieldOptionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationToolsDeleteKeyValueByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationToolsDeleteKeyValuesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationToolsDeleteMigrationByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationToolsDeleteMigrationsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationToolsDeleteProcedureByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationToolsDeleteProceduresArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationToolsDownScriptMigrationArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ToolsUpdateMigrationByIdInput;
};


export type MutationToolsDownScriptProcedureArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ToolsUpdateProcedureByIdInput;
};


export type MutationToolsRunScriptsMigrationArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ToolsUpdateMigrationByIdInput;
};


export type MutationToolsRunScriptsProcedureArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ToolsUpdateProcedureByIdInput;
};


export type MutationToolsUpScriptMigrationArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ToolsUpdateMigrationByIdInput;
};


export type MutationToolsUpScriptProcedureArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ToolsUpdateProcedureByIdInput;
};


export type MutationToolsUpdateCustomFieldDefinitionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ToolsUpdateCustomFieldDefinitionByIdInput;
};


export type MutationToolsUpdateCustomFieldEntityByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ToolsUpdateCustomFieldEntityByIdInput;
};


export type MutationToolsUpdateCustomFieldGroupByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ToolsUpdateCustomFieldGroupByIdInput;
};


export type MutationToolsUpdateCustomFieldOptionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ToolsUpdateCustomFieldOptionByIdInput;
};


export type MutationToolsUpdateKeyValueByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ToolsUpdateKeyValueByIdInput;
};


export type MutationToolsUpdateMigrationByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ToolsUpdateMigrationByIdInput;
};


export type MutationToolsUpdateMigrationsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ToolsUpdateMigrationsInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationToolsUpdateProcedureByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ToolsUpdateProcedureByIdInput;
};


export type MutationToolsUpdateProceduresArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ToolsUpdateProceduresInput;
  query?: InputMaybe<QueryStatementInput>;
};

export type OAuthAccessToken = {
  __typename?: 'OAuthAccessToken';
  /** ID of the account (user) associated with this token. NULL for client_credentials grants that don't represent a specific user. Used to link tokens to user identity. */
  accountId?: Maybe<Scalars['ID']['output']>;
  client?: Maybe<OAuthClient>;
  /** ID of the OAuth client that owns this access token. Links the token to the application and grant type used for authorization. */
  clientId: Scalars['ID']['output'];
  /** Timestamp when the access token was created. Automatically set on creation. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL means active token. When set, token is excluded from normal queries but preserved for audit trail. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Expiration timestamp for the access token. After this time, the token is invalid for API requests. Typically set to minutes or hours from creation for security. */
  expiresAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Unique identifier for the access token. UUID v4 format, generated automatically on creation. */
  id: Scalars['ID']['output'];
  /** Indicates whether the access token has been revoked. Revoked tokens are rejected for API authentication. Set to true on logout, security events, or manual revocation. */
  isRevoked: Scalars['GraphQLBoolean']['output'];
  /** Optional descriptive name for the access token. Useful for personal access tokens or long-lived tokens to identify their purpose (e.g., "Mobile App", "CI/CD Pipeline"). */
  name?: Maybe<Scalars['GraphQLString']['output']>;
  /** One-to-one relationship with a refresh token. When present, the refresh token can be used to obtain a new access token after this one expires. */
  refreshToken?: Maybe<OAuthRefreshToken>;
  /** Auto-incrementing row identifier. Used for internal ordering and as a numeric alternative to UUID. */
  rowId: Scalars['GraphQLInt']['output'];
  /** The access token string. JWT or opaque token value. SECURITY: Transmitted in Authorization headers for API authentication. Should be short-lived to minimize security risk. Masked on read (type: secret): absent from every declared read field. Also unreferenceable from a query: the masked-property-query-guard rejects any `where`, `relations`, `order` or `aggregation` clause naming this property. The only opt-out is an explicit, reviewed server-side exemption at a named call site (oauth-token-confidentiality R3). Readable unmasked only server-side through the repository. Always masked to `undefined` by `@Format` on read — declared nullable here to tolerate that. */
  token?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp when the access token was last updated. Automatically updated on modification. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type OAuthApplication = {
  __typename?: 'OAuthApplication';
  /** Many-to-many relationship with OAuth clients. An application can have multiple clients representing different grant types or deployment environments. */
  clients?: Maybe<Array<Maybe<OAuthClient>>>;
  /** Unique code identifier for the application. Used as the client_id in OAuth flows. Convention: Lowercase, hyphen-separated (e.g., my-app, mobile-client). */
  code: Scalars['GraphQLString']['output'];
  /** Timestamp when the application was created. Automatically set on creation. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL means active application. When set, application is excluded from normal queries but preserved for audit trail. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Unique identifier for the application. UUID v4 format, generated automatically on creation. */
  id: Scalars['ID']['output'];
  /** Indicates whether this is a master application with elevated privileges. Master applications typically have access to all scopes and bypass certain restrictions. */
  isMaster: Scalars['GraphQLBoolean']['output'];
  /** Human-readable name for the application. Displayed in authorization prompts and admin interfaces. */
  name: Scalars['GraphQLString']['output'];
  /** Auto-incrementing row identifier. Used for internal ordering and as a numeric alternative to UUID. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Application secret used for authentication. Stored as a bcrypt hash — never returned in plain text on any read path. Written through the password type handler (via @ApplySchema) which bcrypt-hashes the presented plaintext before storage. Verified at authentication time with bcrypt.compare(presentedPlaintext, storedHash). Setting or updating this field requires passing the new PLAINTEXT value (minimum 8 characters, enforced by the password type handler); the handler hashes it automatically. Always masked to undefined by @Format on read — declared nullable here to tolerate that. */
  secret?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp when the application was last updated. Automatically updated on modification. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type OAuthApplicationClient = {
  __typename?: 'OAuthApplicationClient';
  application?: Maybe<OAuthApplication>;
  applicationId: Scalars['ID']['output'];
  client?: Maybe<OAuthClient>;
  clientId: Scalars['ID']['output'];
};

export type OAuthAuthorizationCode = {
  __typename?: 'OAuthAuthorizationCode';
  /** ID of the authenticated account (user) who authorized this code. Used to associate the resulting tokens with the correct user identity. */
  accountId: Scalars['ID']['output'];
  client?: Maybe<OAuthClient>;
  /** ID of the OAuth client that requested this authorization code. Links the code to the application initiating the authorization flow. */
  clientId: Scalars['ID']['output'];
  /** Opaque authorization code string. Cryptographically random, URL-safe. Presented to the client application for exchange via the token endpoint. Must be unique and single-use. */
  code: Scalars['GraphQLString']['output'];
  /** PKCE code challenge value. Reserved for future PKCE implementation. Will contain the S256 hash of the code verifier sent by public clients (RFC 7636). */
  codeChallenge?: Maybe<Scalars['GraphQLString']['output']>;
  /** PKCE code challenge method. Reserved for future PKCE implementation. Expected values: 'S256' or 'plain' (RFC 7636). S256 is strongly recommended. */
  codeChallengeMethod?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp when the authorization code was created. Automatically set on creation. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL means active code. When set, code is excluded from normal queries but preserved for audit trail. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Expiration timestamp for the authorization code. Codes are very short-lived (typically 60 seconds) to minimize the window for interception. After expiration, the code cannot be exchanged. */
  expiresAt: Scalars['GraphQLISODateTime']['output'];
  /** Unique identifier for the authorization code record. UUID v4 format, generated automatically on creation. */
  id: Scalars['ID']['output'];
  /** Indicates whether the authorization code has already been exchanged for tokens. Codes are single-use; if a used code is presented again, all tokens issued from it must be revoked (RFC 6749 Section 4.1.2). */
  isUsed: Scalars['GraphQLBoolean']['output'];
  /** The redirect URI provided by the client in the authorization request. Must match exactly during code exchange to prevent authorization code interception attacks (RFC 6749 Section 4.1.3). */
  redirectUri: Scalars['GraphQLString']['output'];
  /** Auto-incrementing row identifier. Used for internal ordering and as a numeric alternative to UUID. */
  rowId: Scalars['GraphQLInt']['output'];
  /** JSON array of scope strings requested by the client during authorization. Defines the permissions granted for the resulting access token. NULL means default scopes. */
  scopes?: Maybe<Scalars['JSON']['output']>;
  /** Timestamp when the authorization code was last updated. Automatically updated on modification. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type OAuthClient = {
  __typename?: 'OAuthClient';
  /** Lifetime of access tokens in seconds. Determines how long access tokens remain valid after creation. Typical values: 3600 (1 hour) to 86400 (24 hours). NULL uses system default. */
  accessTokenLifetimeSeconds?: Maybe<Scalars['GraphQLInt']['output']>;
  /** One-to-many relationship with access tokens. A client can have multiple active access tokens, each representing a different user session or API consumer. */
  accessTokens?: Maybe<Array<Maybe<OAuthAccessToken>>>;
  /** Many-to-many relationship with OAuth applications. A client can belong to multiple applications, allowing shared client configurations across different services. */
  applications?: Maybe<Array<Maybe<OAuthApplication>>>;
  /** Authorization URL for the OAuth flow. Used in authorization_code grant to redirect users for authentication. NULL for grant types that don't require user authorization. */
  authUrl?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp when the client was created. Automatically set on creation. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL means active client. When set, client is excluded from normal queries but preserved for audit trail. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** OAuth 2.0 grant type for this client. AUTHORIZATION_CODE: Web apps with server backend. CLIENT_CREDENTIALS: Machine-to-machine authentication. PASSWORD: Legacy username/password flow. REFRESH_TOKEN: Used to obtain new access tokens. */
  grantType: OAuthClientGrantTypeEnum;
  /** Unique identifier for the client. UUID v4 format, generated automatically on creation. */
  id: Scalars['ID']['output'];
  /** Indicates whether the client is currently active and can be used for authentication. Inactive clients are rejected in OAuth flows. Use to temporarily disable clients. */
  isActive: Scalars['GraphQLBoolean']['output'];
  /** Indicates whether this is a master client with elevated privileges. Master clients typically have access to all scopes and bypass certain restrictions. */
  isMaster: Scalars['GraphQLBoolean']['output'];
  /** Human-readable name for the client. Displayed in authorization prompts and admin interfaces. Example: "Web Application", "Mobile App - iOS". */
  name: Scalars['GraphQLString']['output'];
  /** Redirect URI where the authorization server sends the user after authorization. Must match exactly for security. Multiple URIs can be stored as JSON array in production systems. */
  redirect?: Maybe<Scalars['GraphQLString']['output']>;
  /** Lifetime of refresh tokens in seconds. Determines how long refresh tokens remain valid. Typically much longer than access tokens: 2592000 (30 days) to 31536000 (1 year). NULL uses system default. */
  refreshTokenLifetimeSeconds?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Auto-incrementing row identifier. Used for internal ordering and as a numeric alternative to UUID. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Array of available scope codes for this client. Defines which permissions can be requested. Example: ["read:users", "write:posts"]. NULL means all scopes available. */
  scopeOptions?: Maybe<Array<Scalars['GraphQLString']['output']>>;
  /** Timestamp when the client was last updated. Automatically updated on modification. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export enum OAuthClientGrantTypeEnum {
  AUTHORIZATION_CODE = 'AUTHORIZATION_CODE',
  CLIENT_CREDENTIALS = 'CLIENT_CREDENTIALS',
  PASSWORD = 'PASSWORD',
  REFRESH_TOKEN = 'REFRESH_TOKEN'
}

export type OAuthCreateAccessTokenInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  clientId: Scalars['ID']['input'];
  expiresAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  isRevoked: Scalars['GraphQLBoolean']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  refreshToken?: InputMaybe<OAuthCreateRefreshTokenInput>;
  token: Scalars['GraphQLString']['input'];
};

export type OAuthCreateApplicationClientInput = {
  applicationId: Scalars['ID']['input'];
  clientId: Scalars['ID']['input'];
};

export type OAuthCreateApplicationInput = {
  clientIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  isMaster: Scalars['GraphQLBoolean']['input'];
  name: Scalars['GraphQLString']['input'];
  secret: Scalars['GraphQLString']['input'];
};

export type OAuthCreateAuthorizationCodeInput = {
  accountId: Scalars['ID']['input'];
  clientId: Scalars['ID']['input'];
  code: Scalars['GraphQLString']['input'];
  codeChallenge?: InputMaybe<Scalars['GraphQLString']['input']>;
  codeChallengeMethod?: InputMaybe<Scalars['GraphQLString']['input']>;
  expiresAt: Scalars['GraphQLISODateTime']['input'];
  id: Scalars['ID']['input'];
  isUsed: Scalars['GraphQLBoolean']['input'];
  redirectUri: Scalars['GraphQLString']['input'];
  scopes?: InputMaybe<Scalars['JSON']['input']>;
};

export type OAuthCreateClientInput = {
  accessTokenLifetimeSeconds?: InputMaybe<Scalars['GraphQLInt']['input']>;
  applicationIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  authUrl?: InputMaybe<Scalars['GraphQLString']['input']>;
  grantType: OAuthClientGrantTypeEnum;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  isMaster: Scalars['GraphQLBoolean']['input'];
  name: Scalars['GraphQLString']['input'];
  redirect?: InputMaybe<Scalars['GraphQLString']['input']>;
  refreshTokenLifetimeSeconds?: InputMaybe<Scalars['GraphQLInt']['input']>;
  scopeOptions?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

/**
 * Write-contract shape for OAuthCredentialCreateCredentialService.main(), used to type the audit-row
 * payload the four issuance writers (PASSWORD, REFRESH_TOKEN, AUTHORIZATION_CODE, IMPERSONATION) pass
 * in. No `Mutation` field references this input — no public write surface is opened by declaring it;
 * it exists solely so the canonical create-input type the codegen expects (`@api/graphql`) is
 * available to import. Shaped like the generator's other create inputs: id + scalars + FK ids, no
 * `rowId`, no audit timestamps, no relation navigation fields.
 */
export type OAuthCreateCredentialInput = {
  accessTokenId?: InputMaybe<Scalars['ID']['input']>;
  accountId: Scalars['ID']['input'];
  grantType: OAuthCredentialGrantTypeEnum;
  id: Scalars['ID']['input'];
  impersonatorAccountId?: InputMaybe<Scalars['ID']['input']>;
  ipAddress?: InputMaybe<Scalars['GraphQLString']['input']>;
  refreshTokenId?: InputMaybe<Scalars['ID']['input']>;
  userAgent?: InputMaybe<Scalars['GraphQLString']['input']>;
};

/**
 * Input for the impersonate-token flow. The requester is NEVER a client-supplied field — it is
 * resolved from the JWT-authenticated caller behind `@Auth('oAuth.credential.impersonalize')`.
 */
export type OAuthCreateImpersonateTokenInput = {
  /** The account to impersonate. */
  targetAccountId: Scalars['String']['input'];
};

export type OAuthCreateRefreshTokenInput = {
  accessTokenId: Scalars['ID']['input'];
  expiresAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  isRevoked: Scalars['GraphQLBoolean']['input'];
  token: Scalars['GraphQLString']['input'];
};

export type OAuthCreateScopeInput = {
  code: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
  roleIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type OAuthCreateTokenInput = {
  /** Authorization code for AUTHORIZATION_CODE grant (RFC 6749 §4.1.3). Required when grantType is AUTHORIZATION_CODE. */
  code?: InputMaybe<Scalars['String']['input']>;
  /** PKCE code verifier (RFC 7636). Required when grantType is AUTHORIZATION_CODE. */
  codeVerifier?: InputMaybe<Scalars['String']['input']>;
  /**
   * Grant type. PASSWORD requires `username` + `password`. REFRESH_TOKEN requires `refreshToken`.
   * AUTHORIZATION_CODE requires `code`, `redirectUri`, `codeVerifier` (RFC 6749 §4.1.3 + RFC 7636).
   */
  grantType: OAuthCredentialGrantTypeEnum;
  /** Password for PASSWORD grant. Required when grantType is PASSWORD. */
  password?: InputMaybe<Scalars['String']['input']>;
  /** Redirect URI for AUTHORIZATION_CODE grant. Must exactly match the URI bound at /authorize time. */
  redirectUri?: InputMaybe<Scalars['String']['input']>;
  /** Refresh token for REFRESH_TOKEN grant. Required when grantType is REFRESH_TOKEN. */
  refreshToken?: InputMaybe<Scalars['String']['input']>;
  /** Username for PASSWORD grant. Required when grantType is PASSWORD. */
  username?: InputMaybe<Scalars['String']['input']>;
};

export type OAuthCredential = {
  __typename?: 'OAuthCredential';
  accessToken?: Maybe<OAuthAccessToken>;
  /** Foreign key to the OAuthAccessToken row created by this issuance. One-to-one because each issuance creates exactly one access token. Nullable for safety (in degraded paths where access token persistence might fail after credential is logged), though current flow always persists both. */
  accessTokenId?: Maybe<Scalars['ID']['output']>;
  account?: Maybe<IamAccount>;
  /** Reference to the IamAccount whose credentials produced this issuance. For IMPERSONATION rows this is the TARGET account (the one being impersonated), not the actor. Indexed for "all logins for this account" forensic queries. Many-to-one because a single account can have many issuance events over time. */
  accountId: Scalars['ID']['output'];
  /** Timestamp when the credential row was created. Equivalent to the moment the token was issued. Indexed for time-range audit queries and for the retention purge job. */
  createdAt?: Maybe<Scalars['GraphQLTimestamp']['output']>;
  /** Soft-delete timestamp. NULL means active row. The retention job uses hard DELETE (not soft) for storage efficiency, but the column exists to allow ad-hoc soft-deletes by operators if needed before the retention window. */
  deletedAt?: Maybe<Scalars['GraphQLTimestamp']['output']>;
  /** OAuth2 grant type used in this issuance. PASSWORD = Resource Owner Password Credentials Grant (RFC 6749 §4.3). REFRESH_TOKEN = Refresh Token Grant (RFC 6749 §6). AUTHORIZATION_CODE = Authorization Code Grant (RFC 6749 §4.1), used by the hub/satellite login flow. IMPERSONATION = a support/admin session acting as another account via the dedicated impersonate-token flow, never through POST /api/oauth/token. Indexed for filtering audit queries by grant type. */
  grantType: OAuthCredentialGrantTypeEnum;
  /** Unique identifier for the credential log entry. UUID v4 format, generated automatically on creation. Primary key. */
  id: Scalars['ID']['output'];
  impersonatorAccount?: Maybe<IamAccount>;
  /** Reference to the IamAccount that requested an impersonation, i.e. the real actor behind the session. Null for every grant type except IMPERSONATION. Indexed and kept separate from accountId (the target) so "every impersonation performed by this account" and "every impersonation suffered by this account" are both direct, non-decoding queries against this audit log. */
  impersonatorAccountId?: Maybe<Scalars['ID']['output']>;
  /** IP address of the client that sent the POST /api/oauth/token request. Stored as a string (not as inet) to keep cross-DB portability and to allow IPv6 representations. Maximum 45 characters covers IPv6 (max 39 chars) plus zone id suffix. */
  ipAddress?: Maybe<Scalars['GraphQLString']['output']>;
  refreshToken?: Maybe<OAuthRefreshToken>;
  /** Foreign key to the OAuthRefreshToken row created by this issuance. One-to-one. Nullable because future grant types may issue access tokens without refresh tokens (e.g., Client Credentials Grant), and to allow degraded paths. */
  refreshTokenId?: Maybe<Scalars['ID']['output']>;
  /** Auto-incrementing row identifier. Used for internal ordering and as a numeric alternative to UUID. Useful for chronological audit queries (ORDER BY rowId DESC LIMIT N is faster than ORDER BY createdAt DESC). */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp when the credential row was last updated. Credential rows are typically write-once; this column is maintained by Aurora's standard timestamp lifecycle. */
  updatedAt?: Maybe<Scalars['GraphQLTimestamp']['output']>;
  /** User-Agent header sent with the token request. Truncated to 255 characters if longer. Nullable because some clients (curl, internal services) may not send it. Useful in forensics to identify the device or library origin of an issuance. */
  userAgent?: Maybe<Scalars['GraphQLString']['output']>;
};

export enum OAuthCredentialGrantTypeEnum {
  AUTHORIZATION_CODE = 'AUTHORIZATION_CODE',
  IMPERSONATION = 'IMPERSONATION',
  PASSWORD = 'PASSWORD',
  REFRESH_TOKEN = 'REFRESH_TOKEN'
}

/**
 * Response for a successful impersonation. Deliberately NOT `OAuthTokens`: an impersonation
 * credential is access-token-only and non-renewable — this type has no `refreshToken` field at all,
 * so no client can ever expect one.
 */
export type OAuthImpersonateTokens = {
  __typename?: 'OAuthImpersonateTokens';
  accessToken: Scalars['String']['output'];
  expiresIn: Scalars['Int']['output'];
  tokenType: Scalars['String']['output'];
};

export type OAuthRefreshToken = {
  __typename?: 'OAuthRefreshToken';
  accessToken?: Maybe<OAuthAccessToken>;
  /** ID of the associated access token. One-to-one relationship ensures each refresh token is tied to a specific access token instance. */
  accessTokenId: Scalars['ID']['output'];
  /** Timestamp when the refresh token was created. Automatically set on creation. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL means active token. When set, token is excluded from normal queries but preserved for audit trail. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Expiration timestamp for the refresh token. After this time, the token cannot be used to obtain new access tokens. NULL means no expiration (not recommended for security). */
  expiresAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Unique identifier for the refresh token. UUID v4 format, generated automatically on creation. */
  id: Scalars['ID']['output'];
  /** Indicates whether the refresh token has been revoked. Revoked tokens cannot be used to obtain new access tokens. Set to true on logout or security events. */
  isRevoked: Scalars['GraphQLBoolean']['output'];
  /** Auto-incrementing row identifier. Used for internal ordering and as a numeric alternative to UUID. */
  rowId: Scalars['GraphQLInt']['output'];
  /** The refresh token string. JWT or opaque token value. SECURITY: Must be stored securely and treated as a sensitive credential. Used to request new access tokens. Masked on read (type: secret): absent from every declared read field. Also unreferenceable from a query: the masked-property-query-guard rejects any `where`, `relations`, `order` or `aggregation` clause naming this property. The only opt-out is an explicit, reviewed server-side exemption at a named call site (oauth-token-confidentiality R3). Readable unmasked only server-side through the repository. Always masked to `undefined` by `@Format` on read — declared nullable here to tolerate that. */
  token?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp when the refresh token was last updated. Automatically updated on modification. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

/**
 * RFC 7009 token revocation input. `token` is the credential to revoke (the refresh token for
 * this provider). `tokenTypeHint` is accepted but optional. Client credentials travel in the
 * HTTP Basic `Authorization` header (RFC 7009 §2.1), not in this payload.
 */
export type OAuthRevokeTokenInput = {
  token: Scalars['String']['input'];
  tokenTypeHint?: InputMaybe<Scalars['String']['input']>;
};

export type OAuthScope = {
  __typename?: 'OAuthScope';
  /** Unique code identifier for the scope. Used in OAuth flows to request specific permissions. Convention: Uppercase, underscore-separated (e.g., READ_USERS, EDIT_POSTS). */
  code: Scalars['GraphQLString']['output'];
  /** Timestamp when the scope was created. Automatically set on creation. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL means active scope. When set, scope is excluded from normal queries but preserved for audit trail. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Unique identifier for the scope. UUID v4 format, generated automatically on creation. */
  id: Scalars['ID']['output'];
  /** Human-readable name for the scope. Displayed in authorization prompts and admin interfaces. */
  name: Scalars['GraphQLString']['output'];
  /** Array of role IDs that have access to this scope. Links scopes to the IAM role system for permission management. NULL means no role restrictions. */
  roleIds?: Maybe<Array<Scalars['ID']['output']>>;
  /** Auto-incrementing row identifier. Used for internal ordering and as a numeric alternative to UUID. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp when the scope was last updated. Automatically updated on modification. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

/** RFC 6749 §5.1 Successful Response payload, camelCase for GraphQL convention. */
export type OAuthTokens = {
  __typename?: 'OAuthTokens';
  accessToken: Scalars['String']['output'];
  expiresIn: Scalars['Int']['output'];
  refreshToken: Scalars['String']['output'];
  tokenType: Scalars['String']['output'];
};

export type OAuthUpdateAccessTokenByIdInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  clientId?: InputMaybe<Scalars['ID']['input']>;
  expiresAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  isRevoked?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  refreshToken?: InputMaybe<OAuthUpdateRefreshTokenByIdInput>;
  token?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type OAuthUpdateAccessTokensInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  clientId?: InputMaybe<Scalars['ID']['input']>;
  expiresAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isRevoked?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  refreshToken?: InputMaybe<OAuthUpdateRefreshTokensInput>;
  token?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type OAuthUpdateApplicationByIdInput = {
  clientIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isMaster?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  secret?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type OAuthUpdateApplicationClientByIdInput = {
  applicationId: Scalars['ID']['input'];
  clientId: Scalars['ID']['input'];
};

export type OAuthUpdateApplicationsClientsInput = {
  applicationId?: InputMaybe<Scalars['ID']['input']>;
  clientId?: InputMaybe<Scalars['ID']['input']>;
};

export type OAuthUpdateApplicationsInput = {
  clientIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isMaster?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  secret?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type OAuthUpdateAuthorizationCodeByIdInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  clientId?: InputMaybe<Scalars['ID']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  codeChallenge?: InputMaybe<Scalars['GraphQLString']['input']>;
  codeChallengeMethod?: InputMaybe<Scalars['GraphQLString']['input']>;
  expiresAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  isUsed?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  redirectUri?: InputMaybe<Scalars['GraphQLString']['input']>;
  scopes?: InputMaybe<Scalars['JSON']['input']>;
};

export type OAuthUpdateAuthorizationCodesInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  clientId?: InputMaybe<Scalars['ID']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  codeChallenge?: InputMaybe<Scalars['GraphQLString']['input']>;
  codeChallengeMethod?: InputMaybe<Scalars['GraphQLString']['input']>;
  expiresAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isUsed?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  redirectUri?: InputMaybe<Scalars['GraphQLString']['input']>;
  scopes?: InputMaybe<Scalars['JSON']['input']>;
};

export type OAuthUpdateClientByIdInput = {
  accessTokenLifetimeSeconds?: InputMaybe<Scalars['GraphQLInt']['input']>;
  applicationIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  authUrl?: InputMaybe<Scalars['GraphQLString']['input']>;
  grantType?: InputMaybe<OAuthClientGrantTypeEnum>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isMaster?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  redirect?: InputMaybe<Scalars['GraphQLString']['input']>;
  refreshTokenLifetimeSeconds?: InputMaybe<Scalars['GraphQLInt']['input']>;
  scopeOptions?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

export type OAuthUpdateClientsInput = {
  accessTokenLifetimeSeconds?: InputMaybe<Scalars['GraphQLInt']['input']>;
  applicationIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  authUrl?: InputMaybe<Scalars['GraphQLString']['input']>;
  grantType?: InputMaybe<OAuthClientGrantTypeEnum>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isMaster?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  redirect?: InputMaybe<Scalars['GraphQLString']['input']>;
  refreshTokenLifetimeSeconds?: InputMaybe<Scalars['GraphQLInt']['input']>;
  scopeOptions?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

export type OAuthUpdateRefreshTokenByIdInput = {
  accessTokenId?: InputMaybe<Scalars['ID']['input']>;
  expiresAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  isRevoked?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  token?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type OAuthUpdateRefreshTokensInput = {
  accessTokenId?: InputMaybe<Scalars['ID']['input']>;
  expiresAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isRevoked?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  token?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type OAuthUpdateScopeByIdInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  roleIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type OAuthUpdateScopesInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  roleIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type Pagination = {
  __typename?: 'Pagination';
  /** Number of items filtered according to query */
  count: Scalars['GraphQLInt']['output'];
  /** Query object data */
  rows: Array<Maybe<Scalars['JSON']['output']>>;
  /** Total possible objects displayed */
  total: Scalars['GraphQLInt']['output'];
};

export type PartnerCreatePartnerReplicaInput = {
  active: Scalars['GraphQLBoolean']['input'];
  addressCity?: InputMaybe<Scalars['GraphQLString']['input']>;
  addressCountry?: InputMaybe<Scalars['GraphQLString']['input']>;
  businessPartner: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  syncedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
};

export type PartnerPartnerReplica = {
  __typename?: 'PartnerPartnerReplica';
  /** Indica si el BusinessPartner está activo en SAP. Se deriva de los flagsSAP: active = !BusinessPartnerIsBlocked && !IsMarkedForArchiving (D9).Los partners bloqueados o marcados para archivo en SAP se proyectan comoinactive=false. También se establece a false cuando el projector recibeun evento Deleted (política marcar-inactivo en lugar de borrar). */
  active: Scalars['GraphQLBoolean']['output'];
  /** Ciudad principal del BusinessPartner. Mapeado desde el expandto_BusinessPartnerAddress (campo CityName del tipoA_BusinessPartnerAddressType). Nullable porque la dirección puede no estarregistrada en SAP o el expand puede devolver una colección vacía. */
  addressCity?: Maybe<Scalars['GraphQLString']['output']>;
  /** Código de país ISO 3166-1 alpha-2 o alpha-3 del BusinessPartner. Mapeadodesde to_BusinessPartnerAddress (campo Country). Máximo 3 caracteres(SAP usa alpha-3 internamente). Nullable por las mismas razones queaddressCity. */
  addressCountry?: Maybe<Scalars['GraphQLString']['output']>;
  /** Clave primaria del BusinessPartner en SAP S/4HANA (campo BusinessPartnerdel entitySet A_BusinessPartner, API_BUSINESS_PARTNER). Máximo 10caracteres (longitud estándar del número de BP en SAP). Declarado UNIQUEpara garantizar que cada BusinessPartner SAP tiene exactamente una fila enla réplica, habilitando el upsert idempotente en cada proyecciónCreated/Changed. */
  businessPartner: Scalars['GraphQLString']['output'];
  /** Timestamp de creación del registro de réplica. Corresponde al primerevento Created o Changed procesado para este BusinessPartner. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp de borrado lógico. En la réplica de BusinessPartner, el borradofísico no se usa: los partners inactivos se marcan con active=false.Este campo se reserva para retención controlada de datos. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Identificador interno UUID de la réplica. Generado automáticamente en elupsert inicial. Clave primaria Aurora; no es la clave SAP (esa es el campobusinessPartner). */
  id: Scalars['ID']['output'];
  /** Nombre completo del BusinessPartner. Mapeado desde BusinessPartnerFullNameen la respuesta OData de A_BusinessPartner. Nullable porque SAP puededevolver el campo vacío en registros incompletos. Usado para mostrar elpartner en listas y búsquedas dentro de Aurora. */
  name?: Maybe<Scalars['GraphQLString']['output']>;
  /** Identificador secuencial autoincremental. Uso interno para ordenación yreferencias legibles. No expuesto en APIs externas. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp de la última proyección exitosa desde SAP para esta réplica.Actualizado por BusinessPartnerProjector.project() en cada upsert. NULLindica que el registro fue creado manualmente o la sincronización nuncacompletó. Usado para detectar réplicas desactualizadas y calcular el lagde sincronización por registro. */
  syncedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp de la última modificación del registro. Actualizado en cadaproyección de evento Changed. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type PartnerUpdatePartnerReplicaByIdInput = {
  active?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  addressCity?: InputMaybe<Scalars['GraphQLString']['input']>;
  addressCountry?: InputMaybe<Scalars['GraphQLString']['input']>;
  businessPartner?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  syncedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
};

export type PartnerUpdatePartnerReplicasInput = {
  active?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  addressCity?: InputMaybe<Scalars['GraphQLString']['input']>;
  addressCountry?: InputMaybe<Scalars['GraphQLString']['input']>;
  businessPartner?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  syncedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
};

export type ProductionPlanningAccountProductionOrderPosition = {
  __typename?: 'ProductionPlanningAccountProductionOrderPosition';
  account?: Maybe<IamAccount>;
  /** Reference to the IAM account representing the operator assigned to the production order position. */
  accountId: Scalars['ID']['output'];
  productionOrderPosition?: Maybe<ProductionPlanningProductionOrderPosition>;
  /** Reference to the production order position this operator is assigned to. */
  productionOrderPositionId: Scalars['ID']['output'];
};

export type ProductionPlanningCreateAccountProductionOrderPositionInput = {
  accountId: Scalars['ID']['input'];
  productionOrderPositionId: Scalars['ID']['input'];
};

export type ProductionPlanningCreateEquipmentFormatInput = {
  equipmentId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
};

export type ProductionPlanningCreateEquipmentInput = {
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
  processIds: Array<Scalars['ID']['input']>;
  productionCenterId: Scalars['ID']['input'];
  roomId?: InputMaybe<Scalars['ID']['input']>;
  type: ProductionPlanningEquipmentTypeEnum;
};

export type ProductionPlanningCreateEquipmentProcessInput = {
  equipmentId: Scalars['ID']['input'];
  processId: Scalars['ID']['input'];
};

export type ProductionPlanningCreateIssueTypeInput = {
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
};

export type ProductionPlanningCreateProcessInput = {
  id: Scalars['ID']['input'];
  isEquipmentRequired: Scalars['GraphQLBoolean']['input'];
  isWeightRequired: Scalars['GraphQLBoolean']['input'];
  name: Scalars['GraphQLString']['input'];
};

export type ProductionPlanningCreateProductInput = {
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
  reference: Scalars['GraphQLString']['input'];
};

export type ProductionPlanningCreateProductionCenterInput = {
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
};

export type ProductionPlanningCreateProductionOrderHeaderInput = {
  endDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  estimatedEndDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  estimatedStartDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  productId: Scalars['ID']['input'];
  productionCenterId: Scalars['ID']['input'];
  startDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  totalEstimatedWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type ProductionPlanningCreateProductionOrderPositionEventInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  endAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  equipmentId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  issueTypeId?: InputMaybe<Scalars['ID']['input']>;
  observations?: InputMaybe<Scalars['GraphQLString']['input']>;
  processId: Scalars['ID']['input'];
  productionOrderPositionId: Scalars['ID']['input'];
  roomId?: InputMaybe<Scalars['ID']['input']>;
  startAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  status: ProductionPlanningProductionOrderPositionEventStatusEnum;
  totalDuration?: InputMaybe<Scalars['GraphQLInt']['input']>;
  totalWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
  typeStop: ProductionPlanningProductionOrderPositionEventTypeStopEnum;
};

export type ProductionPlanningCreateProductionOrderPositionInput = {
  accountIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  batch?: InputMaybe<Scalars['GraphQLString']['input']>;
  endDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  equipments?: InputMaybe<Scalars['JSON']['input']>;
  id: Scalars['ID']['input'];
  productionOrderHeaderId: Scalars['ID']['input'];
  roomIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  startDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  totalEstimatedWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type ProductionPlanningCreateRoomInput = {
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
  productionCenterId: Scalars['ID']['input'];
};

export type ProductionPlanningEquipment = {
  __typename?: 'ProductionPlanningEquipment';
  /** Timestamp when the equipment was created */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL means active record. When set, record is excluded from normal queries. Used for audit trail and potential recovery. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Collection of format accessories attached to this equipment. For example, sieve meshes with different grain sizes. Each format defines a configuration variant for production. */
  equipmentFormats?: Maybe<Array<Maybe<ProductionPlanningEquipmentFormat>>>;
  /** UUID for equipment */
  id: Scalars['ID']['output'];
  /** Equipment name */
  name: Scalars['GraphQLString']['output'];
  /** Many-to-many relationship defining the processes this equipment can perform. Managed through the production_planning_equipment_process pivot table; processes deleted from the process module no longer surface in equipment reads (the pivot join drops them), though pivot rows are not FK-enforced (per project convention). NULL or empty indicates equipment with no processes assigned yet. Note: production-order-position.equipments snapshots this list at assignment time and does NOT stay in sync with later changes here (by design). */
  processes?: Maybe<Array<Maybe<ProductionPlanningProcess>>>;
  /** Production center object relationship to equipment */
  productionCenter?: Maybe<ProductionPlanningProductionCenter>;
  /** UUID for production center that the equipment belongs to */
  productionCenterId: Scalars['ID']['output'];
  /** Room relationship to equipment */
  room?: Maybe<ProductionPlanningRoom>;
  /** UUID for room that the equipment belongs to */
  roomId?: Maybe<Scalars['ID']['output']>;
  /** Sequential numeric identifier for the equipment. Auto-incremented, used for human-readable references and ordering. Complements UUID primary key for database operations. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Type of equipment, can be mobile or stationary */
  type: ProductionPlanningEquipmentTypeEnum;
  /** Timestamp when the equipment was last updated */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type ProductionPlanningEquipmentFormat = {
  __typename?: 'ProductionPlanningEquipmentFormat';
  /** Timestamp when the equipment format was created */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL means active record. When set, record is excluded from normal queries. Used for audit trail and potential recovery. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Equipment that owns this format accessory */
  equipment?: Maybe<ProductionPlanningEquipment>;
  /** UUID for equipment that this format belongs to */
  equipmentId: Scalars['ID']['output'];
  /** UUID for equipment format */
  id: Scalars['ID']['output'];
  /** Equipment format name. Identifies the accessory or configuration variant, such as mesh size for a sieve or die specification for a press. */
  name: Scalars['GraphQLString']['output'];
  /** Sequential numeric identifier for the equipment format. Auto-incremented, used for human-readable references and ordering. Complements UUID primary key for database operations. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp when the equipment format was last updated */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type ProductionPlanningEquipmentProcess = {
  __typename?: 'ProductionPlanningEquipmentProcess';
  equipment?: Maybe<ProductionPlanningEquipment>;
  equipmentId: Scalars['ID']['output'];
  process?: Maybe<ProductionPlanningProcess>;
  processId: Scalars['ID']['output'];
};

export enum ProductionPlanningEquipmentTypeEnum {
  MOBILE = 'MOBILE',
  STATIONARY = 'STATIONARY'
}

export type ProductionPlanningIssueType = {
  __typename?: 'ProductionPlanningIssueType';
  /** Timestamp when the issue type was created */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp when the issue type was deleted */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** UUID for issue type */
  id: Scalars['ID']['output'];
  /** Issue type name */
  name: Scalars['GraphQLString']['output'];
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp when the issue type was last updated */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

/**
 * Minimal iam account projection returned by the get-operator-accounts additionalApi — the
 * operators holding the runtime-configured "operator" role (tools key-value port), NOT the full
 * IamAccount graphql model. See @bridges/production-planning/operator-account/ports.
 */
export type ProductionPlanningOperatorAccount = {
  __typename?: 'ProductionPlanningOperatorAccount';
  email?: Maybe<Scalars['GraphQLString']['output']>;
  id: Scalars['ID']['output'];
  name?: Maybe<Scalars['GraphQLString']['output']>;
  surname?: Maybe<Scalars['GraphQLString']['output']>;
  username: Scalars['GraphQLString']['output'];
};

export type ProductionPlanningProcess = {
  __typename?: 'ProductionPlanningProcess';
  /** Timestamp when the process was created */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp when the process was deleted */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** UUID for process */
  id: Scalars['ID']['output'];
  /** Indicates if equipment is required for the process */
  isEquipmentRequired: Scalars['GraphQLBoolean']['output'];
  /** Indicates if weight measurement is required for the process */
  isWeightRequired: Scalars['GraphQLBoolean']['output'];
  /** Process name */
  name: Scalars['GraphQLString']['output'];
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp when the process was last updated */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type ProductionPlanningProduct = {
  __typename?: 'ProductionPlanningProduct';
  /** Timestamp when the product was created */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL means active record. When set, record is excluded from normal queries. Used for audit trail and potential recovery. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** UUID for product */
  id: Scalars['ID']['output'];
  /** Product name or title. Human-readable identifier used in production orders and manufacturing records. Should be descriptive enough to distinguish between product variants. */
  name: Scalars['GraphQLString']['output'];
  /** Product reference or code. Human-readable identifier used in production orders and manufacturing records. */
  reference: Scalars['GraphQLString']['output'];
  /** Sequential numeric identifier for the product. Auto-incremented, used for human-readable references and ordering. Complements UUID primary key for database operations. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp when the product was last updated */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type ProductionPlanningProductionCenter = {
  __typename?: 'ProductionPlanningProductionCenter';
  /** Timestamp when the production center was created */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp when the production center was deleted */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** UUID for production center */
  id: Scalars['ID']['output'];
  /** Product center name */
  name: Scalars['GraphQLString']['output'];
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp when the production center was last updated */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type ProductionPlanningProductionOrderHeader = {
  __typename?: 'ProductionPlanningProductionOrderHeader';
  /** Unique alphanumeric code identifying the production order header. Auto-generated by database trigger with format YYYY/NNNN (e.g., 2026/0001). Resets counter each year. */
  code?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp when the production order header was created. Automatically set by the system on record creation. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL means active record. When set, record is excluded from normal queries. Used for audit trail and potential recovery. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Actual date and time when production completed. NULL indicates production is not yet finished. Must be after startDate when both are set. */
  endDate?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Estimated date when production is planned to complete. NULL indicates not yet scheduled. Must be after estimatedStartDate when both are set. */
  estimatedEndDate?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Estimated date when production is planned to begin. NULL indicates not yet scheduled. Used for capacity planning and resource allocation. */
  estimatedStartDate?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Unique identifier for the production order header. UUID v4 format, generated automatically on creation. */
  id: Scalars['ID']['output'];
  /** List of positions associated with order header */
  positions?: Maybe<Array<Maybe<ProductionPlanningProductionOrderPosition>>>;
  /** Product relationship to order header */
  product?: Maybe<ProductionPlanningProduct>;
  /** Reference to the product being manufactured in this production order. Links to ProductionPlanningProduct entity for product specifications. */
  productId: Scalars['ID']['output'];
  /** Production center where this order is manufactured */
  productionCenter?: Maybe<ProductionPlanningProductionCenter>;
  /** Reference to the production center where this order will be manufactured. Links to ProductionPlanningProductionCenter entity. Each order belongs to exactly one production center. */
  productionCenterId: Scalars['ID']['output'];
  /** Sequential numeric identifier for the production order header. Auto-incremented, used for human-readable references and ordering. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Actual date and time when production started. NULL indicates production has not yet begun. Set when production order transitions to in-progress status. */
  startDate?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Current workflow status of the production order. PENDING: Initial state, awaiting approval or provisioning. PROVISIONED: Materials and resources allocated, ready to begin. CANCELLED: Order terminated, no production will occur. IN_PROGRESS: Currently being manufactured. ON_HOLD: Temporarily paused, awaiting resolution. DONE: Production finished and delivered. Informative lifecycle value: no client sets or modifies it. On create the column default fixes it to PENDING; afterwards only the provision action and backend cascades write it (see BR-PROD-HEADER-008), never a client payload. */
  status: ProductionPlanningProductionOrderHeaderStatusEnum;
  /** Total duration of the production process in seconds. NULL indicates not yet calculated or production not started. Calculated as difference between endDate and startDate, accumulated from position-level events. Used for performance analysis and future planning. */
  totalDuration?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Total estimated weight for this production order in the smallest unit (e.g., grams). NULL indicates weight has not been estimated yet. Used for material planning and logistics preparation. */
  totalEstimatedWeight?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Weight produced during the compacting/granulating processing stage, accumulated across all positions of this order, in the smallest unit (e.g., grams). NULL indicates this processing stage has not yet produced output. Accumulated from position-level events during finish-production, distinct from totalWeight (initial weighing stage). */
  totalProcessedWeight?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Weight registered at the initial weighing stage (`Pesada inicial` process), accumulated across all positions of this order, in the smallest unit (e.g., grams). NULL indicates nothing has been weighed in yet. Accumulated from position-level events during finish-production, distinct from totalProcessedWeight (primary conditioning stage): the gap between the two is the loss of the process. Inherited the legacy name `totalInitialWeight`, which said this out loud. */
  totalWeight?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Timestamp of the last update to the production order header. Automatically updated by the system on any field modification. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export enum ProductionPlanningProductionOrderHeaderStatusEnum {
  CANCELLED = 'CANCELLED',
  DONE = 'DONE',
  IN_PROGRESS = 'IN_PROGRESS',
  ON_HOLD = 'ON_HOLD',
  PENDING = 'PENDING',
  PROVISIONED = 'PROVISIONED'
}

export type ProductionPlanningProductionOrderPosition = {
  __typename?: 'ProductionPlanningProductionOrderPosition';
  /** Many-to-many relationship with IAM accounts representing operators assigned to this production order position. Each position can have multiple operators working on it, and each operator can be assigned to multiple positions. Used for workforce management, shift tracking, and production responsibility assignment. */
  accounts?: Maybe<Array<Maybe<IamAccount>>>;
  /** Batch or lot number assigned to this production position. Used for traceability, quality control, and regulatory compliance. NULL indicates batch not yet assigned. */
  batch?: Maybe<Scalars['GraphQLString']['output']>;
  /** Unique alphanumeric code identifying the production order position. Business-level identifier for tracking individual batches within an order. Example: PO-2026-001234-001 */
  code?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp when the production order position was created. Automatically set by the system on record creation. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL means active record. When set, record is excluded from normal queries. Used for audit trail and potential recovery. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Actual date and time when production completed for this specific position/batch. NULL indicates production is not yet finished. Must be after startDate when both are set. */
  endDate?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Equipments pieces are assigned to this production order position. A position can use multiple equipment items during production (e.g., mixer, dryer, packaging machine). NULL or empty indicates no equipment assigned yet. Used for tracking resource allocation, scheduling, and production capacity planning.Snapshot del momento de asignación: la lista de `equipmentProcesses` se copia desde `equipment.processes` al asignar el equipo al position y NO se sincroniza automáticamente si los procesos del `equipment` cambian después. Para refrescar el snapshot, reasignar el equipo al position.Shape del JSON (TypeScript):```tstype PositionEquipments = Array<{ equipmentId: string; equipmentName: string; equipmentFormatId: string | null; equipmentFormatName: string | null; equipmentProcesses: Array<{ id: string; name: string; rowId: number; isWeightRequired: boolean; isEquipmentRequired: boolean; }>;}>;``` */
  equipments?: Maybe<Scalars['JSON']['output']>;
  /** One-to-many relationship with production events. Each position has a chronological log of manufacturing events (weighings, operations, stops) used for traceability and duration/yield tracking. */
  events?: Maybe<Array<Maybe<ProductionPlanningProductionOrderPositionEvent>>>;
  /** Unique identifier for the production order position. UUID v4 format, generated automatically on creation. */
  id: Scalars['ID']['output'];
  /** Production order header relationship to position */
  productionOrderHeader?: Maybe<ProductionPlanningProductionOrderHeader>;
  /** Reference to the parent production order header. Links this position to its parent order, enabling hierarchical tracking of production batches. */
  productionOrderHeaderId: Scalars['ID']['output'];
  /** Array of rooms are assigned to this production order position. A position can use multiple rooms during production (e.g., mixing in one room, packaging in another). NULL or empty indicates no rooms assigned yet. Used for tracking resource allocation and production flow across facilities. */
  roomIds?: Maybe<Array<Scalars['ID']['output']>>;
  /** Sequential numeric identifier for the production order position. Auto-incremented, used for human-readable references and ordering within the production order. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Actual date and time when production started for this specific position/batch. NULL indicates production has not yet begun. Set when position transitions to in-progress status. */
  startDate?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Current workflow status of the production order position. PENDING: Initial state, awaiting resource allocation. IN_PROGRESS: Currently being manufactured. ON_HOLD: Temporarily paused due to issues or resource constraints. DONE: Production completed for this batch. Note: Position status is a subset of header status; provisioning and cancellation are managed at parent order level. */
  status: ProductionPlanningProductionOrderPositionStatusEnum;
  /** Total duration of the production process for this position in seconds. NULL indicates not yet calculated or production not started. Calculated as difference between endAt and startAt at finalize time, accumulated across events. Used for performance analysis and future batch planning. */
  totalDuration?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Total estimated weight for this position in the smallest unit (e.g., grams). NULL indicates weight has not been estimated yet. Used for material planning specific to this batch. */
  totalEstimatedWeight?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Total weight processed for this position in the smallest unit (e.g., grams). NULL indicates processing has not been completed or measured. Used for calculating processing efficiency and yield rates. */
  totalProcessedWeight?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Actual total weight produced for this position in the smallest unit (e.g., grams). NULL indicates production has not been completed or weighed. Updated upon completion or during production progress tracking. */
  totalWeight?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Timestamp of the last update to the production order position. Automatically updated by the system on any field modification. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type ProductionPlanningProductionOrderPositionEvent = {
  __typename?: 'ProductionPlanningProductionOrderPositionEvent';
  /** Account (operator) relationship to production order position event */
  account?: Maybe<IamAccount>;
  /** Reference to the IAM account representing the operator who performed this event. Cross-bounded-context relationship to the iam bounded context, used for operator attribution and traceability of production activity. */
  accountId?: Maybe<Scalars['ID']['output']>;
  /** Timestamp when the production order position was created. Automatically set by the system on record creation. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL means active record. When set, record is excluded from normal queries. Used for audit trail and potential recovery. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Actual date when production completed for this specific position/batch. NULL indicates production is not yet finished. Must be after startDate when both are set. */
  endAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Equipment relationship to production order position event */
  equipment?: Maybe<ProductionPlanningEquipment>;
  /** UUID for equipment that the production order position is assigned to. Used for scheduling, resource allocation, and tracking equipment utilization. */
  equipmentId?: Maybe<Scalars['ID']['output']>;
  /** Unique identifier for the production order position. UUID v4 format, generated automatically on creation. */
  id: Scalars['ID']['output'];
  /** Issue type relationship to production order position event */
  issueType?: Maybe<ProductionPlanningIssueType>;
  /** Reference to the type of issue that motivated this event finalization.Only meaningful when typeStop = ISSUE and the operator picked a predefinedissue type; in other branches (or when the operator selected "Otras") itremains null and the qualitative reason lives in observations. Enablesstructured reporting and grouping of stoppages by issue type instead ofrelying on free-form observations text. */
  issueTypeId?: Maybe<Scalars['ID']['output']>;
  /** Free-form text field for recording any observations, notes, or comments related to this production order position. Can include details about issues encountered, quality notes, or other relevant information for operators and planners. */
  observations?: Maybe<Scalars['GraphQLString']['output']>;
  /** Type of production process performed in this event */
  process?: Maybe<ProductionPlanningProcess>;
  /** Reference to the production process type being performed in this event(e.g., initial weighing, compacting, granulating, sieving, mixing,grinding, primary/secondary packaging, cleaning, assembly, maintenance).Determines whether weighing is required before starting and whetherequipment is needed. */
  processId: Scalars['ID']['output'];
  /** Production order position relationship to event */
  productionOrderPosition?: Maybe<ProductionPlanningProductionOrderPosition>;
  /** Reference to the parent production order position. Links this event to its parent position, enabling hierarchical tracking of production batches. */
  productionOrderPositionId: Scalars['ID']['output'];
  /** Room relationship to production order position event */
  room?: Maybe<ProductionPlanningRoom>;
  /** UUID for room that the production order position is assigned to. Used for scheduling and resource allocation. */
  roomId?: Maybe<Scalars['ID']['output']>;
  /** Sequential numeric identifier for the production order position. Auto-incremented, used for human-readable references and ordering within the production order. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Actual date when production started for this specific position/batch. NULL indicates production has not yet begun. Set when position transitions to in-progress status. */
  startAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Current workflow status of the production order position. PENDING: Initial state, awaiting resource allocation. IN_PROGRESS: Currently being manufactured. ON_HOLD: Temporarily paused due to issues or resource constraints. DONE: Production completed for this batch. Note: Position status is a subset of header status; provisioning and cancellation are managed at parent order level. */
  status: ProductionPlanningProductionOrderPositionEventStatusEnum;
  /** Total duration of the production process for this position in seconds. NULL indicates not yet calculated or production not started. Calculated as difference between endAt and startAt at finalize time. Used for performance analysis and future batch planning. */
  totalDuration?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Actual total weight produced for this position in the smallest unit (e.g., grams). NULL indicates production has not been completed or weighed. Updated upon completion or during production progress tracking. */
  totalWeight?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Types of justification for completion of the production process. WORK_STOP: Production stopped due to end of shift or scheduled downtime. ISSUE: A problem has been identified that requires attention. PROCESS_COMPLETED: Production process completed for this batch. OTHER: Any other status not covered by the above options. Used for reporting and analysis of production performance and issues. */
  typeStop: ProductionPlanningProductionOrderPositionEventTypeStopEnum;
  /** Timestamp of the last update to the production order position. Automatically updated by the system on any field modification. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export enum ProductionPlanningProductionOrderPositionEventStatusEnum {
  DONE = 'DONE',
  IN_PROGRESS = 'IN_PROGRESS'
}

export enum ProductionPlanningProductionOrderPositionEventTypeStopEnum {
  ISSUE = 'ISSUE',
  OTHER = 'OTHER',
  PROCESS_COMPLETED = 'PROCESS_COMPLETED',
  WORK_STOP = 'WORK_STOP'
}

export enum ProductionPlanningProductionOrderPositionStatusEnum {
  DONE = 'DONE',
  IN_PROGRESS = 'IN_PROGRESS',
  ON_HOLD = 'ON_HOLD',
  PENDING = 'PENDING'
}

export type ProductionPlanningRoom = {
  __typename?: 'ProductionPlanningRoom';
  /** Timestamp when the room was created */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp when the room was deleted */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** UUID for room */
  id: Scalars['ID']['output'];
  /** Room name */
  name: Scalars['GraphQLString']['output'];
  /** Production center object relationship to room */
  productionCenter?: Maybe<ProductionPlanningProductionCenter>;
  /** UUID for production center that the room belongs to */
  productionCenterId: Scalars['ID']['output'];
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp when the room was last updated */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type ProductionPlanningUpdateAccountProductionOrderPositionByIdInput = {
  accountId: Scalars['ID']['input'];
  productionOrderPositionId: Scalars['ID']['input'];
};

export type ProductionPlanningUpdateAccountsProductionOrderPositionsInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  productionOrderPositionId?: InputMaybe<Scalars['ID']['input']>;
};

export type ProductionPlanningUpdateEquipmentByIdInput = {
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  processIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  productionCenterId?: InputMaybe<Scalars['ID']['input']>;
  roomId?: InputMaybe<Scalars['ID']['input']>;
  type?: InputMaybe<ProductionPlanningEquipmentTypeEnum>;
};

export type ProductionPlanningUpdateEquipmentFormatByIdInput = {
  equipmentId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ProductionPlanningUpdateEquipmentFormatsInput = {
  equipmentId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ProductionPlanningUpdateEquipmentProcessByIdInput = {
  equipmentId: Scalars['ID']['input'];
  processId: Scalars['ID']['input'];
};

export type ProductionPlanningUpdateEquipmentsInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  processIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  productionCenterId?: InputMaybe<Scalars['ID']['input']>;
  roomId?: InputMaybe<Scalars['ID']['input']>;
  type?: InputMaybe<ProductionPlanningEquipmentTypeEnum>;
};

export type ProductionPlanningUpdateEquipmentsProcessesInput = {
  equipmentId?: InputMaybe<Scalars['ID']['input']>;
  processId?: InputMaybe<Scalars['ID']['input']>;
};

export type ProductionPlanningUpdateIssueTypeByIdInput = {
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ProductionPlanningUpdateIssueTypesInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ProductionPlanningUpdateProcessByIdInput = {
  id: Scalars['ID']['input'];
  isEquipmentRequired?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isWeightRequired?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ProductionPlanningUpdateProcessesInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  isEquipmentRequired?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isWeightRequired?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ProductionPlanningUpdateProductByIdInput = {
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  reference?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ProductionPlanningUpdateProductionCenterByIdInput = {
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ProductionPlanningUpdateProductionCentersInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ProductionPlanningUpdateProductionOrderHeaderByIdInput = {
  endDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  estimatedEndDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  estimatedStartDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  productId?: InputMaybe<Scalars['ID']['input']>;
  productionCenterId?: InputMaybe<Scalars['ID']['input']>;
  startDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  totalEstimatedWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type ProductionPlanningUpdateProductionOrderHeadersInput = {
  endDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  estimatedEndDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  estimatedStartDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  productId?: InputMaybe<Scalars['ID']['input']>;
  productionCenterId?: InputMaybe<Scalars['ID']['input']>;
  startDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  totalEstimatedWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type ProductionPlanningUpdateProductionOrderPositionByIdInput = {
  accountIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  batch?: InputMaybe<Scalars['GraphQLString']['input']>;
  endDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  equipments?: InputMaybe<Scalars['JSON']['input']>;
  id: Scalars['ID']['input'];
  productionOrderHeaderId?: InputMaybe<Scalars['ID']['input']>;
  roomIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  startDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  totalEstimatedWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type ProductionPlanningUpdateProductionOrderPositionEventByIdInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  endAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  equipmentId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  issueTypeId?: InputMaybe<Scalars['ID']['input']>;
  observations?: InputMaybe<Scalars['GraphQLString']['input']>;
  processId?: InputMaybe<Scalars['ID']['input']>;
  productionOrderPositionId?: InputMaybe<Scalars['ID']['input']>;
  roomId?: InputMaybe<Scalars['ID']['input']>;
  startAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  status?: InputMaybe<ProductionPlanningProductionOrderPositionEventStatusEnum>;
  totalDuration?: InputMaybe<Scalars['GraphQLInt']['input']>;
  totalWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
  typeStop?: InputMaybe<ProductionPlanningProductionOrderPositionEventTypeStopEnum>;
};

export type ProductionPlanningUpdateProductionOrderPositionEventsInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  endAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  equipmentId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  issueTypeId?: InputMaybe<Scalars['ID']['input']>;
  observations?: InputMaybe<Scalars['GraphQLString']['input']>;
  processId?: InputMaybe<Scalars['ID']['input']>;
  productionOrderPositionId?: InputMaybe<Scalars['ID']['input']>;
  roomId?: InputMaybe<Scalars['ID']['input']>;
  startAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  status?: InputMaybe<ProductionPlanningProductionOrderPositionEventStatusEnum>;
  totalDuration?: InputMaybe<Scalars['GraphQLInt']['input']>;
  totalWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
  typeStop?: InputMaybe<ProductionPlanningProductionOrderPositionEventTypeStopEnum>;
};

export type ProductionPlanningUpdateProductionOrderPositionsInput = {
  accountIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  batch?: InputMaybe<Scalars['GraphQLString']['input']>;
  endDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  equipments?: InputMaybe<Scalars['JSON']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  productionOrderHeaderId?: InputMaybe<Scalars['ID']['input']>;
  roomIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  startDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  totalEstimatedWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type ProductionPlanningUpdateProductsInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  reference?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ProductionPlanningUpdateRoomByIdInput = {
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  productionCenterId?: InputMaybe<Scalars['ID']['input']>;
};

export type ProductionPlanningUpdateRoomsInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  productionCenterId?: InputMaybe<Scalars['ID']['input']>;
};

export type Query = {
  __typename?: 'Query';
  businessPartnerPortalFindBusinessPartner?: Maybe<BusinessPartnerPortalBusinessPartner>;
  businessPartnerPortalFindBusinessPartnerById?: Maybe<BusinessPartnerPortalBusinessPartner>;
  businessPartnerPortalFindByIdPartnerContactTenant: Array<Maybe<BusinessPartnerPortalPartnerContact>>;
  businessPartnerPortalFindByIdSupplierDocumentTenant: Array<Maybe<BusinessPartnerPortalSupplierDocument>>;
  businessPartnerPortalFindLegalEntity?: Maybe<BusinessPartnerPortalLegalEntity>;
  businessPartnerPortalFindLegalEntityById?: Maybe<BusinessPartnerPortalLegalEntity>;
  businessPartnerPortalFindOperationType?: Maybe<BusinessPartnerPortalOperationType>;
  businessPartnerPortalFindOperationTypeById?: Maybe<BusinessPartnerPortalOperationType>;
  businessPartnerPortalFindPartnerContact?: Maybe<BusinessPartnerPortalPartnerContact>;
  businessPartnerPortalFindPartnerContactById?: Maybe<BusinessPartnerPortalPartnerContact>;
  businessPartnerPortalFindPaymentCollectionMode?: Maybe<BusinessPartnerPortalPaymentCollectionMode>;
  businessPartnerPortalFindPaymentCollectionModeById?: Maybe<BusinessPartnerPortalPaymentCollectionMode>;
  businessPartnerPortalFindPaymentMode?: Maybe<BusinessPartnerPortalPaymentMode>;
  businessPartnerPortalFindPaymentModeById?: Maybe<BusinessPartnerPortalPaymentMode>;
  businessPartnerPortalFindPurchaseInvoiceHeader?: Maybe<BusinessPartnerPortalPurchaseInvoiceHeader>;
  businessPartnerPortalFindPurchaseInvoiceHeaderById?: Maybe<BusinessPartnerPortalPurchaseInvoiceHeader>;
  businessPartnerPortalFindPurchaseInvoicePosition?: Maybe<BusinessPartnerPortalPurchaseInvoicePosition>;
  businessPartnerPortalFindPurchaseInvoicePositionById?: Maybe<BusinessPartnerPortalPurchaseInvoicePosition>;
  businessPartnerPortalFindSalesInvoiceHeader?: Maybe<BusinessPartnerPortalSalesInvoiceHeader>;
  businessPartnerPortalFindSalesInvoiceHeaderById?: Maybe<BusinessPartnerPortalSalesInvoiceHeader>;
  businessPartnerPortalFindSalesInvoicePosition?: Maybe<BusinessPartnerPortalSalesInvoicePosition>;
  businessPartnerPortalFindSalesInvoicePositionById?: Maybe<BusinessPartnerPortalSalesInvoicePosition>;
  businessPartnerPortalFindSupplierDocument?: Maybe<BusinessPartnerPortalSupplierDocument>;
  businessPartnerPortalFindSupplierDocumentById?: Maybe<BusinessPartnerPortalSupplierDocument>;
  businessPartnerPortalGetBusinessPartners: Array<Maybe<BusinessPartnerPortalBusinessPartner>>;
  businessPartnerPortalGetLegalEntities: Array<Maybe<BusinessPartnerPortalLegalEntity>>;
  businessPartnerPortalGetOperationTypes: Array<Maybe<BusinessPartnerPortalOperationType>>;
  businessPartnerPortalGetPartnerContacts: Array<Maybe<BusinessPartnerPortalPartnerContact>>;
  businessPartnerPortalGetPaymentCollectionModes: Array<Maybe<BusinessPartnerPortalPaymentCollectionMode>>;
  businessPartnerPortalGetPaymentModes: Array<Maybe<BusinessPartnerPortalPaymentMode>>;
  businessPartnerPortalGetPurchaseInvoiceHeaders: Array<Maybe<BusinessPartnerPortalPurchaseInvoiceHeader>>;
  businessPartnerPortalGetPurchaseInvoicePositions: Array<Maybe<BusinessPartnerPortalPurchaseInvoicePosition>>;
  businessPartnerPortalGetSalesInvoiceHeaders: Array<Maybe<BusinessPartnerPortalSalesInvoiceHeader>>;
  businessPartnerPortalGetSalesInvoicePositions: Array<Maybe<BusinessPartnerPortalSalesInvoicePosition>>;
  businessPartnerPortalGetSupplierDocuments: Array<Maybe<BusinessPartnerPortalSupplierDocument>>;
  businessPartnerPortalPaginateBusinessPartners: Pagination;
  businessPartnerPortalPaginateLegalEntities: Pagination;
  businessPartnerPortalPaginateOperationTypes: Pagination;
  businessPartnerPortalPaginatePartnerContactTenant: Array<Maybe<BusinessPartnerPortalPartnerContact>>;
  businessPartnerPortalPaginatePartnerContacts: Pagination;
  businessPartnerPortalPaginatePaymentCollectionModes: Pagination;
  businessPartnerPortalPaginatePaymentModes: Pagination;
  businessPartnerPortalPaginatePurchaseInvoiceHeaders: Pagination;
  businessPartnerPortalPaginatePurchaseInvoicePositions: Pagination;
  businessPartnerPortalPaginateSalesInvoiceHeaders: Pagination;
  businessPartnerPortalPaginateSalesInvoicePositions: Pagination;
  businessPartnerPortalPaginateSupplierDocumentTenant: Array<Maybe<BusinessPartnerPortalSupplierDocument>>;
  businessPartnerPortalPaginateSupplierDocuments: Pagination;
  commonAdministrativeAreasCountry: Array<Maybe<CommonCountry>>;
  commonFindAdministrativeAreaLevel1?: Maybe<CommonAdministrativeAreaLevel1>;
  commonFindAdministrativeAreaLevel1ById?: Maybe<CommonAdministrativeAreaLevel1>;
  commonFindAdministrativeAreaLevel2?: Maybe<CommonAdministrativeAreaLevel2>;
  commonFindAdministrativeAreaLevel2ById?: Maybe<CommonAdministrativeAreaLevel2>;
  commonFindAdministrativeAreaLevel3?: Maybe<CommonAdministrativeAreaLevel3>;
  commonFindAdministrativeAreaLevel3ById?: Maybe<CommonAdministrativeAreaLevel3>;
  commonFindCountry?: Maybe<CommonCountry>;
  commonFindCountryById?: Maybe<CommonCountry>;
  commonFindLang?: Maybe<CommonLang>;
  commonFindLangById?: Maybe<CommonLang>;
  commonGetAdministrativeAreasLevel1: Array<Maybe<CommonAdministrativeAreaLevel1>>;
  commonGetAdministrativeAreasLevel2: Array<Maybe<CommonAdministrativeAreaLevel2>>;
  commonGetAdministrativeAreasLevel3: Array<Maybe<CommonAdministrativeAreaLevel3>>;
  commonGetCountries: Array<Maybe<CommonCountry>>;
  commonGetLangs: Array<Maybe<CommonLang>>;
  commonPaginateAdministrativeAreasLevel1: Pagination;
  commonPaginateAdministrativeAreasLevel2: Pagination;
  commonPaginateAdministrativeAreasLevel3: Pagination;
  commonPaginateCountries: Pagination;
  commonPaginateLangs: Pagination;
  coreGetBase64FromFile?: Maybe<Scalars['GraphQLString']['output']>;
  coreGetFallbackLang?: Maybe<CoreLang>;
  coreGetLangs: Array<Maybe<CoreLang>>;
  coreGetSearchKeyLang?: Maybe<CoreSearchKeyLang>;
  dashboardMyLayoutLayout?: Maybe<DashboardLayout>;
  fixtureCountCustomFieldChild?: Maybe<Scalars['Int']['output']>;
  fixtureCountCustomFieldParent?: Maybe<Scalars['Int']['output']>;
  fixtureFindCustomFieldChild?: Maybe<FixtureCustomFieldChild>;
  fixtureFindCustomFieldChildById?: Maybe<FixtureCustomFieldChild>;
  fixtureFindCustomFieldParent?: Maybe<FixtureCustomFieldParent>;
  fixtureFindCustomFieldParentById?: Maybe<FixtureCustomFieldParent>;
  fixtureGetCustomFieldChildren: Array<Maybe<FixtureCustomFieldChild>>;
  fixtureGetCustomFieldParents: Array<Maybe<FixtureCustomFieldParent>>;
  fixtureMaxCustomFieldChild?: Maybe<Scalars['Float']['output']>;
  fixtureMaxCustomFieldParent?: Maybe<Scalars['Float']['output']>;
  fixtureMinCustomFieldChild?: Maybe<Scalars['Float']['output']>;
  fixtureMinCustomFieldParent?: Maybe<Scalars['Float']['output']>;
  fixturePaginateCustomFieldChildren: Pagination;
  fixturePaginateCustomFieldParents: Pagination;
  fixtureSumCustomFieldChild?: Maybe<Scalars['Float']['output']>;
  fixtureSumCustomFieldParent?: Maybe<Scalars['Float']['output']>;
  hello?: Maybe<Scalars['String']['output']>;
  hubFindApp?: Maybe<HubApp>;
  hubFindAppAccount?: Maybe<HubAppAccount>;
  hubFindAppAccountById?: Maybe<HubAppAccount>;
  hubFindAppById?: Maybe<HubApp>;
  hubGetApps: Array<Maybe<HubApp>>;
  hubGetAppsAccounts: Array<Maybe<HubAppAccount>>;
  hubMyPreferencesApp: Array<HubAppPreference>;
  hubPaginateApps: Pagination;
  hubPaginateAppsAccounts: Pagination;
  iamCheckPasswordMeAccount: Array<Maybe<IamAccount>>;
  iamCheckUniqueEmailAccount: Scalars['Boolean']['output'];
  iamCheckUniqueUsernameAccount: Scalars['Boolean']['output'];
  iamCountAccount?: Maybe<Scalars['Int']['output']>;
  iamCountUser?: Maybe<Scalars['Int']['output']>;
  iamFindAccount?: Maybe<IamAccount>;
  iamFindAccountById?: Maybe<IamAccount>;
  iamFindBoundedContext?: Maybe<IamBoundedContext>;
  iamFindBoundedContextById?: Maybe<IamBoundedContext>;
  iamFindPermission?: Maybe<IamPermission>;
  iamFindPermissionById?: Maybe<IamPermission>;
  iamFindPermissionRole?: Maybe<IamPermissionRole>;
  iamFindPermissionRoleById?: Maybe<IamPermissionRole>;
  iamFindRole?: Maybe<IamRole>;
  iamFindRoleAccount?: Maybe<IamRoleAccount>;
  iamFindRoleAccountById?: Maybe<IamRoleAccount>;
  iamFindRoleById?: Maybe<IamRole>;
  iamFindTag?: Maybe<IamTag>;
  iamFindTagById?: Maybe<IamTag>;
  iamFindTenant?: Maybe<IamTenant>;
  iamFindTenantAccount?: Maybe<IamTenantAccount>;
  iamFindTenantAccountById?: Maybe<IamTenantAccount>;
  iamFindTenantById?: Maybe<IamTenant>;
  iamFindUser?: Maybe<IamUser>;
  iamFindUserById?: Maybe<IamUser>;
  iamGetAccounts: Array<Maybe<IamAccount>>;
  iamGetBoundedContexts: Array<Maybe<IamBoundedContext>>;
  iamGetPermissions: Array<Maybe<IamPermission>>;
  iamGetPermissionsRoles: Array<Maybe<IamPermissionRole>>;
  iamGetRoles: Array<Maybe<IamRole>>;
  iamGetRolesAccounts: Array<Maybe<IamRoleAccount>>;
  iamGetTags: Array<Maybe<IamTag>>;
  iamGetTenants: Array<Maybe<IamTenant>>;
  iamGetTenantsAccounts: Array<Maybe<IamTenantAccount>>;
  iamGetUsers: Array<Maybe<IamUser>>;
  iamGetWithTenantConstraintTenants: Array<Maybe<IamTenant>>;
  iamMeAccount: IamAccount;
  iamPaginateAccounts: Pagination;
  iamPaginateBoundedContexts: Pagination;
  iamPaginatePermissions: Pagination;
  iamPaginatePermissionsRoles: Pagination;
  iamPaginateRoles: Pagination;
  iamPaginateRolesAccounts: Pagination;
  iamPaginateTags: Pagination;
  iamPaginateTenants: Pagination;
  iamPaginateTenantsAccounts: Pagination;
  iamPaginateUsers: Pagination;
  iamPaginateWithTenantConstraintAccounts: Array<Maybe<IamAccount>>;
  iamPaginateWithTenantConstraintTenants: Array<Maybe<IamTenant>>;
  northwindFindShipment?: Maybe<NorthwindShipment>;
  northwindFindShipmentById?: Maybe<NorthwindShipment>;
  northwindGetShipments: Array<Maybe<NorthwindShipment>>;
  northwindPaginateShipments: Pagination;
  oAuthCountAccessToken?: Maybe<Scalars['Int']['output']>;
  oAuthFindAccessToken?: Maybe<OAuthAccessToken>;
  oAuthFindAccessTokenById?: Maybe<OAuthAccessToken>;
  oAuthFindApplication?: Maybe<OAuthApplication>;
  oAuthFindApplicationById?: Maybe<OAuthApplication>;
  oAuthFindApplicationClient?: Maybe<OAuthApplicationClient>;
  oAuthFindApplicationClientById?: Maybe<OAuthApplicationClient>;
  oAuthFindAuthorizationCode?: Maybe<OAuthAuthorizationCode>;
  oAuthFindAuthorizationCodeById?: Maybe<OAuthAuthorizationCode>;
  oAuthFindClient?: Maybe<OAuthClient>;
  oAuthFindClientById?: Maybe<OAuthClient>;
  oAuthFindCredential?: Maybe<OAuthCredential>;
  oAuthFindCredentialById?: Maybe<OAuthCredential>;
  oAuthFindRefreshToken?: Maybe<OAuthRefreshToken>;
  oAuthFindRefreshTokenById?: Maybe<OAuthRefreshToken>;
  oAuthFindScope?: Maybe<OAuthScope>;
  oAuthFindScopeById?: Maybe<OAuthScope>;
  oAuthGetAccessTokens: Array<Maybe<OAuthAccessToken>>;
  oAuthGetApplications: Array<Maybe<OAuthApplication>>;
  oAuthGetApplicationsClients: Array<Maybe<OAuthApplicationClient>>;
  oAuthGetAuthorizationCodes: Array<Maybe<OAuthAuthorizationCode>>;
  oAuthGetClients: Array<Maybe<OAuthClient>>;
  oAuthGetCredentials: Array<Maybe<OAuthCredential>>;
  oAuthGetRefreshTokens: Array<Maybe<OAuthRefreshToken>>;
  oAuthGetScopes: Array<Maybe<OAuthScope>>;
  oAuthPaginateAccessTokens: Pagination;
  oAuthPaginateApplications: Pagination;
  oAuthPaginateApplicationsClients: Pagination;
  oAuthPaginateAuthorizationCodes: Pagination;
  oAuthPaginateClients: Pagination;
  oAuthPaginateCredentials: Pagination;
  oAuthPaginateRefreshTokens: Pagination;
  oAuthPaginateScopes: Pagination;
  partnerFindPartnerReplica?: Maybe<PartnerPartnerReplica>;
  partnerFindPartnerReplicaById?: Maybe<PartnerPartnerReplica>;
  partnerGetPartnerReplicas: Array<Maybe<PartnerPartnerReplica>>;
  partnerPaginatePartnerReplicas: Pagination;
  productionPlanningFindAccountProductionOrderPosition?: Maybe<ProductionPlanningAccountProductionOrderPosition>;
  productionPlanningFindAccountProductionOrderPositionById?: Maybe<ProductionPlanningAccountProductionOrderPosition>;
  productionPlanningFindEquipment?: Maybe<ProductionPlanningEquipment>;
  productionPlanningFindEquipmentById?: Maybe<ProductionPlanningEquipment>;
  productionPlanningFindEquipmentFormat?: Maybe<ProductionPlanningEquipmentFormat>;
  productionPlanningFindEquipmentFormatById?: Maybe<ProductionPlanningEquipmentFormat>;
  productionPlanningFindEquipmentProcess?: Maybe<ProductionPlanningEquipmentProcess>;
  productionPlanningFindEquipmentProcessById?: Maybe<ProductionPlanningEquipmentProcess>;
  productionPlanningFindIssueType?: Maybe<ProductionPlanningIssueType>;
  productionPlanningFindIssueTypeById?: Maybe<ProductionPlanningIssueType>;
  productionPlanningFindProcess?: Maybe<ProductionPlanningProcess>;
  productionPlanningFindProcessById?: Maybe<ProductionPlanningProcess>;
  productionPlanningFindProduct?: Maybe<ProductionPlanningProduct>;
  productionPlanningFindProductById?: Maybe<ProductionPlanningProduct>;
  productionPlanningFindProductionCenter?: Maybe<ProductionPlanningProductionCenter>;
  productionPlanningFindProductionCenterById?: Maybe<ProductionPlanningProductionCenter>;
  productionPlanningFindProductionOrderHeader?: Maybe<ProductionPlanningProductionOrderHeader>;
  productionPlanningFindProductionOrderHeaderById?: Maybe<ProductionPlanningProductionOrderHeader>;
  productionPlanningFindProductionOrderPosition?: Maybe<ProductionPlanningProductionOrderPosition>;
  productionPlanningFindProductionOrderPositionById?: Maybe<ProductionPlanningProductionOrderPosition>;
  productionPlanningFindProductionOrderPositionEvent?: Maybe<ProductionPlanningProductionOrderPositionEvent>;
  productionPlanningFindProductionOrderPositionEventById?: Maybe<ProductionPlanningProductionOrderPositionEvent>;
  productionPlanningFindRoom?: Maybe<ProductionPlanningRoom>;
  productionPlanningFindRoomById?: Maybe<ProductionPlanningRoom>;
  productionPlanningGetAccountsProductionOrderPositions: Array<Maybe<ProductionPlanningAccountProductionOrderPosition>>;
  productionPlanningGetEquipmentFormats: Array<Maybe<ProductionPlanningEquipmentFormat>>;
  productionPlanningGetEquipments: Array<Maybe<ProductionPlanningEquipment>>;
  productionPlanningGetEquipmentsProcesses: Array<Maybe<ProductionPlanningEquipmentProcess>>;
  productionPlanningGetEventsByAccountProductionOrderPositionEvent: Array<Maybe<ProductionPlanningProductionOrderPositionEvent>>;
  productionPlanningGetIssueTypes: Array<Maybe<ProductionPlanningIssueType>>;
  productionPlanningGetOperatorAccountsProductionOrderPosition: Array<Maybe<ProductionPlanningOperatorAccount>>;
  productionPlanningGetProcesses: Array<Maybe<ProductionPlanningProcess>>;
  productionPlanningGetProcessesProductionOrderPosition: Array<Maybe<ProductionPlanningProcess>>;
  productionPlanningGetProductionCenters: Array<Maybe<ProductionPlanningProductionCenter>>;
  productionPlanningGetProductionOrderHeaders: Array<Maybe<ProductionPlanningProductionOrderHeader>>;
  productionPlanningGetProductionOrderPositionEvents: Array<Maybe<ProductionPlanningProductionOrderPositionEvent>>;
  productionPlanningGetProductionOrderPositions: Array<Maybe<ProductionPlanningProductionOrderPosition>>;
  productionPlanningGetProducts: Array<Maybe<ProductionPlanningProduct>>;
  productionPlanningGetRooms: Array<Maybe<ProductionPlanningRoom>>;
  productionPlanningPaginateAccountsProductionOrderPositions: Pagination;
  productionPlanningPaginateEquipmentFormats: Pagination;
  productionPlanningPaginateEquipments: Pagination;
  productionPlanningPaginateEquipmentsProcesses: Pagination;
  productionPlanningPaginateIssueTypes: Pagination;
  productionPlanningPaginateProcesses: Pagination;
  productionPlanningPaginateProductionCenters: Pagination;
  productionPlanningPaginateProductionOrderHeaders: Pagination;
  productionPlanningPaginateProductionOrderPositionEvents: Pagination;
  productionPlanningPaginateProductionOrderPositions: Pagination;
  productionPlanningPaginateProducts: Pagination;
  productionPlanningPaginateRooms: Pagination;
  queueManagerFindJob?: Maybe<QueueManagerJob>;
  queueManagerFindQueue?: Maybe<QueueManagerQueueSummary>;
  queueManagerGetMetrics: QueueManagerMetrics;
  queueManagerGetQueues: Array<QueueManagerQueueSummary>;
  queueManagerGetRedisStats: QueueManagerRedisStats;
  queueManagerPaginateJobs: QueueManagerPaginatedJobs;
  reportingFindReport?: Maybe<ReportingReport>;
  reportingFindReportById?: Maybe<ReportingReport>;
  reportingFindReportCategory?: Maybe<ReportingReportCategory>;
  reportingFindReportCategoryById?: Maybe<ReportingReportCategory>;
  reportingFindReportFavorite?: Maybe<ReportingReportFavorite>;
  reportingFindReportFavoriteById?: Maybe<ReportingReportFavorite>;
  reportingGetReportCategories: Array<Maybe<ReportingReportCategory>>;
  reportingGetReportingCatalogReport: Array<Maybe<ReportingReport>>;
  reportingGetReports: Array<Maybe<ReportingReport>>;
  reportingGetReportsFavorites: Array<Maybe<ReportingReportFavorite>>;
  reportingPaginateReportCategories: Pagination;
  reportingPaginateReports: Pagination;
  reportingPaginateReportsFavorites: Pagination;
  sapIntegrationFindSapEventLog?: Maybe<SapIntegrationSapEventLog>;
  sapIntegrationFindSapEventLogById?: Maybe<SapIntegrationSapEventLog>;
  sapIntegrationFindSapSyncError?: Maybe<SapIntegrationSapSyncError>;
  sapIntegrationFindSapSyncErrorById?: Maybe<SapIntegrationSapSyncError>;
  sapIntegrationFindSapSyncState?: Maybe<SapIntegrationSapSyncState>;
  sapIntegrationFindSapSyncStateById?: Maybe<SapIntegrationSapSyncState>;
  sapIntegrationGetSapEventLogs: Array<Maybe<SapIntegrationSapEventLog>>;
  sapIntegrationGetSapSyncErrors: Array<Maybe<SapIntegrationSapSyncError>>;
  sapIntegrationGetSapSyncStates: Array<Maybe<SapIntegrationSapSyncState>>;
  sapIntegrationPaginateSapEventLogs: Pagination;
  sapIntegrationPaginateSapSyncErrors: Pagination;
  sapIntegrationPaginateSapSyncStates: Pagination;
  storageAccountGetBase64FileFileManager?: Maybe<StorageAccountFileManagerBase64>;
  storageAccountGetBase64FilesFileManager?: Maybe<Array<Maybe<StorageAccountFileManagerBase64>>>;
  toolsFindCustomFieldDefinition?: Maybe<ToolsCustomFieldDefinition>;
  toolsFindCustomFieldDefinitionById?: Maybe<ToolsCustomFieldDefinition>;
  toolsFindCustomFieldEntity?: Maybe<ToolsCustomFieldEntity>;
  toolsFindCustomFieldEntityById?: Maybe<ToolsCustomFieldEntity>;
  toolsFindCustomFieldGroup?: Maybe<ToolsCustomFieldGroup>;
  toolsFindCustomFieldGroupById?: Maybe<ToolsCustomFieldGroup>;
  toolsFindCustomFieldOption?: Maybe<ToolsCustomFieldOption>;
  toolsFindCustomFieldOptionById?: Maybe<ToolsCustomFieldOption>;
  toolsFindKeyValue?: Maybe<ToolsKeyValue>;
  toolsFindKeyValueById?: Maybe<ToolsKeyValue>;
  toolsFindMigration?: Maybe<ToolsMigration>;
  toolsFindMigrationById?: Maybe<ToolsMigration>;
  toolsFindProcedure?: Maybe<ToolsProcedure>;
  toolsFindProcedureById?: Maybe<ToolsProcedure>;
  toolsGetCustomFieldDefinitions: Array<Maybe<ToolsCustomFieldDefinition>>;
  toolsGetCustomFieldEntities: Array<Maybe<ToolsCustomFieldEntity>>;
  toolsGetCustomFieldGroups: Array<Maybe<ToolsCustomFieldGroup>>;
  toolsGetCustomFieldOptions: Array<Maybe<ToolsCustomFieldOption>>;
  toolsGetKeyValues: Array<Maybe<ToolsKeyValue>>;
  toolsGetMigrations: Array<Maybe<ToolsMigration>>;
  toolsGetProcedures: Array<Maybe<ToolsProcedure>>;
  toolsPaginateCustomFieldDefinitions: Pagination;
  toolsPaginateCustomFieldEntities: Pagination;
  toolsPaginateCustomFieldGroups: Pagination;
  toolsPaginateCustomFieldOptions: Pagination;
  toolsPaginateKeyValues: Pagination;
  toolsPaginateMigrations: Pagination;
  toolsPaginateProcedures: Pagination;
};


export type QueryBusinessPartnerPortalFindBusinessPartnerArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalFindBusinessPartnerByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryBusinessPartnerPortalFindByIdPartnerContactTenantArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalFindByIdSupplierDocumentTenantArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalFindLegalEntityArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalFindLegalEntityByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryBusinessPartnerPortalFindOperationTypeArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalFindOperationTypeByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryBusinessPartnerPortalFindPartnerContactArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalFindPartnerContactByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryBusinessPartnerPortalFindPaymentCollectionModeArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalFindPaymentCollectionModeByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryBusinessPartnerPortalFindPaymentModeArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalFindPaymentModeByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryBusinessPartnerPortalFindPurchaseInvoiceHeaderArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalFindPurchaseInvoiceHeaderByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryBusinessPartnerPortalFindPurchaseInvoicePositionArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalFindPurchaseInvoicePositionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryBusinessPartnerPortalFindSalesInvoiceHeaderArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalFindSalesInvoiceHeaderByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryBusinessPartnerPortalFindSalesInvoicePositionArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalFindSalesInvoicePositionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryBusinessPartnerPortalFindSupplierDocumentArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalFindSupplierDocumentByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryBusinessPartnerPortalGetBusinessPartnersArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalGetLegalEntitiesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalGetOperationTypesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalGetPartnerContactsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalGetPaymentCollectionModesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalGetPaymentModesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalGetPurchaseInvoiceHeadersArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalGetPurchaseInvoicePositionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalGetSalesInvoiceHeadersArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalGetSalesInvoicePositionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalGetSupplierDocumentsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalPaginateBusinessPartnersArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalPaginateLegalEntitiesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalPaginateOperationTypesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalPaginatePartnerContactTenantArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalPaginatePartnerContactsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalPaginatePaymentCollectionModesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalPaginatePaymentModesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalPaginatePurchaseInvoiceHeadersArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalPaginatePurchaseInvoicePositionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalPaginateSalesInvoiceHeadersArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalPaginateSalesInvoicePositionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalPaginateSupplierDocumentTenantArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryBusinessPartnerPortalPaginateSupplierDocumentsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryCommonAdministrativeAreasCountryArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryCommonFindAdministrativeAreaLevel1Args = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryCommonFindAdministrativeAreaLevel1ByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryCommonFindAdministrativeAreaLevel2Args = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryCommonFindAdministrativeAreaLevel2ByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryCommonFindAdministrativeAreaLevel3Args = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryCommonFindAdministrativeAreaLevel3ByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryCommonFindCountryArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryCommonFindCountryByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryCommonFindLangArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryCommonFindLangByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryCommonGetAdministrativeAreasLevel1Args = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryCommonGetAdministrativeAreasLevel2Args = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryCommonGetAdministrativeAreasLevel3Args = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryCommonGetCountriesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryCommonGetLangsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryCommonPaginateAdministrativeAreasLevel1Args = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryCommonPaginateAdministrativeAreasLevel2Args = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryCommonPaginateAdministrativeAreasLevel3Args = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryCommonPaginateCountriesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryCommonPaginateLangsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryCoreGetBase64FromFileArgs = {
  filename: Scalars['GraphQLString']['input'];
  relativePathSegments: Array<Scalars['GraphQLString']['input']>;
};


export type QueryFixtureCountCustomFieldChildArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryFixtureCountCustomFieldParentArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryFixtureFindCustomFieldChildArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryFixtureFindCustomFieldChildByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryFixtureFindCustomFieldParentArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryFixtureFindCustomFieldParentByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryFixtureGetCustomFieldChildrenArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryFixtureGetCustomFieldParentsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryFixtureMaxCustomFieldChildArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  field: Scalars['String']['input'];
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryFixtureMaxCustomFieldParentArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  field: Scalars['String']['input'];
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryFixtureMinCustomFieldChildArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  field: Scalars['String']['input'];
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryFixtureMinCustomFieldParentArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  field: Scalars['String']['input'];
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryFixturePaginateCustomFieldChildrenArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryFixturePaginateCustomFieldParentsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryFixtureSumCustomFieldChildArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  field: Scalars['String']['input'];
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryFixtureSumCustomFieldParentArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  field: Scalars['String']['input'];
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryHubFindAppArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryHubFindAppAccountArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryHubFindAppAccountByIdArgs = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  appId?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
};


export type QueryHubFindAppByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryHubGetAppsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryHubGetAppsAccountsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryHubPaginateAppsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryHubPaginateAppsAccountsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamCheckPasswordMeAccountArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamCheckUniqueEmailAccountArgs = {
  avoidEmails?: InputMaybe<Array<Scalars['String']['input']>>;
  email: Scalars['String']['input'];
};


export type QueryIamCheckUniqueUsernameAccountArgs = {
  avoidUsernames?: InputMaybe<Array<Scalars['String']['input']>>;
  username: Scalars['String']['input'];
};


export type QueryIamCountAccountArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamCountUserArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamFindAccountArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamFindAccountByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryIamFindBoundedContextArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamFindBoundedContextByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryIamFindPermissionArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamFindPermissionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryIamFindPermissionRoleArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamFindPermissionRoleByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  permissionId?: InputMaybe<Scalars['ID']['input']>;
  roleId?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryIamFindRoleArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamFindRoleAccountArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamFindRoleAccountByIdArgs = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
  roleId?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryIamFindRoleByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryIamFindTagArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamFindTagByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryIamFindTenantArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamFindTenantAccountArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamFindTenantAccountByIdArgs = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryIamFindTenantByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryIamFindUserArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamFindUserByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryIamGetAccountsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamGetBoundedContextsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamGetPermissionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamGetPermissionsRolesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamGetRolesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamGetRolesAccountsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamGetTagsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamGetTenantsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamGetTenantsAccountsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamGetUsersArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamGetWithTenantConstraintTenantsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamPaginateAccountsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamPaginateBoundedContextsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamPaginatePermissionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamPaginatePermissionsRolesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamPaginateRolesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamPaginateRolesAccountsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamPaginateTagsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamPaginateTenantsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamPaginateTenantsAccountsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamPaginateUsersArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamPaginateWithTenantConstraintAccountsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryIamPaginateWithTenantConstraintTenantsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryNorthwindFindShipmentArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryNorthwindFindShipmentByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryNorthwindGetShipmentsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryNorthwindPaginateShipmentsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthCountAccessTokenArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthFindAccessTokenArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthFindAccessTokenByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryOAuthFindApplicationArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthFindApplicationByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryOAuthFindApplicationClientArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthFindApplicationClientByIdArgs = {
  applicationId?: InputMaybe<Scalars['ID']['input']>;
  clientId?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthFindAuthorizationCodeArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthFindAuthorizationCodeByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryOAuthFindClientArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthFindClientByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryOAuthFindCredentialArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthFindCredentialByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryOAuthFindRefreshTokenArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthFindRefreshTokenByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryOAuthFindScopeArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthFindScopeByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryOAuthGetAccessTokensArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthGetApplicationsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthGetApplicationsClientsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthGetAuthorizationCodesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthGetClientsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthGetCredentialsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthGetRefreshTokensArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthGetScopesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthPaginateAccessTokensArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthPaginateApplicationsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthPaginateApplicationsClientsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthPaginateAuthorizationCodesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthPaginateClientsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthPaginateCredentialsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthPaginateRefreshTokensArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryOAuthPaginateScopesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryPartnerFindPartnerReplicaArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryPartnerFindPartnerReplicaByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryPartnerGetPartnerReplicasArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryPartnerPaginatePartnerReplicasArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningFindAccountProductionOrderPositionArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningFindAccountProductionOrderPositionByIdArgs = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
  productionOrderPositionId?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryProductionPlanningFindEquipmentArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningFindEquipmentByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryProductionPlanningFindEquipmentFormatArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningFindEquipmentFormatByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryProductionPlanningFindEquipmentProcessArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningFindEquipmentProcessByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  equipmentId?: InputMaybe<Scalars['ID']['input']>;
  processId?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryProductionPlanningFindIssueTypeArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningFindIssueTypeByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryProductionPlanningFindProcessArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningFindProcessByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryProductionPlanningFindProductArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningFindProductByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryProductionPlanningFindProductionCenterArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningFindProductionCenterByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryProductionPlanningFindProductionOrderHeaderArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningFindProductionOrderHeaderByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryProductionPlanningFindProductionOrderPositionArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningFindProductionOrderPositionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryProductionPlanningFindProductionOrderPositionEventArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningFindProductionOrderPositionEventByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryProductionPlanningFindRoomArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningFindRoomByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryProductionPlanningGetAccountsProductionOrderPositionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningGetEquipmentFormatsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningGetEquipmentsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningGetEquipmentsProcessesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningGetEventsByAccountProductionOrderPositionEventArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningGetIssueTypesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningGetProcessesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningGetProcessesProductionOrderPositionArgs = {
  productionOrderPositionId: Scalars['ID']['input'];
};


export type QueryProductionPlanningGetProductionCentersArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningGetProductionOrderHeadersArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningGetProductionOrderPositionEventsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningGetProductionOrderPositionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningGetProductsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningGetRoomsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningPaginateAccountsProductionOrderPositionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningPaginateEquipmentFormatsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningPaginateEquipmentsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningPaginateEquipmentsProcessesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningPaginateIssueTypesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningPaginateProcessesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningPaginateProductionCentersArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningPaginateProductionOrderHeadersArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningPaginateProductionOrderPositionEventsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningPaginateProductionOrderPositionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningPaginateProductsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryProductionPlanningPaginateRoomsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryQueueManagerFindJobArgs = {
  jobId: Scalars['String']['input'];
  queueName: Scalars['String']['input'];
};


export type QueryQueueManagerFindQueueArgs = {
  name: Scalars['String']['input'];
};


export type QueryQueueManagerGetMetricsArgs = {
  end?: InputMaybe<Scalars['Float']['input']>;
  queueName: Scalars['String']['input'];
  start?: InputMaybe<Scalars['Float']['input']>;
  type: Scalars['String']['input'];
};


export type QueryQueueManagerPaginateJobsArgs = {
  page: Scalars['Float']['input'];
  pageSize: Scalars['Float']['input'];
  queueName: Scalars['String']['input'];
  status: Scalars['String']['input'];
};


export type QueryReportingFindReportArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryReportingFindReportByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryReportingFindReportCategoryArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryReportingFindReportCategoryByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryReportingFindReportFavoriteArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryReportingFindReportFavoriteByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  reportId?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryReportingGetReportCategoriesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryReportingGetReportingCatalogReportArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryReportingGetReportsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryReportingGetReportsFavoritesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryReportingPaginateReportCategoriesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryReportingPaginateReportsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryReportingPaginateReportsFavoritesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QuerySapIntegrationFindSapEventLogArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QuerySapIntegrationFindSapEventLogByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QuerySapIntegrationFindSapSyncErrorArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QuerySapIntegrationFindSapSyncErrorByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QuerySapIntegrationFindSapSyncStateArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QuerySapIntegrationFindSapSyncStateByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QuerySapIntegrationGetSapEventLogsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QuerySapIntegrationGetSapSyncErrorsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QuerySapIntegrationGetSapSyncStatesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QuerySapIntegrationPaginateSapEventLogsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QuerySapIntegrationPaginateSapSyncErrorsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QuerySapIntegrationPaginateSapSyncStatesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryStorageAccountGetBase64FileFileManagerArgs = {
  file: StorageAccountFileManagerFileInput;
};


export type QueryStorageAccountGetBase64FilesFileManagerArgs = {
  files: Array<StorageAccountFileManagerFileInput>;
};


export type QueryToolsFindCustomFieldDefinitionArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryToolsFindCustomFieldDefinitionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryToolsFindCustomFieldEntityArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryToolsFindCustomFieldEntityByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryToolsFindCustomFieldGroupArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryToolsFindCustomFieldGroupByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryToolsFindCustomFieldOptionArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryToolsFindCustomFieldOptionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryToolsFindKeyValueArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryToolsFindKeyValueByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryToolsFindMigrationArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryToolsFindMigrationByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryToolsFindProcedureArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryToolsFindProcedureByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryToolsGetCustomFieldDefinitionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryToolsGetCustomFieldEntitiesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryToolsGetCustomFieldGroupsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryToolsGetCustomFieldOptionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryToolsGetKeyValuesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryToolsGetMigrationsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryToolsGetProceduresArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryToolsPaginateCustomFieldDefinitionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryToolsPaginateCustomFieldEntitiesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryToolsPaginateCustomFieldGroupsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryToolsPaginateCustomFieldOptionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryToolsPaginateKeyValuesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryToolsPaginateMigrationsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryToolsPaginateProceduresArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};

/**
 * -----------------------------------------------------------------------------
 * # QueryStatementInput → the Aurora Query DSL (How-To)
 * -----------------------------------------------------------------------------
 * The Aurora Query DSL is the ORM-neutral wire contract for querying aggregates.
 * It replaced the Sequelize-shaped `QueryStatement` (F3 cutover): it is
 * isomorphic to Drizzle's Relational Query Builder v2 and carries NO
 * ORM-specific keys — no `include`, `attributes`, `literal`, `fn`, or `col`.
 *
 * ```graphql
 * input QueryStatementInput {
 *   where: JSON
 *   relations: JSON
 *   order: JSON
 *   aggregation: JSON
 *   limit: GraphQLInt
 *   offset: GraphQLInt
 * }
 * ```
 *
 * ## GENERAL NOTES
 * - **Four blocks, each with ONE job**: `where` filters rows (parent rows,
 *   including via a relation-key EXISTS check); `relations` shapes which
 *   children get loaded and how, WITHOUT touching which parent rows come back;
 *   `order` sorts, including by a relation column via dot-path; `aggregation`
 *   routes count/sum/avg/min/max/group queries to the core select builder.
 *   This is a deliberate split from Sequelize's `include`, which conflated
 *   "load this association", "filter parents by it", and "shape the joined
 *   rows" into one option bag — the DSL never lets you accidentally do two of
 *   those at once.
 * - **No raw escape hatch**: there is no `literal`, `fn`, `col`, or raw-SQL key
 *   anywhere in the DSL. Every query is validated by a default-deny whitelist
 *   walker before translation — an operator or key that is not on the
 *   whitelist is rejected before it reaches the database. This closes the
 *   injection surface the old `attributes: { literal: ... }` escape hatch
 *   opened.
 * - **Operator names are Aurora-owned**, not Sequelize Symbol operators: no
 *   `[Op.gte]`/`"[gte]"` bracket-stringified keys — a leaf comparison is a
 *   plain object, e.g. `{ "age": { "gte": 18 } }`.
 *
 * # WHERE — Filtering
 * A nested filter tree. Each key is either a logical connector (`and`/`or`/
 * `not`) or a field/relation name mapped to a leaf comparison (or, for a
 * relation name, a nested `where` node evaluated as an EXISTS check against
 * that relation).
 *
 * ### Logical combinations
 * ```json
 * {
 *   "where": {
 *     "and": [
 *       { "status": { "eq": "active" } },
 *       { "age": { "gte": 18 } }
 *     ]
 *   }
 * }
 * ```
 *
 * Other forms:
 * ```json
 * { "where": { "or": [ { "role": { "eq": "admin" } }, { "role": { "eq": "editor" } } ] } }
 * { "where": { "not": { "deletedAt": { "isNull": false } } } }
 * ```
 *
 * Supported: `and`, `or`, `not`.
 *
 * ### Filtering parents by a relation (EXISTS, not a join)
 * A relation key placed inside `where` filters the PARENT rows by an EXISTS on
 * that relation — it does NOT shape or load the related rows. To also load
 * the relation's data, add it (independently) to the `relations` block below.
 *
 * ```json
 * { "where": { "role": { "name": { "iLike": "%admin%" } } } }
 * ```
 * Only parent rows that have at least one related `role` whose `name` matches
 * are returned. This is the DSL's answer to Sequelize's
 * `{ "include": [...], "where": { "$role.name$": "..." } }` path-syntax
 * join-filter — no `$...$` qualification needed, no ambiguity about which
 * table a bare column name belongs to (the relation key already scopes it).
 *
 * ### Equality & nulls
 * ```json
 * { "where": { "id": { "eq": 123 } } }
 * { "where": { "tenantId": { "ne": "public" } } }
 * { "where": { "deletedAt": { "isNull": true } } }
 * ```
 *
 * Supported: `eq`, `ne`, `isNull`.
 *
 * ### Comparisons (numbers/dates)
 * ```json
 * { "where": { "price": { "gt": 10 } } }
 * { "where": { "price": { "gte": 10 } } }
 * { "where": { "createdAt": { "lt": "2025-01-01T00:00:00Z" } } }
 * ```
 *
 * Supported: `gt`, `gte`, `lt`, `lte`.
 *
 * ### Ranges
 * ```json
 * { "where": { "score": { "between": [70, 90] } } }
 * ```
 *
 * Supported: `between` (two-element tuple `[min, max]`).
 *
 * ### Sets (IN / NOT IN)
 * ```json
 * { "where": { "status": { "in": ["draft", "published"] } } }
 * { "where": { "status": { "notIn": ["archived"] } } }
 * ```
 *
 * Supported: `in`, `notIn`.
 *
 * ### Pattern matching (strings)
 * ```json
 * { "where": { "name": { "iLike": "%madrid%" } } }
 * ```
 *
 * Supported: `iLike` (case-insensitive `LIKE`, dialect-specific to Postgres —
 * the DSL keeps the name close to the operator most APIs already use).
 *
 * ### Arrays
 * ```json
 * { "where": { "tags": { "overlap": ["react", "node"] } } }
 * { "where": { "tags": { "contains": ["graphql"] } } }
 * ```
 *
 * Supported: `contains`, `overlap`.
 *
 * # RELATIONS — Shaping Loaded Children
 * `relations` is a SEPARATE block from `where`. It declares, per relation,
 * either `true` (load with no extra shaping) or a recursive query node that
 * restricts/orders/paginates the LOADED CHILDREN without touching which parent
 * rows come back.
 *
 * Load with no shaping:
 * ```json
 * { "relations": { "role": true } }
 * ```
 *
 * Shape the loaded children (parents are untouched — a parent with no
 * matching child still appears, with an empty relation):
 * ```json
 * {
 *   "relations": {
 *     "role": {
 *       "where": { "active": { "eq": true } },
 *       "order": [{ "field": "name", "dir": "asc" }],
 *       "limit": 5
 *     }
 *   }
 * }
 * ```
 *
 * Nested relations (recursive):
 * ```json
 * {
 *   "relations": {
 *     "fleetAircraft": {
 *       "relations": {
 *         "aircraftModel": true
 *       }
 *     }
 *   }
 * }
 * ```
 *
 * Many-to-many relations use the same shape as any other relation — the DSL
 * does not expose a pivot-table option bag (`through`); pivot columns, if
 * needed, are modeled as their own aggregate/relation.
 *
 * ---
 *
 * # ORDER — Sorting
 * An array of `{ field, dir }` entries. `field` accepts a dot-path to a
 * relation column; `dir` is `"asc"` or `"desc"`.
 *
 * ```json
 * { "order": [{ "field": "createdAt", "dir": "desc" }] }
 * { "order": [{ "field": "name", "dir": "asc" }, { "field": "id", "dir": "desc" }] }
 * ```
 *
 * Order by a relation column (dot-path):
 * ```json
 * { "order": [{ "field": "role.name", "dir": "asc" }] }
 * ```
 * When the RQB v2 engine cannot express ordering the parent by a relation
 * column, the query transparently routes to the core select builder (a join)
 * — the caller receives the same DSL result shape either way.
 *
 * ### KNOWN LIMITATION — cannot order by an `aggregation` alias
 * `order.field` must name a REAL column (own table, or `relation.column` via
 * dot-path) — it is resolved with a plain column lookup against the base table
 * (or the joined relation table), never against the `SELECT` list. It CANNOT
 * name an `aggregation.fields[].as` alias:
 * ```json
 * {
 *   "aggregation": { "fields": [{ "fn": "count", "field": "id", "as": "total" }], "groupBy": ["status"] },
 *   "order": [{ "field": "total", "dir": "desc" }]
 * }
 * ```
 * `total` is not a column on the base table, so this resolves to an undefined
 * column and fails at the core select builder — the aggregate function is never
 * re-materialized in the `ORDER BY` clause the way it is in the `SELECT` clause.
 * This differs from the report-engine's cube query builder
 * (`ReportServerMode.buildOrderBy`), which sidesteps the problem entirely by
 * re-expanding the full aggregate expression (e.g. `COUNT(o.amount) DESC`)
 * instead of referencing the alias — that path has no equivalent limitation.
 * Until the DSL/`DrizzleCriteria` core-builder fallback gains the same
 * re-expansion, order by one of the `groupBy` fields (a real column) instead of
 * an aggregation alias.
 *
 * ---
 *
 * # AGGREGATION — count / sum / avg / min / max / group
 * The aggregation block is ALWAYS routed to Drizzle's core select builder
 * (RQB does not support aggregations). It is Aurora-owned keys only — never a
 * raw SQL string.
 *
 * ```json
 * {
 *   "aggregation": {
 *     "fields": [
 *       { "fn": "count", "field": "*", "as": "total" },
 *       { "fn": "avg", "field": "salary", "as": "avgSalary" }
 *     ],
 *     "groupBy": ["status"]
 *   }
 * }
 * ```
 *
 * Supported functions: `count`, `sum`, `avg`, `min`, `max`.
 *
 * ---
 *
 * # LIMIT / OFFSET — Pagination
 * ```json
 * { "limit": 20, "offset": 40 }
 * ```
 * - `limit` → maximum number of rows to return.
 * - `offset` → number of rows to skip before returning results.
 *
 * Unlike Sequelize, there is no `distinct`/`col` pair to de-duplicate
 * root-row counts inflated by a join: the DSL's `relations` block never joins
 * in a way that duplicates parent rows (it is a separate query per relation
 * level, RQB-style), so no manual de-duplication flag is needed.
 *
 * ---
 *
 * # VALIDATION CAPS — hard limits enforced by `QueryDslValidator`
 * Every statement is walked by the default-deny whitelist validator BEFORE
 * translation. Two structural caps apply regardless of the caller's own
 * pagination or nesting choices (`@aurorajs.dev/core-back`,
 * `domain/persistence/query-dsl/query-dsl-validator.ts`,
 * `DEFAULT_MAX_LIMIT` / `DEFAULT_MAX_DEPTH`):
 * - **`limit` ≤ 10000** — a `limit` above this value is rejected outright
 *   (closes the unbounded-pagination hole a huge `limit` would otherwise open).
 * - **Nesting `depth` ≤ 10** — applies to the `where` tree (including nested
 *   `and`/`or`/`not` and relation-EXISTS nesting) and to the `relations` block
 *   (including nested `relations.<name>.relations...`). Crafted JSON deeper than
 *   10 levels is rejected with a validation error instead of risking a stack
 *   overflow.
 *
 * Both are process-wide defaults, not per-request configurable from the wire —
 * a statement that violates either cap never reaches the database.
 *
 * ---
 *
 * # END-TO-END EXAMPLES
 * ### Example 1 — Active accounts with roles ordered by role name
 * ```json
 * {
 *   "where": { "status": { "eq": "active" } },
 *   "relations": {
 *     "role": { "order": [{ "field": "name", "dir": "asc" }] }
 *   },
 *   "order": [{ "field": "role.name", "dir": "asc" }],
 *   "limit": 50,
 *   "offset": 0
 * }
 * ```
 *
 * ### Example 2 — Case-insensitive search + range + nested relation
 * ```json
 * {
 *   "where": {
 *     "and": [
 *       { "name": { "iLike": "%aion%" } },
 *       { "createdAt": { "between": ["2025-01-01", "2025-12-31"] } }
 *     ]
 *   },
 *   "relations": {
 *     "engineModel": true,
 *     "fleetAircraft": {
 *       "relations": { "aircraftModel": true }
 *     }
 *   },
 *   "order": [{ "field": "createdAt", "dir": "desc" }]
 * }
 * ```
 *
 * ### Example 3 — Aggregation with group
 * ```json
 * {
 *   "aggregation": {
 *     "fields": [{ "fn": "count", "field": "*", "as": "total" }],
 *     "groupBy": ["status"]
 *   },
 *   "order": [{ "field": "status", "dir": "asc" }]
 * }
 * ```
 *
 * ---
 *
 * # OPERATOR REFERENCE
 * - **Logical**:      and, or, not
 * - **Equality**:     eq, ne, isNull
 * - **Comparison**:   gt, gte, lt, lte
 * - **Ranges**:        between
 * - **Sets**:         in, notIn
 * - **Patterns**:     iLike
 * - **Arrays**:       contains, overlap
 * - **Aggregation**:  count, sum, avg, min, max (with optional groupBy)
 *
 * Any operator or key NOT in this list is rejected by the default-deny
 * whitelist validator before the query is translated — including MySQL-only
 * fossils Sequelize used to accept (`IndexHints`) and any raw-SQL escape hatch
 * (`literal`, `fn`, `col`). See `openspec/specs/aurora-query-dsl/spec.md` for
 * the full normative contract.
 */
export type QueryStatementInput = {
  aggregation?: InputMaybe<Scalars['JSON']['input']>;
  limit?: InputMaybe<Scalars['GraphQLInt']['input']>;
  offset?: InputMaybe<Scalars['GraphQLInt']['input']>;
  order?: InputMaybe<Scalars['JSON']['input']>;
  relations?: InputMaybe<Scalars['JSON']['input']>;
  where?: InputMaybe<Scalars['JSON']['input']>;
};

export type QueueManagerJob = {
  __typename?: 'QueueManagerJob';
  json: QueueManagerJobJson;
  logs: Array<Scalars['String']['output']>;
  state: Scalars['String']['output'];
};

export type QueueManagerJobCounts = {
  __typename?: 'QueueManagerJobCounts';
  active: Scalars['Float']['output'];
  completed: Scalars['Float']['output'];
  delayed: Scalars['Float']['output'];
  failed: Scalars['Float']['output'];
  latest: Scalars['Float']['output'];
  paused: Scalars['Float']['output'];
  prioritized: Scalars['Float']['output'];
  waiting: Scalars['Float']['output'];
  waitingChildren: Scalars['Float']['output'];
};

export type QueueManagerJobJson = {
  __typename?: 'QueueManagerJobJson';
  attemptsMade: Scalars['Float']['output'];
  data?: Maybe<Scalars['JSON']['output']>;
  delay?: Maybe<Scalars['Float']['output']>;
  failedReason?: Maybe<Scalars['String']['output']>;
  finishedOn?: Maybe<Scalars['Float']['output']>;
  id?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  opts?: Maybe<Scalars['JSON']['output']>;
  processedOn?: Maybe<Scalars['Float']['output']>;
  progress?: Maybe<Scalars['JSON']['output']>;
  returnValue?: Maybe<Scalars['JSON']['output']>;
  stacktrace: Array<Scalars['String']['output']>;
  timestamp: Scalars['Float']['output'];
};

export type QueueManagerMetrics = {
  __typename?: 'QueueManagerMetrics';
  count: Scalars['Float']['output'];
  data: Array<Scalars['Float']['output']>;
  meta: QueueManagerMetricsMeta;
};

export type QueueManagerMetricsMeta = {
  __typename?: 'QueueManagerMetricsMeta';
  count: Scalars['Float']['output'];
  prevCount: Scalars['Float']['output'];
  prevTS: Scalars['Float']['output'];
};

export type QueueManagerPaginatedJobs = {
  __typename?: 'QueueManagerPaginatedJobs';
  jobs: Array<QueueManagerJobJson>;
  page: Scalars['Float']['output'];
  pageSize: Scalars['Float']['output'];
  totalCount: Scalars['Float']['output'];
};

export type QueueManagerQueueSummary = {
  __typename?: 'QueueManagerQueueSummary';
  counts: QueueManagerJobCounts;
  isPaused: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  retention?: Maybe<QueueManagerRetention>;
};

export type QueueManagerRedisClients = {
  __typename?: 'QueueManagerRedisClients';
  blocked: Scalars['Float']['output'];
  connected: Scalars['Float']['output'];
};

export type QueueManagerRedisMemory = {
  __typename?: 'QueueManagerRedisMemory';
  fragmentationRatio: Scalars['Float']['output'];
  peak: Scalars['Float']['output'];
  total: Scalars['Float']['output'];
  used: Scalars['Float']['output'];
};

export type QueueManagerRedisStats = {
  __typename?: 'QueueManagerRedisStats';
  clients: QueueManagerRedisClients;
  memory: QueueManagerRedisMemory;
  mode: Scalars['String']['output'];
  os: Scalars['String']['output'];
  port: Scalars['Float']['output'];
  uptime: Scalars['Float']['output'];
  version: Scalars['String']['output'];
};

export type QueueManagerRetention = {
  __typename?: 'QueueManagerRetention';
  completed?: Maybe<QueueManagerRetentionWindow>;
  failed?: Maybe<QueueManagerRetentionWindow>;
};

export type QueueManagerRetentionWindow = {
  __typename?: 'QueueManagerRetentionWindow';
  age?: Maybe<Scalars['Float']['output']>;
  count?: Maybe<Scalars['Float']['output']>;
};

/** Metadata for a single column returned by executeReport. */
export type ReportingColumnMeta = {
  __typename?: 'ReportingColumnMeta';
  /**
   * Optional serializable display config declared by the cube author (D1/D2).
   * Carried as a JSON scalar to avoid SDL churn as new hints are added.
   * Absent when the cube column declares no display config.
   */
  display?: Maybe<Scalars['JSON']['output']>;
  /** Dimension or measure key matching the cube definition. */
  key: Scalars['GraphQLString']['output'];
  /** Optional human-readable display label. */
  label?: Maybe<Scalars['GraphQLString']['output']>;
  /** Column role: "dimension" or "measure". */
  type: Scalars['GraphQLString']['output'];
  /** Optional unit suffix for measures (e.g. "€", "%"). */
  unit?: Maybe<Scalars['GraphQLString']['output']>;
};

export type ReportingCreateReportCategoryInput = {
  color: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
};

export type ReportingCreateReportFavoriteInput = {
  accountId: Scalars['ID']['input'];
  isFavorite: Scalars['GraphQLBoolean']['input'];
  reportId: Scalars['ID']['input'];
};

export type ReportingCreateReportInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  categoryId: Scalars['ID']['input'];
  definitionKey: Scalars['GraphQLString']['input'];
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  favoriteIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  id: Scalars['ID']['input'];
  isSystem: Scalars['GraphQLBoolean']['input'];
  lastRowCount?: InputMaybe<Scalars['GraphQLInt']['input']>;
  lastRunAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  name: Scalars['GraphQLString']['input'];
  owner?: InputMaybe<Scalars['GraphQLString']['input']>;
  selection: Scalars['JSON']['input'];
  tenantId?: InputMaybe<Scalars['ID']['input']>;
  updateFrequency?: InputMaybe<Scalars['GraphQLString']['input']>;
  visibility: Scalars['GraphQLString']['input'];
};

/**
 * Input for the executeReport mutation.
 * definitionKey must match a registered ReportCube (e.g. "reporting.pilot").
 * selection is the cube instance (ReportSelection jsonb): dimensions, measures,
 * optional default filters and sort. params/pagination/sort/filters are optional
 * runtime overrides forwarded to the engine.
 */
export type ReportingExecuteReportInput = {
  /** Key of the registered ReportCube to execute (e.g. "reporting.pilot"). */
  definitionKey: Scalars['GraphQLString']['input'];
  /** Optional client-side filter override: [{ id, value }]. */
  filters?: InputMaybe<Scalars['JSON']['input']>;
  /** Optional server-mode pagination: { page, pageSize }. */
  pagination?: InputMaybe<Scalars['JSON']['input']>;
  /** Optional extra parameters forwarded to the engine (open-ended map). */
  params?: InputMaybe<Scalars['JSON']['input']>;
  /**
   * Cube instance (ReportSelection): which dimensions and measures to include,
   * plus optional default filters and sort. Validated against the cube whitelist.
   */
  selection: Scalars['JSON']['input'];
  /** Optional sort override: [{ id, desc }]. */
  sort?: InputMaybe<Scalars['JSON']['input']>;
};

export type ReportingReport = {
  __typename?: 'ReportingReport';
  /** Owning account for non-system (user-created) reports.NULL for system reports (isSystem=true). Used to enforce account-scopedvisibility (visibility='account'). BR-REPORT-FAVORITE: this field is setfrom @CurrentAccount() on creation, never from client payload. */
  accountId?: Maybe<Scalars['ID']['output']>;
  category?: Maybe<ReportingReportCategory>;
  /** FK to the report_category row that classifies this report. Drives icon tint + catalog grouping. */
  categoryId: Scalars['ID']['output'];
  /** Timestamp when the report row was created. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Key that matches a registered ReportCube (e.g. "reporting.pilot").The engine looks up the cube by this key at execution time. Must matcha cube registered via provideReport() in the module's DI container. */
  definitionKey: Scalars['GraphQLString']['output'];
  /** Soft-delete timestamp. NULL = active. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Full description of what the report shows and how to interpret its results.Displayed in the HoverCard detail popover in the catalog. */
  description?: Maybe<Scalars['GraphQLString']['output']>;
  /** Per-account favorites: the set of IamAccount records that have favorited this report.Pivot aggregate is ReportFavorite. accountId always from JWT, never from payload. */
  favorites?: Maybe<Array<Maybe<IamAccount>>>;
  /** Unique identifier for the report row. UUID v4. */
  id: Scalars['ID']['output'];
  /** When true, this is a seeded system report visible to all accounts with thereporting-read permission, regardless of accountId. When false, visibilityis controlled by the `visibility` field. */
  isSystem: Scalars['GraphQLBoolean']['output'];
  /** Cached count of rows returned by the most recent successful execution. Updatedasynchronously alongside lastRunAt. Used for the catalog badge.MUST NOT block the response. */
  lastRowCount?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Cached timestamp of the most recent successful execution. Updated asynchronouslyafter each successful executeReport call (fire-and-forget). Used for the catalogbadge. MUST NOT block the response. */
  lastRunAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Human-readable display name for the report (shown in the catalog card). */
  name: Scalars['GraphQLString']['output'];
  /** Team or person responsible for maintaining this report. Informational metadata. */
  owner?: Maybe<Scalars['GraphQLString']['output']>;
  /** Auto-incrementing sequential identifier for internal ordering. */
  rowId: Scalars['GraphQLInt']['output'];
  /** The cube instance (ReportSelection jsonb): which dimensions, measures, defaultfilters and default sort to apply. Validated against the cube's whitelist atexecution time (BR-REPORT / selection-whitelist). Stored as JSONB. */
  selection: Scalars['JSON']['output'];
  /** Scoping tenant for this report. The catalog query filters by`tenantId IN account.dTenants`. NULL means not scoped to any specific tenant(would be visible regardless of tenant context — use with care, typically onlyfor isSystem reports that span all tenants). */
  tenantId?: Maybe<Scalars['ID']['output']>;
  /** Declarative update frequency label (e.g. "daily", "weekly", "on-demand").Informational badge in the catalog; does NOT trigger a scheduler in this phase. */
  updateFrequency?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp of the last modification. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Controls who can see this report in the catalog: 'public' - visible to any account with reporting permission (subject to tenant scope). 'account' - visible only to the owning accountId.System reports (isSystem=true) ignore this field and are always visible. */
  visibility: Scalars['GraphQLString']['output'];
};

export type ReportingReportCategory = {
  __typename?: 'ReportingReportCategory';
  /** Hex color code assigned to this category (e.g. "#f97316"). Used to tintreport icon backgrounds (13% alpha) and to paint the catalog dot per reportcard. Format validated as #rrggbb by business rule BR-REPORT-CATEGORY-001. */
  color: Scalars['GraphQLString']['output'];
  /** Timestamp when the category row was created. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft-delete timestamp. NULL = active. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Unique identifier for the report category. UUID v4. */
  id: Scalars['ID']['output'];
  /** Human-readable label for this category (e.g. "Ventas", "Finanzas", "IAM").Displayed as the group heading in the report catalog left panel.Unique constraint enforced by DB unique index (BR-REPORT-CATEGORY-002). */
  name: Scalars['GraphQLString']['output'];
  /** Inverse navigation: the set of Report rows classified under this category.The FK lives on Report.categoryId — this side is navigation only (no FK onreport_category). Used for cascade awareness and admin tooling. */
  reports?: Maybe<Array<Maybe<ReportingReport>>>;
  /** Auto-incrementing sequential identifier for internal ordering. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp of the last modification to this category. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type ReportingReportFavorite = {
  __typename?: 'ReportingReportFavorite';
  account?: Maybe<IamAccount>;
  /** Foreign-key reference to the IamAccount that owns this favorite.ALWAYS resolved from @CurrentAccount() — never accepted from client payload.BR-REPORT-FAVORITE: mirrors BR-HUB-APP-ACCOUNT-001. */
  accountId: Scalars['ID']['output'];
  /** Whether this account has favorited this report. Toggled by thetoggle-favorite operation (lazy upsert). Defaults to true on creationsince the first interaction is always a "star". */
  isFavorite: Scalars['GraphQLBoolean']['output'];
  report?: Maybe<ReportingReport>;
  /** Foreign-key reference to the Report row being favorited. Composite PK with accountId. */
  reportId: Scalars['ID']['output'];
};

/**
 * Result object returned by reportingExecuteReportReport.
 * columns describes each output column; rows is the raw data matrix (JSON scalar
 * to avoid a typed N×M schema); meta carries pagination / mode metadata.
 * tooLarge is set to true when client mode hit the hard row cap — in that case
 * columns and rows are empty arrays.
 */
export type ReportingReportResult = {
  __typename?: 'ReportingReportResult';
  /** Ordered list of column descriptors matching the column order in rows. */
  columns: Array<ReportingColumnMeta>;
  /** Execution metadata (pagination total, result mode). */
  meta: ReportingResultMeta;
  /**
   * Row data as a JSON array of arrays (each inner array corresponds to a row,
   * values aligned with the columns list). Uses JSON scalar because rows are
   * dynamically shaped.
   */
  rows: Scalars['JSON']['output'];
  /** True when client mode exceeded the hard row cap. columns and rows are empty. */
  tooLarge?: Maybe<Scalars['GraphQLBoolean']['output']>;
};

/** Execution metadata returned alongside the result rows. */
export type ReportingResultMeta = {
  __typename?: 'ReportingResultMeta';
  /** Delivery mode used: "client" (full dataset) or "server" (paginated). */
  mode: Scalars['GraphQLString']['output'];
  /** Total number of groups in server-pagination mode; null in client mode. */
  total?: Maybe<Scalars['GraphQLInt']['output']>;
};

export type ReportingUpdateReportByIdInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  categoryId?: InputMaybe<Scalars['ID']['input']>;
  definitionKey?: InputMaybe<Scalars['GraphQLString']['input']>;
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  favoriteIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  id: Scalars['ID']['input'];
  isSystem?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  lastRowCount?: InputMaybe<Scalars['GraphQLInt']['input']>;
  lastRunAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  owner?: InputMaybe<Scalars['GraphQLString']['input']>;
  selection?: InputMaybe<Scalars['JSON']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
  updateFrequency?: InputMaybe<Scalars['GraphQLString']['input']>;
  visibility?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ReportingUpdateReportCategoriesInput = {
  color?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ReportingUpdateReportCategoryByIdInput = {
  color?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ReportingUpdateReportFavoriteByIdInput = {
  accountId: Scalars['ID']['input'];
  isFavorite?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  reportId: Scalars['ID']['input'];
};

export type ReportingUpdateReportsFavoritesInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  isFavorite?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  reportId?: InputMaybe<Scalars['ID']['input']>;
};

export type ReportingUpdateReportsInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  categoryId?: InputMaybe<Scalars['ID']['input']>;
  definitionKey?: InputMaybe<Scalars['GraphQLString']['input']>;
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  favoriteIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isSystem?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  lastRowCount?: InputMaybe<Scalars['GraphQLInt']['input']>;
  lastRunAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  owner?: InputMaybe<Scalars['GraphQLString']['input']>;
  selection?: InputMaybe<Scalars['JSON']['input']>;
  tenantId?: InputMaybe<Scalars['ID']['input']>;
  updateFrequency?: InputMaybe<Scalars['GraphQLString']['input']>;
  visibility?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type SapIntegrationCreateSapEventLogInput = {
  attempts: Scalars['GraphQLInt']['input'];
  connectionId?: InputMaybe<Scalars['GraphQLString']['input']>;
  eventId: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  lastAttemptAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  payload?: InputMaybe<Scalars['JSON']['input']>;
  source: Scalars['GraphQLString']['input'];
  status: SapIntegrationSapEventLogStatusEnum;
  time: Scalars['GraphQLISODateTime']['input'];
  type: Scalars['GraphQLString']['input'];
};

export type SapIntegrationCreateSapSyncErrorInput = {
  connectionId?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityKey?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityType: Scalars['GraphQLString']['input'];
  errorMessage: Scalars['GraphQLString']['input'];
  eventId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  occurredAt: Scalars['GraphQLISODateTime']['input'];
  payload?: InputMaybe<Scalars['JSON']['input']>;
  source: SapIntegrationSapSyncErrorSourceEnum;
  stage: SapIntegrationSapSyncErrorStageEnum;
};

export type SapIntegrationCreateSapSyncStateInput = {
  connectionId?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityType: Scalars['GraphQLString']['input'];
  failedCount: Scalars['GraphQLInt']['input'];
  id: Scalars['ID']['input'];
  lastSyncAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  processedCount: Scalars['GraphQLInt']['input'];
};

export type SapIntegrationSapEventLog = {
  __typename?: 'SapIntegrationSapEventLog';
  /** Número de intentos de procesamiento realizados por el worker BullMQ. Se incrementa en cada reintento. Cuando alcanza el máximo configurado, el evento pasa a DEAD_LETTERED. */
  attempts: Scalars['GraphQLInt']['output'];
  /** Etiqueta de texto opcional que identifica el sistema SAP que originó el evento. No es una FK: es un valor de monitorización tomado de la variable de entorno SAP_CONNECTION_ID en el momento de recibir el evento. NULL si la variable no estaba configurada. Permite agrupar eventos por sistema SAP en el dashboard sin depender de un agregado SapConnection en base de datos. */
  connectionId?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp de creación del registro en el log. Equivale al momento de recepción del evento desde SAP Event Mesh. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp de borrado lógico. En un log de eventos append-only rara vez se usa, pero se incluye para consistencia con la arquitectura Aurora y para permitir la retención controlada de registros antiguos. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Identificador del evento CloudEvents (campo "id" del envelope). Declarado UNIQUE para garantizar la idempotencia ante entregas repetidas de SAP Event Mesh (at-least-once). Un intento de inserción con un eventId ya existente lanza una violación de constraint que el handler captura para descartar el duplicado sin error (D3). */
  eventId: Scalars['GraphQLString']['output'];
  /** Identificador interno único del registro de log. UUID v4 generado automáticamente. Clave primaria interna del log; no es el id del evento SAP (ese es eventId). */
  id: Scalars['ID']['output'];
  /** Timestamp del último intento de procesamiento. NULL indica que aún no se ha intentado procesar. Usado para calcular el lag de procesamiento y para diagnóstico de eventos atascados. */
  lastAttemptAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Cuerpo completo del envelope CloudEvents tal y como se recibió de SAP Event Mesh. Los eventos de SAP S/4 son notification-only: el "data" contiene solo la clave del objeto (no el objeto completo). Se almacena para diagnóstico y replay. NULL indica que el payload no se preservó o era vacío. */
  payload?: Maybe<Scalars['JSON']['output']>;
  /** Identificador secuencial autoincremental. Uso interno para ordenación cronológica y referencias legibles. No se expone en APIs externas. */
  rowId: Scalars['GraphQLInt']['output'];
  /** URI de origen del evento CloudEvents (campo "source"). Identifica el sistema SAP que emitió el evento, por ejemplo el tenant S/4 o la instancia de SAP Event Mesh. Usado para trazabilidad y diagnóstico. */
  source: Scalars['GraphQLString']['output'];
  /** Estado del ciclo de vida del evento en la tubería de integración. RECEIVED: almacenado en el log, pendiente de procesar por el worker. PROCESSED: el projector completó la proyección a la réplica local con éxito. DEAD_LETTERED: BullMQ agotó los reintentos; requiere intervención manual o replay. */
  status: SapIntegrationSapEventLogStatusEnum;
  /** Timestamp del evento según el envelope CloudEvents (campo "time"). Usado para last-write-wins cuando varios eventos del mismo objeto llegan fuera de orden (D3). Representa el instante en que SAP S/4 generó el evento. */
  time: Scalars['GraphQLISODateTime']['output'];
  /** Tipo del evento CloudEvents (campo "type"). Ejemplo: "sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1". Usado por el worker para resolver el projector correspondiente mediante el KeyedHandlerRegistry (D5). */
  type: Scalars['GraphQLString']['output'];
  /** Timestamp de la última modificación del registro. Se actualiza cuando cambia el status o el contador de intentos. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export enum SapIntegrationSapEventLogStatusEnum {
  DEAD_LETTERED = 'DEAD_LETTERED',
  PROCESSED = 'PROCESSED',
  RECEIVED = 'RECEIVED'
}

export type SapIntegrationSapSyncError = {
  __typename?: 'SapIntegrationSapSyncError';
  /** Etiqueta de texto opcional que identifica el sistema SAP que originó el error. No es una FK: es el valor de la variable de entorno SAP_CONNECTION_ID en el momento del fallo. NULL si la variable no estaba configurada. Semántica idéntica a la de SapEventLog y SapSyncState, permite agrupar errores por sistema SAP en el dashboard. */
  connectionId?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp de creación del registro. Generado automáticamente. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp de borrado lógico. NULL indica registro activo. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Clave de negocio de la entidad SAP concreta que causó el error. Puede ser null para errores a nivel de escaneo o fetch (sin clave individual disponible, p. ej. fallos de red o de autenticación en el poller). Cuando source=EVENT_MESH contiene el identificador del objeto SAP extraído del evento CloudEvents. */
  entityKey?: Maybe<Scalars['GraphQLString']['output']>;
  /** Tipo de entidad SAP afectada por el error. Ejemplo: "BusinessPartner", "SalesOrder". Junto con source, forma los dos ejes de diagnóstico del dashboard (D2): permite identificar qué entidad presenta problemas de sincronización independientemente del canal. */
  entityType: Scalars['GraphQLString']['output'];
  /** Mensaje de error normalizado. Proviene del mensaje de la excepción capturada, normalizado por SapClient para no incluir credenciales ni tokens. Es el campo principal para el diagnóstico rápido desde el dashboard. El campo payload almacena el contexto completo para análisis en profundidad. */
  errorMessage: Scalars['GraphQLString']['output'];
  /** Enlace lógico (no FK) al campo eventId de SapEventLog cuando source=EVENT_MESH. Permite correlacionar el error con el evento CloudEvents original y su estado de ciclo de vida (DEAD_LETTERED). NULL cuando source=POLLING (el poller no genera registros en SapEventLog). */
  eventId?: Maybe<Scalars['GraphQLString']['output']>;
  /** Identificador único del registro de error. UUID v4 generado automáticamente. Clave primaria del registro. */
  id: Scalars['ID']['output'];
  /** Timestamp del momento en que ocurrió el error. Establecido por SapSyncErrorService.record() como new Date().toISOString() en el instante de captura. Usado para ordenar los errores cronológicamente y calcular la distribución temporal de fallos en el dashboard. */
  occurredAt: Scalars['GraphQLISODateTime']['output'];
  /** Contexto completo del error para depuración: el registro OData o el envelope CloudEvents que causó el fallo. Nullable para errores de fetch donde no hay payload (p. ej. un fallo de red previo a la obtención del dato). Puede contener datos de negocio (PII potencial); no se expone en la vista de listado del dashboard, solo en el detalle. Sujeto a revisión de retención futura. */
  payload?: Maybe<Scalars['JSON']['output']>;
  /** Identificador secuencial autoincremental. Uso interno para ordenación cronológica. No expuesto en APIs externas. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Origen del error: canal de integración que produjo el fallo. EVENT_MESH indica que el error proviene de la ruta basada en CloudEvents (BullMQ worker). POLLING indica que proviene de la sincronización periódica OData (BusinessPartnerPollingSync). Es el eje de unificación D1: permite al dashboard filtrar errores por canal y responder a la pregunta "¿qué canal está degradado?". */
  source: SapIntegrationSapSyncErrorSourceEnum;
  /** Fase del pipeline de sincronización donde ocurrió el error. FETCH: el error se produjo al obtener el dato de SAP (TLS, autenticación, HTTP 4xx/429, red). PROJECT: el error se produjo al mapear o persistir el dato en Aurora (validación ACL, constraint de base de datos, lógica del projector). Este eje independiente de source permite al dashboard responder a la pregunta "¿SAP es inaccesible o es nuestro mapping el que está roto?" (D2). */
  stage: SapIntegrationSapSyncErrorStageEnum;
  /** Timestamp de la última modificación del registro. Generado automáticamente. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export enum SapIntegrationSapSyncErrorSourceEnum {
  EVENT_MESH = 'EVENT_MESH',
  POLLING = 'POLLING'
}

export enum SapIntegrationSapSyncErrorStageEnum {
  FETCH = 'FETCH',
  PROJECT = 'PROJECT'
}

export type SapIntegrationSapSyncState = {
  __typename?: 'SapIntegrationSapSyncState';
  /** Etiqueta de texto opcional que identifica el sistema SAP al que pertenece este estado de sincronización. No es una FK: es el valor de SAP_CONNECTION_ID tomado del entorno en el momento en que el worker actualiza el estado. NULL si la variable no estaba configurada. Junto con entityType forma la clave conceptual (connectionId, entityType); el UNIQUE compuesto se añadirá como migración manual cuando el schema YAML soporte índices compuestos. */
  connectionId?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp de creación del registro de estado. Generado automáticamente. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp de borrado lógico. NULL indica registro activo. Permite retirar un canal de sincronización sin perder el historial de contadores. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Tipo de entidad SAP que se está sincronizando. Ejemplo: "BusinessPartner", "SalesOrder". Junto con connectionId forma la clave conceptual que identifica de forma única el canal de sincronización. Nota: el UNIQUE compuesto (connectionId, entityType) debe añadirse como migración manual hasta que el schema YAML soporte índices compuestos. */
  entityType: Scalars['GraphQLString']['output'];
  /** Contador acumulado de eventos que han terminado en dead-letter para este canal. Se incrementa cuando BullMQ agota los reintentos de un job. Usado como indicador de salud del canal de sincronización. */
  failedCount: Scalars['GraphQLInt']['output'];
  /** Identificador único del estado de sincronización. UUID v4 generado automáticamente. Clave primaria del registro. */
  id: Scalars['ID']['output'];
  /** Timestamp de la última sincronización completada con éxito para este canal. NULL indica que nunca se ha completado una sincronización. Usado para calcular el lag (now - lastSyncAt) en el dashboard de monitorización. */
  lastSyncAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Contador acumulado de eventos procesados con éxito para este canal desde el inicio o desde el último reset. Se incrementa en cada proyección exitosa del worker. */
  processedCount: Scalars['GraphQLInt']['output'];
  /** Identificador secuencial autoincremental. Uso interno. No expuesto en APIs externas. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp de la última modificación. Se actualiza cada vez que el worker actualiza los contadores o el lastSyncAt. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type SapIntegrationUpdateSapEventLogByIdInput = {
  attempts?: InputMaybe<Scalars['GraphQLInt']['input']>;
  connectionId?: InputMaybe<Scalars['GraphQLString']['input']>;
  eventId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  lastAttemptAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  payload?: InputMaybe<Scalars['JSON']['input']>;
  source?: InputMaybe<Scalars['GraphQLString']['input']>;
  status?: InputMaybe<SapIntegrationSapEventLogStatusEnum>;
  time?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  type?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type SapIntegrationUpdateSapEventLogsInput = {
  attempts?: InputMaybe<Scalars['GraphQLInt']['input']>;
  connectionId?: InputMaybe<Scalars['GraphQLString']['input']>;
  eventId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  lastAttemptAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  payload?: InputMaybe<Scalars['JSON']['input']>;
  source?: InputMaybe<Scalars['GraphQLString']['input']>;
  status?: InputMaybe<SapIntegrationSapEventLogStatusEnum>;
  time?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  type?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type SapIntegrationUpdateSapSyncErrorByIdInput = {
  connectionId?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityKey?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityType?: InputMaybe<Scalars['GraphQLString']['input']>;
  errorMessage?: InputMaybe<Scalars['GraphQLString']['input']>;
  eventId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  occurredAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  payload?: InputMaybe<Scalars['JSON']['input']>;
  source?: InputMaybe<SapIntegrationSapSyncErrorSourceEnum>;
  stage?: InputMaybe<SapIntegrationSapSyncErrorStageEnum>;
};

export type SapIntegrationUpdateSapSyncErrorsInput = {
  connectionId?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityKey?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityType?: InputMaybe<Scalars['GraphQLString']['input']>;
  errorMessage?: InputMaybe<Scalars['GraphQLString']['input']>;
  eventId?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  occurredAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  payload?: InputMaybe<Scalars['JSON']['input']>;
  source?: InputMaybe<SapIntegrationSapSyncErrorSourceEnum>;
  stage?: InputMaybe<SapIntegrationSapSyncErrorStageEnum>;
};

export type SapIntegrationUpdateSapSyncStateByIdInput = {
  connectionId?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityType?: InputMaybe<Scalars['GraphQLString']['input']>;
  failedCount?: InputMaybe<Scalars['GraphQLInt']['input']>;
  id: Scalars['ID']['input'];
  lastSyncAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  processedCount?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type SapIntegrationUpdateSapSyncStatesInput = {
  connectionId?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityType?: InputMaybe<Scalars['GraphQLString']['input']>;
  failedCount?: InputMaybe<Scalars['GraphQLInt']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  lastSyncAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  processedCount?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type StorageAccountFileManagerBase64 = {
  __typename?: 'StorageAccountFileManagerBase64';
  base64: Scalars['GraphQLString']['output'];
};

export type StorageAccountFileManagerFile = {
  __typename?: 'StorageAccountFileManagerFile';
  containerName?: Maybe<Scalars['GraphQLString']['output']>;
  extension: Scalars['GraphQLString']['output'];
  filename: Scalars['GraphQLString']['output'];
  height?: Maybe<Scalars['GraphQLInt']['output']>;
  id: Scalars['ID']['output'];
  isUploaded: Scalars['GraphQLBoolean']['output'];
  meta?: Maybe<Scalars['JSON']['output']>;
  mimetype: Scalars['GraphQLString']['output'];
  originFilename: Scalars['GraphQLString']['output'];
  relativePathSegments: Array<Scalars['GraphQLString']['output']>;
  size?: Maybe<Scalars['GraphQLInt']['output']>;
  url?: Maybe<Scalars['GraphQLString']['output']>;
  width?: Maybe<Scalars['GraphQLInt']['output']>;
};

export type StorageAccountFileManagerFileInput = {
  containerName?: InputMaybe<Scalars['GraphQLString']['input']>;
  filename: Scalars['GraphQLString']['input'];
  relativePathSegments: Array<Scalars['GraphQLString']['input']>;
};

export type StorageAccountFileManagerFileUploadedInput = {
  containerName?: InputMaybe<Scalars['GraphQLString']['input']>;
  file: Scalars['Upload']['input'];
  id: Scalars['ID']['input'];
  relativePathSegments: Array<Scalars['GraphQLString']['input']>;
};

export type ToolsCreateCustomFieldDefinitionInput = {
  filterable: Scalars['GraphQLBoolean']['input'];
  groupId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  key: Scalars['GraphQLString']['input'];
  labelI18n?: InputMaybe<Scalars['JSON']['input']>;
  required: Scalars['GraphQLBoolean']['input'];
  scale?: InputMaybe<Scalars['GraphQLInt']['input']>;
  searchable: Scalars['GraphQLBoolean']['input'];
  type: ToolsCustomFieldDefinitionTypeEnum;
};

export type ToolsCreateCustomFieldEntityInput = {
  entityType: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsCreateCustomFieldGroupInput = {
  code: Scalars['GraphQLString']['input'];
  entityTypes?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  icon?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  labelI18n?: InputMaybe<Scalars['JSON']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type ToolsCreateCustomFieldOptionInput = {
  code: Scalars['GraphQLString']['input'];
  definitionId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  labelI18n?: InputMaybe<Scalars['JSON']['input']>;
};

export type ToolsCreateKeyValueInput = {
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  isCached: Scalars['GraphQLBoolean']['input'];
  key: Scalars['GraphQLString']['input'];
  type: ToolsKeyValueTypeEnum;
  value?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsCreateMigrationInput = {
  executedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  executionOrder?: InputMaybe<Scalars['GraphQLInt']['input']>;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  isExecuted: Scalars['GraphQLBoolean']['input'];
  name: Scalars['GraphQLString']['input'];
};

export type ToolsCreateProcedureInput = {
  checkedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  executedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  hash?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  isExecuted: Scalars['GraphQLBoolean']['input'];
  isUpdated: Scalars['GraphQLBoolean']['input'];
  name: Scalars['GraphQLString']['input'];
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  type: ToolsProcedureTypeEnum;
  version: Scalars['GraphQLInt']['input'];
};

export type ToolsCustomFieldDefinition = {
  __typename?: 'ToolsCustomFieldDefinition';
  /** Timestamp when the record was created. Automatically set by the system. Part of the audit trail. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL indicates an active definition. Soft-deleting a definition with live values never destroys them: the definition is marked inactive so the reader raises not-found/inactive and consumers stop surfacing it, while its already-persisted values are retained. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Whether this definition's values are exposed as a per-column filter on the consuming entity's list. Defaults to false; the admin opts a field into filtering explicitly. */
  filterable: Scalars['GraphQLBoolean']['output'];
  group?: Maybe<ToolsCustomFieldGroup>;
  /** Foreign key to the custom_field_group this definition belongs to. Required — every definition SHALL belong to exactly one group. Creating a definition without groupId MUST be rejected by the generated FieldSchema validation, never by hand-written code. */
  groupId: Scalars['ID']['output'];
  /** Unique identifier for the custom field definition. UUID v4 format, generated automatically on creation. This is the value every consumer's <entity>_custom_field_value.definitionId soft-references: a plain uuid, with no physical cross-schema FK. */
  id: Scalars['ID']['output'];
  /** Machine identifier for the definition. Stable, globally unique, used to resolve the definition programmatically (e.g. seeds, integration code). MUST be fixed at creation and MUST stay immutable for the definition's whole lifetime — only label_i18n is editable. Immutability is enforced by hand-written validation in the update handler (business rule BR-TOOLS-CUSTOM-FIELD-001). */
  key: Scalars['GraphQLString']['output'];
  /** Human-readable, translatable label of the field, keyed by locale — e.g. { "en": "Preferred contact method", "es": "Método de contacto preferido" }. Display-only; never used to resolve the definition (that is key's job). Locale keys are validated against the active system-language list (coreLangs) by the create/update handler. */
  labelI18n?: Maybe<Scalars['JSON']['output']>;
  /** Whether a value for this definition is mandatory. Enforced at the value-submission boundary of the consuming entity — a submission that leaves a required definition of an associated group without a non-null value is rejected. NOT enforced atomically inside the parent aggregate's generated create handler. Defaults to false (optional). */
  required: Scalars['GraphQLBoolean']['output'];
  /** Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all custom field definition records. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Number of decimal digits a NUMBER-type value is rounded to before being persisted in value_number. Round before validating: the decimal handler counts the digits of the raw toString(), so an unrounded native float is rejected for exceeding its precision. Meaningful only when type is NUMBER; NULL for every other type. */
  scale?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Whether this definition's values participate in the consuming entity's general (free-text) search box. Only meaningful for TEXT, SELECT, and MULTISELECT — a NUMBER/DATE/BOOLEAN column would type-mismatch an iLike. Defaults to false; the admin opts a field into general search explicitly. */
  searchable: Scalars['GraphQLBoolean']['output'];
  translatedLocales?: Maybe<Array<Scalars['GraphQLString']['output']>>;
  /** Data type of the field's values. TEXT: free text (value_text). NUMBER: decimal, rounded to scale before persisting (value_number). DATE: date-only (value_date). BOOLEAN: true/false (value_boolean). SELECT: single choice among the definition's custom_field_option catalog (value_option_id). MULTISELECT: multiple choices (value_option_ids array). ENCRYPTED: a string stored as ciphertext (value_encrypted), never returned by the API, recoverable only server-side. A type outside this set is rejected by the generated FieldSchema enum validation. Fixed at creation and immutable afterward: changing it would leave existing rows in the old value column, unreadable under the new one. */
  type: ToolsCustomFieldDefinitionTypeEnum;
  /** Timestamp of the last update. Automatically updated by the system on each modification. Part of the audit trail. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export enum ToolsCustomFieldDefinitionTypeEnum {
  BOOLEAN = 'BOOLEAN',
  DATE = 'DATE',
  ENCRYPTED = 'ENCRYPTED',
  MULTISELECT = 'MULTISELECT',
  NUMBER = 'NUMBER',
  SELECT = 'SELECT',
  TEXT = 'TEXT'
}

export type ToolsCustomFieldEntity = {
  __typename?: 'ToolsCustomFieldEntity';
  /** Timestamp when the record was created. Automatically set by the system. Part of the audittrail. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL indicates an active registration. Part of the audit trail. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** The consuming aggregate's aggregateName (BC-prefixed PascalCase, e.g. 'IamTag') — the exactstring a custom_field_group.entityTypes array-contains match resolves against. Globallyunique: one registration row per consuming aggregate. Set once by the registering BC's bootself-registration and never renamed afterwards (renaming would silently break every groupalready associated to the old string). */
  entityType: Scalars['GraphQLString']['output'];
  /** Unique identifier for the custom field entity registration. UUID v4 format, generatedautomatically on creation. */
  id: Scalars['ID']['output'];
  /** Operator-owned enablement flag for this entity in the custom-field-group form's selector.Defaults to true when a BC first self-registers. Boot registration NEVER writes isActive onan existing row — only a human via this module's admin screen can deactivate or reactivatean entry, and that choice survives every reboot of the registering BC. */
  isActive: Scalars['GraphQLBoolean']['output'];
  /** Human-readable display name shown in the custom-field-group form's entityTypes selector(e.g. 'Tags' for entityType 'IamTag'). NULL falls back to the raw entityType string on thefrontend. Refreshed on every boot registration if the registering BC changes it — the oneregistration field that IS re-synced (unlike isActive). */
  label?: Maybe<Scalars['GraphQLString']['output']>;
  /** Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering.Unique across all custom field entity records. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp of the last update. Automatically updated by the system on each modification. Partof the audit trail. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type ToolsCustomFieldGroup = {
  __typename?: 'ToolsCustomFieldGroup';
  /** Machine identifier for the group. Globally unique (DB unique index) and EDITABLE — every persisted relation references the group by its UUID id, nothing resolves the group by code, and the UI only shows it as a display fallback when the label has no translation, so renaming it is safe (product decision 2026-07-19; supersedes the earlier immutability reserve). Any future seed or integration wanting a stable external key must reference the id, not the code. */
  code: Scalars['GraphQLString']['output'];
  /** Timestamp when the record was created. Automatically set by the system. Part of the audit trail. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL indicates an active group. Soft-deleting a group never destroys the values already persisted for its definitions: it only stops the group's definitions from surfacing to consumers. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Category-1 value array WITHOUT identity (catalyst-schema doctrine): each value is the aggregateName of a consuming entity (BC-prefixed PascalCase, e.g. 'IamTag'), a string discriminator that references NO aggregate table — so a pivot would overshoot the criterion. Source of truth for group↔entity associations (replaces the custom_field_group_entity M2M). Sync semantics: replaced atomically on write (never index-diffed); resolution is fail-closed (NULL/empty = associated to nothing). GIN-indexed for array-contains (@>) filtering. */
  entityTypes?: Maybe<Array<Scalars['GraphQLString']['output']>>;
  /** Icon identifier (a lucide icon name) shown next to the group's section header on the consuming entity's form. NULL renders the section without an icon. */
  icon?: Maybe<Scalars['GraphQLString']['output']>;
  /** Unique identifier for the custom field group. UUID v4 format, generated automatically on creation. Referenced by custom_field_definition.groupId. */
  id: Scalars['ID']['output'];
  /** Human-readable, translatable label of the group's section. Declared with its logical scalar type; the embedded i18n strategy derives the physical shape — a label_i18n jsonb map keyed by locale (e.g. { "en": "Shipping details", "es": "Detalles de envío" }), a label_i18n_search_text column for cross-locale iLike search, and the row-level translated_locales column — all computed server-side, never declared here. Display-only; never used to resolve the group (that is code's job). Locale keys are validated against the active system-language list (coreLangs) by the create/update handler. */
  labelI18n?: Maybe<Scalars['JSON']['output']>;
  /** Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all custom field group records. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Display order of this group's section among the other custom-field-group sections rendered on a consuming entity's form. Lower numbers appear first. NULL falls back to alphabetical/creation order. */
  sort?: Maybe<Scalars['GraphQLInt']['output']>;
  translatedLocales?: Maybe<Array<Scalars['GraphQLString']['output']>>;
  /** Timestamp of the last update. Automatically updated by the system on each modification. Part of the audit trail. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type ToolsCustomFieldOption = {
  __typename?: 'ToolsCustomFieldOption';
  /** Machine identifier for the option, unique within its definition (see the uniqueDefinitionIdCode compound index on definitionId). Stable; used to resolve the option programmatically (e.g. seeds, integration code). MUST be fixed at creation and MUST stay immutable for the option's whole lifetime — only the translatable label is editable afterwards, enforced by a guard in the update handler. No catalogued business rule covers this invariant yet (BR-TOOLS-CUSTOM-FIELD-001 governs custom-field-definition.key, a different aggregate). */
  code: Scalars['GraphQLString']['output'];
  /** Timestamp when the record was created. Automatically set by the system. Part of the audit trail. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  definition?: Maybe<ToolsCustomFieldDefinition>;
  /** Foreign key to the custom_field_definition (SELECT/MULTISELECT) this option belongs to. Required — every option SHALL belong to exactly one definition. Combined with code, forms the unique constraint that keeps a machine code unambiguous within its own definition's catalog (a code MAY repeat across different definitions). */
  definitionId: Scalars['ID']['output'];
  /** Soft delete timestamp. NULL indicates an active option. Soft-deleting an option that is still referenced by persisted values never destroys those values; it only stops the option from surfacing as a selectable choice. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Unique identifier for the custom field option. UUID v4 format, generated automatically on creation. This is the value a consumer's <entity>_custom_field_value.value_option_id / value_option_ids soft-reference. */
  id: Scalars['ID']['output'];
  /** Human-readable, translatable label of the option, keyed by locale — e.g. { "en": "Email", "es": "Correo electrónico" }. Display-only; never used to resolve the option (that is code's job). Locale keys are validated against the active system-language list (coreLangs) by the create/update handler. The generator derives the technical columns from this single declaration: label_i18n (the per-locale map), label_i18n_search_text (plain-text concatenation of every locale, for server-side iLike search across all of them — an internal column, deliberately not exposed over GraphQL) and translated_locales (the locale codes actually present, which lets the read path fall back to an available locale when the requested one is missing). Filtering a SELECT/MULTISELECT custom-field column by free text does NOT go through this column: the term is resolved to optionIds client-side via meta.resolveOptionIds, never by joining on the search text (see resolve-custom-field-filter). */
  labelI18n?: Maybe<Scalars['JSON']['output']>;
  /** Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all custom field option records. */
  rowId: Scalars['GraphQLInt']['output'];
  translatedLocales?: Maybe<Array<Scalars['GraphQLString']['output']>>;
  /** Timestamp of the last update. Automatically updated by the system on each modification. Part of the audit trail. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type ToolsKeyValue = {
  __typename?: 'ToolsKeyValue';
  /** Timestamp when the record was created. Automatically set by the system. Part of the audit trail. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL indicates active record. When set, record is excluded from normal queries but preserved for audit trail and potential recovery. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Human-readable explanation of the configuration's purpose and usage. Optional but recommended for documentation. Helps developers understand the configuration's role and expected values. */
  description?: Maybe<Scalars['GraphQLString']['output']>;
  /** Unique identifier for the key-value record. UUID v4 format, generated automatically on creation. */
  id: Scalars['ID']['output'];
  /** Activation status of the configuration. Default: true. Inactive configurations (false) are ignored by the application but preserved for audit or potential reactivation. */
  isActive: Scalars['GraphQLBoolean']['output'];
  /** Indicates if this value should be cached in memory for faster access. Default: false. Set to true for frequently accessed configuration values to improve application performance. */
  isCached: Scalars['GraphQLBoolean']['output'];
  /** Unique identifier key for the configuration value. Maximum 64 characters. Must be unique across all records. Recommended to use dot notation for namespacing (e.g., 'app.feature.enabled', 'email.smtp.host'). */
  key: Scalars['GraphQLString']['output'];
  /** Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all records. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Data type of the stored value. Determines parsing and validation rules. ARRAY: JSON array. BOOLEAN: true/false. DATE: Date without time. NUMBER: Numeric value. OBJECT: JSON object. SECRET: Encrypted sensitive data. STRING: Text value. TIME: Time without date. TIMESTAMP: Date and time. */
  type: ToolsKeyValueTypeEnum;
  /** Timestamp of the last update. Automatically updated by the system on each modification. Part of the audit trail. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Serialized value content. Stored as text regardless of type; parsed based on the type field. NULL indicates no value set. For OBJECT and ARRAY types, stores JSON string. For SECRET type, stores encrypted data. */
  value?: Maybe<Scalars['GraphQLString']['output']>;
};

export enum ToolsKeyValueTypeEnum {
  ARRAY = 'ARRAY',
  BOOLEAN = 'BOOLEAN',
  DATE = 'DATE',
  NUMBER = 'NUMBER',
  OBJECT = 'OBJECT',
  SECRET = 'SECRET',
  STRING = 'STRING',
  TIME = 'TIME',
  TIMESTAMP = 'TIMESTAMP'
}

export type ToolsMigration = {
  __typename?: 'ToolsMigration';
  /** Timestamp when the migration record was created. NULL allowed. Standard audit field for tracking when the migration was registered in the system. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL means active record. When set, migration is excluded from normal queries but preserved for audit trail. Enables safe deletion with recovery capability. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** SQL or script content for reverting the migration (rollback). NULL if not yet defined. Contains the commands to rollback changes made by upScript. Essential for safe migration rollbacks. Seeder-only: not writable via the CRUD API (security hardening SR-1.1). */
  downScript?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp when the migration was executed. NULL indicates not yet executed. Automatically set when isExecuted changes to TRUE. Used for audit trail and execution history. */
  executedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Display and execution order. Lower numbers execute first. NULL allowed for migrations without specific ordering requirements. Unsigned to prevent negative values. Useful for controlling migration sequence beyond version. */
  executionOrder?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Unique identifier for the migration record. UUID v4 format, generated automatically on creation. Primary key for the migrations table. */
  id: Scalars['ID']['output'];
  /** Indicates if this migration is currently active in the system. FALSE by default. When TRUE, the migration is eligible for execution. Use to temporarily disable problematic migrations without deletion. */
  isActive: Scalars['GraphQLBoolean']['output'];
  /** Tracks whether the migration has been successfully executed. FALSE by default. Set to TRUE after successful execution. Used to prevent duplicate migrations and track deployment state. */
  isExecuted: Scalars['GraphQLBoolean']['output'];
  /** Human-readable name of the migration. Typically follows a convention like "create_users_table" or "add_email_to_customers". Maximum 128 characters. Must be descriptive of the migration's purpose. */
  name: Scalars['GraphQLString']['output'];
  /** Auto-incrementing numeric identifier for ordering and quick lookups. Unique across all migrations. Used for sorting migrations chronologically by creation order. */
  rowId: Scalars['GraphQLInt']['output'];
  /** SQL or script content for applying the migration (forward). NULL if not yet defined. Contains the commands to upgrade the database schema or data. Unlimited length for complex migrations. Seeder-only: not writable via the CRUD API (security hardening SR-1.1). */
  upScript?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp of the last update to the migration record. NULL allowed. Standard audit field for tracking modifications to migration metadata. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type ToolsProcedure = {
  __typename?: 'ToolsProcedure';
  /** Timestamp of last hash verification against deployed database object. Updated by check-script endpoint. */
  checkedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp when this procedure record was created in the system. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. When set, the procedure is marked for removal but kept for audit trail. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** SQL script to remove or revert the stored procedure/function/trigger. Typically a DROP statement. Used for rollback scenarios. Seeder-only: not writable via the CRUD API (security hardening SR-1.1). */
  downScript?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp when the upScript was successfully executed. Automatically set by the run-scripts endpoint. */
  executedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** SHA-256 hash of the upScript content. Used to detect changes between local script and deployed version. Triggers isUpdated flag when mismatch detected. */
  hash?: Maybe<Scalars['GraphQLString']['output']>;
  /** Unique identifier for the procedure. UUID v4 format, generated automatically on creation. */
  id: Scalars['ID']['output'];
  /** Indicates if this procedure version is currently active in the database. Only one version per procedure name should be active. */
  isActive: Scalars['GraphQLBoolean']['output'];
  /** Indicates if the upScript has been executed against the database. Set automatically by the run-scripts API endpoint. */
  isExecuted: Scalars['GraphQLBoolean']['output'];
  /** Indicates if the procedure was modified after initial execution. Detected via hash comparison. Used to trigger re-deployment. */
  isUpdated: Scalars['GraphQLBoolean']['output'];
  /** Name of the stored procedure, function, or trigger. Must match the actual database object name for proper tracking. Example: calculate_order_total or trigger_audit_log. */
  name: Scalars['GraphQLString']['output'];
  /** Auto-incremented numeric identifier. Used for sorting and quick lookups. Guaranteed to be sequential and unique. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Execution order within the same version. Lower numbers execute first. Used when multiple procedures have dependencies. */
  sort?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Type of database object. FUNCTION: Returns a value and can be used in SELECT statements. PROCEDURE: Executes actions without returning a value. TRIGGER: Automatically fires on table events (INSERT/UPDATE/DELETE). */
  type: ToolsProcedureTypeEnum;
  /** SQL script to create or update the stored procedure/function/trigger. Contains the full CREATE OR REPLACE statement. Executed when deploying the procedure. Seeder-only: not writable via the CRUD API (security hardening SR-1.1). */
  upScript?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp when this procedure record was last modified. Automatically updated on any field change. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Per-procedure correlative revision number (1,2,3…), not semver; the highest version is the desired deployed state. */
  version: Scalars['GraphQLInt']['output'];
};

export enum ToolsProcedureTypeEnum {
  FUNCTION = 'FUNCTION',
  PROCEDURE = 'PROCEDURE',
  TRIGGER = 'TRIGGER'
}

export type ToolsUpdateCustomFieldDefinitionByIdInput = {
  filterable?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  groupId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  key?: InputMaybe<Scalars['GraphQLString']['input']>;
  labelI18n?: InputMaybe<Scalars['JSON']['input']>;
  required?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  scale?: InputMaybe<Scalars['GraphQLInt']['input']>;
  searchable?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
};

export type ToolsUpdateCustomFieldDefinitionsInput = {
  filterable?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  groupId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  key?: InputMaybe<Scalars['GraphQLString']['input']>;
  labelI18n?: InputMaybe<Scalars['JSON']['input']>;
  required?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  scale?: InputMaybe<Scalars['GraphQLInt']['input']>;
  searchable?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
};

export type ToolsUpdateCustomFieldEntitiesInput = {
  entityType?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsUpdateCustomFieldEntityByIdInput = {
  entityType?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  label?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsUpdateCustomFieldGroupByIdInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityTypes?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  icon?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  labelI18n?: InputMaybe<Scalars['JSON']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type ToolsUpdateCustomFieldGroupsInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  entityTypes?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  icon?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  labelI18n?: InputMaybe<Scalars['JSON']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type ToolsUpdateCustomFieldOptionByIdInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  definitionId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  labelI18n?: InputMaybe<Scalars['JSON']['input']>;
};

export type ToolsUpdateCustomFieldOptionsInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  definitionId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  labelI18n?: InputMaybe<Scalars['JSON']['input']>;
};

export type ToolsUpdateKeyValueByIdInput = {
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isCached?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  key?: InputMaybe<Scalars['GraphQLString']['input']>;
  type?: InputMaybe<ToolsKeyValueTypeEnum>;
  value?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsUpdateKeyValuesInput = {
  description?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isCached?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  key?: InputMaybe<Scalars['GraphQLString']['input']>;
  type?: InputMaybe<ToolsKeyValueTypeEnum>;
  value?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsUpdateMigrationByIdInput = {
  executedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  executionOrder?: InputMaybe<Scalars['GraphQLInt']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isExecuted?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsUpdateMigrationsInput = {
  executedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  executionOrder?: InputMaybe<Scalars['GraphQLInt']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isExecuted?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type ToolsUpdateProcedureByIdInput = {
  checkedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  executedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  hash?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isExecuted?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isUpdated?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  type?: InputMaybe<ToolsProcedureTypeEnum>;
  version?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type ToolsUpdateProceduresInput = {
  checkedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  executedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  hash?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isExecuted?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  isUpdated?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  type?: InputMaybe<ToolsProcedureTypeEnum>;
  version?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type OAuthCreateTokenMutationVariables = Exact<{
  payload: OAuthCreateTokenInput;
}>;


export type OAuthCreateTokenMutation = { __typename?: 'Mutation', oAuthCreateToken: { __typename?: 'OAuthTokens', accessToken: string, refreshToken: string } };

export type OAuthRevokeTokenMutationVariables = Exact<{
  payload: OAuthRevokeTokenInput;
}>;


export type OAuthRevokeTokenMutation = { __typename?: 'Mutation', oAuthRevokeToken: boolean };

export type OAuthCreateImpersonateTokenMutationVariables = Exact<{
  payload: OAuthCreateImpersonateTokenInput;
}>;


export type OAuthCreateImpersonateTokenMutation = { __typename?: 'Mutation', oAuthCreateImpersonateToken: { __typename?: 'OAuthImpersonateTokens', accessToken: string, tokenType: string, expiresIn: number } };

export type CoreGetLangsQueryVariables = Exact<{ [key: string]: never; }>;


export type CoreGetLangsQuery = { __typename?: 'Query', coreGetLangs: Array<{ __typename?: 'CoreLang', id: string, name: string, image?: string | null, iso6392: string, iso6393: string, ietf: string, customCode?: string | null, dir: CoreLangDir, sort?: number | null, isActive: boolean } | null> };

export type BusinessPartnerPortalBusinessPartnerFieldsFragment = { __typename?: 'BusinessPartnerPortalBusinessPartner', tenantId: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null };

export type BusinessPartnerPortalPaginateBusinessPartnersQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalPaginateBusinessPartnersQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type BusinessPartnerPortalGetBusinessPartnersQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalGetBusinessPartnersQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, tenantId: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null } | null> };

export type BusinessPartnerPortalFindBusinessPartnerByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindBusinessPartnerByIdQuery = { __typename?: 'Query', object?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, tenantId: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null } | null };

export type BusinessPartnerPortalFindBusinessPartnerQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindBusinessPartnerQuery = { __typename?: 'Query', object?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, tenantId: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null } | null };

export type BusinessPartnerPortalCreateBusinessPartnerMutationVariables = Exact<{
  payload: BusinessPartnerPortalCreateBusinessPartnerInput;
}>;


export type BusinessPartnerPortalCreateBusinessPartnerMutation = { __typename?: 'Mutation', businessPartnerPortalCreateBusinessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', tenantId: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null } | null };

export type BusinessPartnerPortalUpdateBusinessPartnerByIdMutationVariables = Exact<{
  payload: BusinessPartnerPortalUpdateBusinessPartnerByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalUpdateBusinessPartnerByIdMutation = { __typename?: 'Mutation', businessPartnerPortalUpdateBusinessPartnerById?: { __typename?: 'BusinessPartnerPortalBusinessPartner', tenantId: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null } | null };

export type BusinessPartnerPortalDeleteBusinessPartnerByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalDeleteBusinessPartnerByIdMutation = { __typename?: 'Mutation', businessPartnerPortalDeleteBusinessPartnerById?: { __typename?: 'BusinessPartnerPortalBusinessPartner', tenantId: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null } | null };

export type BusinessPartnerPortalLegalEntityFieldsFragment = { __typename?: 'BusinessPartnerPortalLegalEntity', rowId: number, code: string, externalId?: string | null, name: string, legalName?: string | null, tin: string, registrationNumber?: string | null, addressLine1?: string | null, addressLine2?: string | null, city?: string | null, postalCode?: string | null, countryId: string, administrativeAreaLevel1Id?: string | null, administrativeAreaLevel2Id?: string | null, administrativeAreaLevel3Id?: string | null, mailboxAddress?: string | null, isConfigurationComplete: boolean, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null, administrativeAreaLevel1?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null } | null, administrativeAreaLevel2?: { __typename?: 'CommonAdministrativeAreaLevel2', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel2MapTypeEnum | null } | null, administrativeAreaLevel3?: { __typename?: 'CommonAdministrativeAreaLevel3', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel3MapTypeEnum | null } | null };

export type BusinessPartnerPortalPaginateLegalEntitiesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalPaginateLegalEntitiesQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type BusinessPartnerPortalGetLegalEntitiesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalGetLegalEntitiesQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'BusinessPartnerPortalLegalEntity', id: string, rowId: number, code: string, externalId?: string | null, name: string, legalName?: string | null, tin: string, registrationNumber?: string | null, addressLine1?: string | null, addressLine2?: string | null, city?: string | null, postalCode?: string | null, countryId: string, administrativeAreaLevel1Id?: string | null, administrativeAreaLevel2Id?: string | null, administrativeAreaLevel3Id?: string | null, mailboxAddress?: string | null, isConfigurationComplete: boolean, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null, administrativeAreaLevel1?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null } | null, administrativeAreaLevel2?: { __typename?: 'CommonAdministrativeAreaLevel2', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel2MapTypeEnum | null } | null, administrativeAreaLevel3?: { __typename?: 'CommonAdministrativeAreaLevel3', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel3MapTypeEnum | null } | null } | null> };

export type BusinessPartnerPortalFindLegalEntityByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindLegalEntityByIdQuery = { __typename?: 'Query', object?: { __typename?: 'BusinessPartnerPortalLegalEntity', id: string, rowId: number, code: string, externalId?: string | null, name: string, legalName?: string | null, tin: string, registrationNumber?: string | null, addressLine1?: string | null, addressLine2?: string | null, city?: string | null, postalCode?: string | null, countryId: string, administrativeAreaLevel1Id?: string | null, administrativeAreaLevel2Id?: string | null, administrativeAreaLevel3Id?: string | null, mailboxAddress?: string | null, isConfigurationComplete: boolean, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null, administrativeAreaLevel1?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null } | null, administrativeAreaLevel2?: { __typename?: 'CommonAdministrativeAreaLevel2', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel2MapTypeEnum | null } | null, administrativeAreaLevel3?: { __typename?: 'CommonAdministrativeAreaLevel3', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel3MapTypeEnum | null } | null } | null };

export type BusinessPartnerPortalFindLegalEntityQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindLegalEntityQuery = { __typename?: 'Query', object?: { __typename?: 'BusinessPartnerPortalLegalEntity', id: string, rowId: number, code: string, externalId?: string | null, name: string, legalName?: string | null, tin: string, registrationNumber?: string | null, addressLine1?: string | null, addressLine2?: string | null, city?: string | null, postalCode?: string | null, countryId: string, administrativeAreaLevel1Id?: string | null, administrativeAreaLevel2Id?: string | null, administrativeAreaLevel3Id?: string | null, mailboxAddress?: string | null, isConfigurationComplete: boolean, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null, administrativeAreaLevel1?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null } | null, administrativeAreaLevel2?: { __typename?: 'CommonAdministrativeAreaLevel2', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel2MapTypeEnum | null } | null, administrativeAreaLevel3?: { __typename?: 'CommonAdministrativeAreaLevel3', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel3MapTypeEnum | null } | null } | null };

export type BusinessPartnerPortalCreateLegalEntityMutationVariables = Exact<{
  payload: BusinessPartnerPortalCreateLegalEntityInput;
}>;


export type BusinessPartnerPortalCreateLegalEntityMutation = { __typename?: 'Mutation', businessPartnerPortalCreateLegalEntity?: { __typename?: 'BusinessPartnerPortalLegalEntity', rowId: number, code: string, externalId?: string | null, name: string, legalName?: string | null, tin: string, registrationNumber?: string | null, addressLine1?: string | null, addressLine2?: string | null, city?: string | null, postalCode?: string | null, countryId: string, administrativeAreaLevel1Id?: string | null, administrativeAreaLevel2Id?: string | null, administrativeAreaLevel3Id?: string | null, mailboxAddress?: string | null, isConfigurationComplete: boolean, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null, administrativeAreaLevel1?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null } | null, administrativeAreaLevel2?: { __typename?: 'CommonAdministrativeAreaLevel2', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel2MapTypeEnum | null } | null, administrativeAreaLevel3?: { __typename?: 'CommonAdministrativeAreaLevel3', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel3MapTypeEnum | null } | null } | null };

export type BusinessPartnerPortalUpdateLegalEntityByIdMutationVariables = Exact<{
  payload: BusinessPartnerPortalUpdateLegalEntityByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalUpdateLegalEntityByIdMutation = { __typename?: 'Mutation', businessPartnerPortalUpdateLegalEntityById?: { __typename?: 'BusinessPartnerPortalLegalEntity', rowId: number, code: string, externalId?: string | null, name: string, legalName?: string | null, tin: string, registrationNumber?: string | null, addressLine1?: string | null, addressLine2?: string | null, city?: string | null, postalCode?: string | null, countryId: string, administrativeAreaLevel1Id?: string | null, administrativeAreaLevel2Id?: string | null, administrativeAreaLevel3Id?: string | null, mailboxAddress?: string | null, isConfigurationComplete: boolean, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null, administrativeAreaLevel1?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null } | null, administrativeAreaLevel2?: { __typename?: 'CommonAdministrativeAreaLevel2', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel2MapTypeEnum | null } | null, administrativeAreaLevel3?: { __typename?: 'CommonAdministrativeAreaLevel3', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel3MapTypeEnum | null } | null } | null };

export type BusinessPartnerPortalDeleteLegalEntityByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalDeleteLegalEntityByIdMutation = { __typename?: 'Mutation', businessPartnerPortalDeleteLegalEntityById?: { __typename?: 'BusinessPartnerPortalLegalEntity', rowId: number, code: string, externalId?: string | null, name: string, legalName?: string | null, tin: string, registrationNumber?: string | null, addressLine1?: string | null, addressLine2?: string | null, city?: string | null, postalCode?: string | null, countryId: string, administrativeAreaLevel1Id?: string | null, administrativeAreaLevel2Id?: string | null, administrativeAreaLevel3Id?: string | null, mailboxAddress?: string | null, isConfigurationComplete: boolean, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null, administrativeAreaLevel1?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null } | null, administrativeAreaLevel2?: { __typename?: 'CommonAdministrativeAreaLevel2', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel2MapTypeEnum | null } | null, administrativeAreaLevel3?: { __typename?: 'CommonAdministrativeAreaLevel3', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel3MapTypeEnum | null } | null } | null };

export type BusinessPartnerPortalOperationTypeFieldsFragment = { __typename?: 'BusinessPartnerPortalOperationType', rowId: number, code: string, name: string, description?: string | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null };

export type BusinessPartnerPortalPaginateOperationTypesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalPaginateOperationTypesQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type BusinessPartnerPortalGetOperationTypesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalGetOperationTypesQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'BusinessPartnerPortalOperationType', id: string, rowId: number, code: string, name: string, description?: string | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null> };

export type BusinessPartnerPortalFindOperationTypeByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindOperationTypeByIdQuery = { __typename?: 'Query', object?: { __typename?: 'BusinessPartnerPortalOperationType', id: string, rowId: number, code: string, name: string, description?: string | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type BusinessPartnerPortalFindOperationTypeQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindOperationTypeQuery = { __typename?: 'Query', object?: { __typename?: 'BusinessPartnerPortalOperationType', id: string, rowId: number, code: string, name: string, description?: string | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type BusinessPartnerPortalCreateOperationTypeMutationVariables = Exact<{
  payload: BusinessPartnerPortalCreateOperationTypeInput;
}>;


export type BusinessPartnerPortalCreateOperationTypeMutation = { __typename?: 'Mutation', businessPartnerPortalCreateOperationType?: { __typename?: 'BusinessPartnerPortalOperationType', rowId: number, code: string, name: string, description?: string | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type BusinessPartnerPortalUpdateOperationTypeByIdMutationVariables = Exact<{
  payload: BusinessPartnerPortalUpdateOperationTypeByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalUpdateOperationTypeByIdMutation = { __typename?: 'Mutation', businessPartnerPortalUpdateOperationTypeById?: { __typename?: 'BusinessPartnerPortalOperationType', rowId: number, code: string, name: string, description?: string | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type BusinessPartnerPortalUpdateOperationTypesMutationVariables = Exact<{
  payload: BusinessPartnerPortalUpdateOperationTypesInput;
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalUpdateOperationTypesMutation = { __typename?: 'Mutation', businessPartnerPortalUpdateOperationTypes: Array<{ __typename?: 'BusinessPartnerPortalOperationType', rowId: number, code: string, name: string, description?: string | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null> };

export type BusinessPartnerPortalDeleteOperationTypeByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalDeleteOperationTypeByIdMutation = { __typename?: 'Mutation', businessPartnerPortalDeleteOperationTypeById?: { __typename?: 'BusinessPartnerPortalOperationType', rowId: number, code: string, name: string, description?: string | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type BusinessPartnerPortalDeleteOperationTypesMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalDeleteOperationTypesMutation = { __typename?: 'Mutation', businessPartnerPortalDeleteOperationTypes: Array<{ __typename?: 'BusinessPartnerPortalOperationType', rowId: number, code: string, name: string, description?: string | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null> };

export type BusinessPartnerPortalPartnerContactFieldsFragment = { __typename?: 'BusinessPartnerPortalPartnerContact', rowId: number, tenantId: string, businessPartnerId: string, firstName: string, lastName: string, position?: string | null, department?: string | null, email: string, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, mobile?: string | null, mobileCountryPrefix?: string | null, mobileSanitized?: string | null, isPrincipal: boolean, isActive: boolean, isUser: boolean, accountId?: string | null, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null };

export type BusinessPartnerPortalPaginatePartnerContactsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalPaginatePartnerContactsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type BusinessPartnerPortalGetPartnerContactsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalGetPartnerContactsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'BusinessPartnerPortalPartnerContact', id: string, rowId: number, tenantId: string, businessPartnerId: string, firstName: string, lastName: string, position?: string | null, department?: string | null, email: string, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, mobile?: string | null, mobileCountryPrefix?: string | null, mobileSanitized?: string | null, isPrincipal: boolean, isActive: boolean, isUser: boolean, accountId?: string | null, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null } | null> };

export type BusinessPartnerPortalFindPartnerContactByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindPartnerContactByIdQuery = { __typename?: 'Query', object?: { __typename?: 'BusinessPartnerPortalPartnerContact', id: string, rowId: number, tenantId: string, businessPartnerId: string, firstName: string, lastName: string, position?: string | null, department?: string | null, email: string, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, mobile?: string | null, mobileCountryPrefix?: string | null, mobileSanitized?: string | null, isPrincipal: boolean, isActive: boolean, isUser: boolean, accountId?: string | null, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null } | null };

export type BusinessPartnerPortalFindPartnerContactQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindPartnerContactQuery = { __typename?: 'Query', object?: { __typename?: 'BusinessPartnerPortalPartnerContact', id: string, rowId: number, tenantId: string, businessPartnerId: string, firstName: string, lastName: string, position?: string | null, department?: string | null, email: string, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, mobile?: string | null, mobileCountryPrefix?: string | null, mobileSanitized?: string | null, isPrincipal: boolean, isActive: boolean, isUser: boolean, accountId?: string | null, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null } | null };

export type BusinessPartnerPortalCreatePartnerContactMutationVariables = Exact<{
  payload: BusinessPartnerPortalCreatePartnerContactInput;
}>;


export type BusinessPartnerPortalCreatePartnerContactMutation = { __typename?: 'Mutation', businessPartnerPortalCreatePartnerContact?: { __typename?: 'BusinessPartnerPortalPartnerContact', rowId: number, tenantId: string, businessPartnerId: string, firstName: string, lastName: string, position?: string | null, department?: string | null, email: string, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, mobile?: string | null, mobileCountryPrefix?: string | null, mobileSanitized?: string | null, isPrincipal: boolean, isActive: boolean, isUser: boolean, accountId?: string | null, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null } | null };

export type BusinessPartnerPortalUpdatePartnerContactByIdMutationVariables = Exact<{
  payload: BusinessPartnerPortalUpdatePartnerContactByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalUpdatePartnerContactByIdMutation = { __typename?: 'Mutation', businessPartnerPortalUpdatePartnerContactById?: { __typename?: 'BusinessPartnerPortalPartnerContact', rowId: number, tenantId: string, businessPartnerId: string, firstName: string, lastName: string, position?: string | null, department?: string | null, email: string, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, mobile?: string | null, mobileCountryPrefix?: string | null, mobileSanitized?: string | null, isPrincipal: boolean, isActive: boolean, isUser: boolean, accountId?: string | null, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null } | null };

export type BusinessPartnerPortalUpdatePartnerContactsMutationVariables = Exact<{
  payload: BusinessPartnerPortalUpdatePartnerContactsInput;
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalUpdatePartnerContactsMutation = { __typename?: 'Mutation', businessPartnerPortalUpdatePartnerContacts: Array<{ __typename?: 'BusinessPartnerPortalPartnerContact', rowId: number, tenantId: string, businessPartnerId: string, firstName: string, lastName: string, position?: string | null, department?: string | null, email: string, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, mobile?: string | null, mobileCountryPrefix?: string | null, mobileSanitized?: string | null, isPrincipal: boolean, isActive: boolean, isUser: boolean, accountId?: string | null, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null } | null> };

export type BusinessPartnerPortalDeletePartnerContactByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalDeletePartnerContactByIdMutation = { __typename?: 'Mutation', businessPartnerPortalDeletePartnerContactById?: { __typename?: 'BusinessPartnerPortalPartnerContact', rowId: number, tenantId: string, businessPartnerId: string, firstName: string, lastName: string, position?: string | null, department?: string | null, email: string, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, mobile?: string | null, mobileCountryPrefix?: string | null, mobileSanitized?: string | null, isPrincipal: boolean, isActive: boolean, isUser: boolean, accountId?: string | null, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null } | null };

export type BusinessPartnerPortalPaginatePartnerContactTenantQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalPaginatePartnerContactTenantQuery = { __typename?: 'Query', businessPartnerPortalPaginatePartnerContactTenant: Array<{ __typename?: 'BusinessPartnerPortalPartnerContact', rowId: number, tenantId: string, businessPartnerId: string, firstName: string, lastName: string, position?: string | null, department?: string | null, email: string, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, mobile?: string | null, mobileCountryPrefix?: string | null, mobileSanitized?: string | null, isPrincipal: boolean, isActive: boolean, isUser: boolean, accountId?: string | null, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null } | null> };

export type BusinessPartnerPortalFindByIdPartnerContactTenantQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindByIdPartnerContactTenantQuery = { __typename?: 'Query', businessPartnerPortalFindByIdPartnerContactTenant: Array<{ __typename?: 'BusinessPartnerPortalPartnerContact', rowId: number, tenantId: string, businessPartnerId: string, firstName: string, lastName: string, position?: string | null, department?: string | null, email: string, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, mobile?: string | null, mobileCountryPrefix?: string | null, mobileSanitized?: string | null, isPrincipal: boolean, isActive: boolean, isUser: boolean, accountId?: string | null, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null } | null> };

export type BusinessPartnerPortalCreatePartnerContactTenantMutationVariables = Exact<{
  payload: BusinessPartnerPortalUpdatePartnerContactByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalCreatePartnerContactTenantMutation = { __typename?: 'Mutation', businessPartnerPortalCreatePartnerContactTenant: boolean };

export type BusinessPartnerPortalUpdateByIdPartnerContactTenantMutationVariables = Exact<{
  payload: BusinessPartnerPortalUpdatePartnerContactByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalUpdateByIdPartnerContactTenantMutation = { __typename?: 'Mutation', businessPartnerPortalUpdateByIdPartnerContactTenant: boolean };

export type BusinessPartnerPortalDeleteByIdPartnerContactTenantMutationVariables = Exact<{
  payload: BusinessPartnerPortalUpdatePartnerContactByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalDeleteByIdPartnerContactTenantMutation = { __typename?: 'Mutation', businessPartnerPortalDeleteByIdPartnerContactTenant: boolean };

export type BusinessPartnerPortalPaymentCollectionModeFieldsFragment = { __typename?: 'BusinessPartnerPortalPaymentCollectionMode', rowId: number, businessPartnerId: string, paymentModeId: string, label?: string | null, accountNumber?: string | null, accountHolderName?: string | null, bankName?: string | null, routingNumber?: string | null, iban?: string | null, swiftCode?: string | null, currencyCode?: string | null, expirationDate?: string | null, isPrimary: boolean, isActive: boolean, notes?: string | null, lastUsedAt?: string | null, createdAt?: string | null, updatedAt?: string | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, paymentMode?: { __typename?: 'BusinessPartnerPortalPaymentMode', id: string, rowId: number, externalId?: string | null, code?: string | null, name: string, description?: string | null, type: BusinessPartnerPortalPaymentModeTypeEnum, isAccountNumberRequired: boolean, isRoutingInfoRequired: boolean, isRecurringSupported: boolean, sort?: number | null, isActive: boolean, meta?: any | null } | null };

export type BusinessPartnerPortalPaginatePaymentCollectionModesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalPaginatePaymentCollectionModesQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type BusinessPartnerPortalGetPaymentCollectionModesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalGetPaymentCollectionModesQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'BusinessPartnerPortalPaymentCollectionMode', id: string, rowId: number, businessPartnerId: string, paymentModeId: string, label?: string | null, accountNumber?: string | null, accountHolderName?: string | null, bankName?: string | null, routingNumber?: string | null, iban?: string | null, swiftCode?: string | null, currencyCode?: string | null, expirationDate?: string | null, isPrimary: boolean, isActive: boolean, notes?: string | null, lastUsedAt?: string | null, createdAt?: string | null, updatedAt?: string | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, paymentMode?: { __typename?: 'BusinessPartnerPortalPaymentMode', id: string, rowId: number, externalId?: string | null, code?: string | null, name: string, description?: string | null, type: BusinessPartnerPortalPaymentModeTypeEnum, isAccountNumberRequired: boolean, isRoutingInfoRequired: boolean, isRecurringSupported: boolean, sort?: number | null, isActive: boolean, meta?: any | null } | null } | null> };

export type BusinessPartnerPortalFindPaymentCollectionModeByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindPaymentCollectionModeByIdQuery = { __typename?: 'Query', object?: { __typename?: 'BusinessPartnerPortalPaymentCollectionMode', id: string, rowId: number, businessPartnerId: string, paymentModeId: string, label?: string | null, accountNumber?: string | null, accountHolderName?: string | null, bankName?: string | null, routingNumber?: string | null, iban?: string | null, swiftCode?: string | null, currencyCode?: string | null, expirationDate?: string | null, isPrimary: boolean, isActive: boolean, notes?: string | null, lastUsedAt?: string | null, createdAt?: string | null, updatedAt?: string | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, paymentMode?: { __typename?: 'BusinessPartnerPortalPaymentMode', id: string, rowId: number, externalId?: string | null, code?: string | null, name: string, description?: string | null, type: BusinessPartnerPortalPaymentModeTypeEnum, isAccountNumberRequired: boolean, isRoutingInfoRequired: boolean, isRecurringSupported: boolean, sort?: number | null, isActive: boolean, meta?: any | null } | null } | null };

export type BusinessPartnerPortalFindPaymentCollectionModeQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindPaymentCollectionModeQuery = { __typename?: 'Query', object?: { __typename?: 'BusinessPartnerPortalPaymentCollectionMode', id: string, rowId: number, businessPartnerId: string, paymentModeId: string, label?: string | null, accountNumber?: string | null, accountHolderName?: string | null, bankName?: string | null, routingNumber?: string | null, iban?: string | null, swiftCode?: string | null, currencyCode?: string | null, expirationDate?: string | null, isPrimary: boolean, isActive: boolean, notes?: string | null, lastUsedAt?: string | null, createdAt?: string | null, updatedAt?: string | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, paymentMode?: { __typename?: 'BusinessPartnerPortalPaymentMode', id: string, rowId: number, externalId?: string | null, code?: string | null, name: string, description?: string | null, type: BusinessPartnerPortalPaymentModeTypeEnum, isAccountNumberRequired: boolean, isRoutingInfoRequired: boolean, isRecurringSupported: boolean, sort?: number | null, isActive: boolean, meta?: any | null } | null } | null };

export type BusinessPartnerPortalCreatePaymentCollectionModeMutationVariables = Exact<{
  payload: BusinessPartnerPortalCreatePaymentCollectionModeInput;
}>;


export type BusinessPartnerPortalCreatePaymentCollectionModeMutation = { __typename?: 'Mutation', businessPartnerPortalCreatePaymentCollectionMode?: { __typename?: 'BusinessPartnerPortalPaymentCollectionMode', rowId: number, businessPartnerId: string, paymentModeId: string, label?: string | null, accountNumber?: string | null, accountHolderName?: string | null, bankName?: string | null, routingNumber?: string | null, iban?: string | null, swiftCode?: string | null, currencyCode?: string | null, expirationDate?: string | null, isPrimary: boolean, isActive: boolean, notes?: string | null, lastUsedAt?: string | null, createdAt?: string | null, updatedAt?: string | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, paymentMode?: { __typename?: 'BusinessPartnerPortalPaymentMode', id: string, rowId: number, externalId?: string | null, code?: string | null, name: string, description?: string | null, type: BusinessPartnerPortalPaymentModeTypeEnum, isAccountNumberRequired: boolean, isRoutingInfoRequired: boolean, isRecurringSupported: boolean, sort?: number | null, isActive: boolean, meta?: any | null } | null } | null };

export type BusinessPartnerPortalUpdatePaymentCollectionModeByIdMutationVariables = Exact<{
  payload: BusinessPartnerPortalUpdatePaymentCollectionModeByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalUpdatePaymentCollectionModeByIdMutation = { __typename?: 'Mutation', businessPartnerPortalUpdatePaymentCollectionModeById?: { __typename?: 'BusinessPartnerPortalPaymentCollectionMode', rowId: number, businessPartnerId: string, paymentModeId: string, label?: string | null, accountNumber?: string | null, accountHolderName?: string | null, bankName?: string | null, routingNumber?: string | null, iban?: string | null, swiftCode?: string | null, currencyCode?: string | null, expirationDate?: string | null, isPrimary: boolean, isActive: boolean, notes?: string | null, lastUsedAt?: string | null, createdAt?: string | null, updatedAt?: string | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, paymentMode?: { __typename?: 'BusinessPartnerPortalPaymentMode', id: string, rowId: number, externalId?: string | null, code?: string | null, name: string, description?: string | null, type: BusinessPartnerPortalPaymentModeTypeEnum, isAccountNumberRequired: boolean, isRoutingInfoRequired: boolean, isRecurringSupported: boolean, sort?: number | null, isActive: boolean, meta?: any | null } | null } | null };

export type BusinessPartnerPortalDeletePaymentCollectionModeByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalDeletePaymentCollectionModeByIdMutation = { __typename?: 'Mutation', businessPartnerPortalDeletePaymentCollectionModeById?: { __typename?: 'BusinessPartnerPortalPaymentCollectionMode', rowId: number, businessPartnerId: string, paymentModeId: string, label?: string | null, accountNumber?: string | null, accountHolderName?: string | null, bankName?: string | null, routingNumber?: string | null, iban?: string | null, swiftCode?: string | null, currencyCode?: string | null, expirationDate?: string | null, isPrimary: boolean, isActive: boolean, notes?: string | null, lastUsedAt?: string | null, createdAt?: string | null, updatedAt?: string | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, paymentMode?: { __typename?: 'BusinessPartnerPortalPaymentMode', id: string, rowId: number, externalId?: string | null, code?: string | null, name: string, description?: string | null, type: BusinessPartnerPortalPaymentModeTypeEnum, isAccountNumberRequired: boolean, isRoutingInfoRequired: boolean, isRecurringSupported: boolean, sort?: number | null, isActive: boolean, meta?: any | null } | null } | null };

export type BusinessPartnerPortalPaymentModeFieldsFragment = { __typename?: 'BusinessPartnerPortalPaymentMode', rowId: number, externalId?: string | null, code?: string | null, name: string, description?: string | null, type: BusinessPartnerPortalPaymentModeTypeEnum, isAccountNumberRequired: boolean, isRoutingInfoRequired: boolean, isRecurringSupported: boolean, sort?: number | null, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null };

export type BusinessPartnerPortalPaginatePaymentModesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalPaginatePaymentModesQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type BusinessPartnerPortalGetPaymentModesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalGetPaymentModesQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'BusinessPartnerPortalPaymentMode', id: string, rowId: number, externalId?: string | null, code?: string | null, name: string, description?: string | null, type: BusinessPartnerPortalPaymentModeTypeEnum, isAccountNumberRequired: boolean, isRoutingInfoRequired: boolean, isRecurringSupported: boolean, sort?: number | null, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null } | null> };

export type BusinessPartnerPortalFindPaymentModeByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindPaymentModeByIdQuery = { __typename?: 'Query', object?: { __typename?: 'BusinessPartnerPortalPaymentMode', id: string, rowId: number, externalId?: string | null, code?: string | null, name: string, description?: string | null, type: BusinessPartnerPortalPaymentModeTypeEnum, isAccountNumberRequired: boolean, isRoutingInfoRequired: boolean, isRecurringSupported: boolean, sort?: number | null, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type BusinessPartnerPortalFindPaymentModeQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindPaymentModeQuery = { __typename?: 'Query', object?: { __typename?: 'BusinessPartnerPortalPaymentMode', id: string, rowId: number, externalId?: string | null, code?: string | null, name: string, description?: string | null, type: BusinessPartnerPortalPaymentModeTypeEnum, isAccountNumberRequired: boolean, isRoutingInfoRequired: boolean, isRecurringSupported: boolean, sort?: number | null, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type BusinessPartnerPortalCreatePaymentModeMutationVariables = Exact<{
  payload: BusinessPartnerPortalCreatePaymentModeInput;
}>;


export type BusinessPartnerPortalCreatePaymentModeMutation = { __typename?: 'Mutation', businessPartnerPortalCreatePaymentMode?: { __typename?: 'BusinessPartnerPortalPaymentMode', rowId: number, externalId?: string | null, code?: string | null, name: string, description?: string | null, type: BusinessPartnerPortalPaymentModeTypeEnum, isAccountNumberRequired: boolean, isRoutingInfoRequired: boolean, isRecurringSupported: boolean, sort?: number | null, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type BusinessPartnerPortalUpdatePaymentModeByIdMutationVariables = Exact<{
  payload: BusinessPartnerPortalUpdatePaymentModeByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalUpdatePaymentModeByIdMutation = { __typename?: 'Mutation', businessPartnerPortalUpdatePaymentModeById?: { __typename?: 'BusinessPartnerPortalPaymentMode', rowId: number, externalId?: string | null, code?: string | null, name: string, description?: string | null, type: BusinessPartnerPortalPaymentModeTypeEnum, isAccountNumberRequired: boolean, isRoutingInfoRequired: boolean, isRecurringSupported: boolean, sort?: number | null, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type BusinessPartnerPortalDeletePaymentModeByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalDeletePaymentModeByIdMutation = { __typename?: 'Mutation', businessPartnerPortalDeletePaymentModeById?: { __typename?: 'BusinessPartnerPortalPaymentMode', rowId: number, externalId?: string | null, code?: string | null, name: string, description?: string | null, type: BusinessPartnerPortalPaymentModeTypeEnum, isAccountNumberRequired: boolean, isRoutingInfoRequired: boolean, isRecurringSupported: boolean, sort?: number | null, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type BusinessPartnerPortalPurchaseInvoiceHeaderFieldsFragment = { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, businessPartnerId: string, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null, createdAt?: string | null, updatedAt?: string | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, supplierDocument?: { __typename?: 'BusinessPartnerPortalSupplierDocument', id: string, rowId: number, documentNumber?: string | null, documentType?: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null, status: BusinessPartnerPortalSupplierDocumentStatusEnum, file?: any | null, fileHash?: string | null, supplierInvoiceNumber?: string | null, supplierInvoiceDate?: string | null, supplierInvoiceAmount?: number | null, currencyCode?: string | null, externalDocumentId?: string | null, externalCompanyCode?: string | null, externalProcessingStatus?: string | null, ocrConfidenceScore?: number | null, ocrData?: any | null, sentForProcessingAt?: string | null, processedAt?: string | null, linkedAt?: string | null, errorCode?: string | null, errorMessage?: string | null, retryCount: number, lastRetryAt?: string | null, notes?: string | null, supplierNotes?: string | null, rejectionNotes?: string | null, isArchived: boolean } | null };

export type BusinessPartnerPortalPaginatePurchaseInvoiceHeadersQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalPaginatePurchaseInvoiceHeadersQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type BusinessPartnerPortalGetPurchaseInvoiceHeadersQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalGetPurchaseInvoiceHeadersQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', id: string, rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, businessPartnerId: string, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null, createdAt?: string | null, updatedAt?: string | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, supplierDocument?: { __typename?: 'BusinessPartnerPortalSupplierDocument', id: string, rowId: number, documentNumber?: string | null, documentType?: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null, status: BusinessPartnerPortalSupplierDocumentStatusEnum, file?: any | null, fileHash?: string | null, supplierInvoiceNumber?: string | null, supplierInvoiceDate?: string | null, supplierInvoiceAmount?: number | null, currencyCode?: string | null, externalDocumentId?: string | null, externalCompanyCode?: string | null, externalProcessingStatus?: string | null, ocrConfidenceScore?: number | null, ocrData?: any | null, sentForProcessingAt?: string | null, processedAt?: string | null, linkedAt?: string | null, errorCode?: string | null, errorMessage?: string | null, retryCount: number, lastRetryAt?: string | null, notes?: string | null, supplierNotes?: string | null, rejectionNotes?: string | null, isArchived: boolean } | null } | null> };

export type BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdQuery = { __typename?: 'Query', object?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', id: string, rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, businessPartnerId: string, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null, createdAt?: string | null, updatedAt?: string | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, supplierDocument?: { __typename?: 'BusinessPartnerPortalSupplierDocument', id: string, rowId: number, documentNumber?: string | null, documentType?: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null, status: BusinessPartnerPortalSupplierDocumentStatusEnum, file?: any | null, fileHash?: string | null, supplierInvoiceNumber?: string | null, supplierInvoiceDate?: string | null, supplierInvoiceAmount?: number | null, currencyCode?: string | null, externalDocumentId?: string | null, externalCompanyCode?: string | null, externalProcessingStatus?: string | null, ocrConfidenceScore?: number | null, ocrData?: any | null, sentForProcessingAt?: string | null, processedAt?: string | null, linkedAt?: string | null, errorCode?: string | null, errorMessage?: string | null, retryCount: number, lastRetryAt?: string | null, notes?: string | null, supplierNotes?: string | null, rejectionNotes?: string | null, isArchived: boolean } | null } | null };

export type BusinessPartnerPortalFindPurchaseInvoiceHeaderQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindPurchaseInvoiceHeaderQuery = { __typename?: 'Query', object?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', id: string, rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, businessPartnerId: string, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null, createdAt?: string | null, updatedAt?: string | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, supplierDocument?: { __typename?: 'BusinessPartnerPortalSupplierDocument', id: string, rowId: number, documentNumber?: string | null, documentType?: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null, status: BusinessPartnerPortalSupplierDocumentStatusEnum, file?: any | null, fileHash?: string | null, supplierInvoiceNumber?: string | null, supplierInvoiceDate?: string | null, supplierInvoiceAmount?: number | null, currencyCode?: string | null, externalDocumentId?: string | null, externalCompanyCode?: string | null, externalProcessingStatus?: string | null, ocrConfidenceScore?: number | null, ocrData?: any | null, sentForProcessingAt?: string | null, processedAt?: string | null, linkedAt?: string | null, errorCode?: string | null, errorMessage?: string | null, retryCount: number, lastRetryAt?: string | null, notes?: string | null, supplierNotes?: string | null, rejectionNotes?: string | null, isArchived: boolean } | null } | null };

export type BusinessPartnerPortalCreatePurchaseInvoiceHeaderMutationVariables = Exact<{
  payload: BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput;
}>;


export type BusinessPartnerPortalCreatePurchaseInvoiceHeaderMutation = { __typename?: 'Mutation', businessPartnerPortalCreatePurchaseInvoiceHeader?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, businessPartnerId: string, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null, createdAt?: string | null, updatedAt?: string | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, supplierDocument?: { __typename?: 'BusinessPartnerPortalSupplierDocument', id: string, rowId: number, documentNumber?: string | null, documentType?: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null, status: BusinessPartnerPortalSupplierDocumentStatusEnum, file?: any | null, fileHash?: string | null, supplierInvoiceNumber?: string | null, supplierInvoiceDate?: string | null, supplierInvoiceAmount?: number | null, currencyCode?: string | null, externalDocumentId?: string | null, externalCompanyCode?: string | null, externalProcessingStatus?: string | null, ocrConfidenceScore?: number | null, ocrData?: any | null, sentForProcessingAt?: string | null, processedAt?: string | null, linkedAt?: string | null, errorCode?: string | null, errorMessage?: string | null, retryCount: number, lastRetryAt?: string | null, notes?: string | null, supplierNotes?: string | null, rejectionNotes?: string | null, isArchived: boolean } | null } | null };

export type BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdMutationVariables = Exact<{
  payload: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdMutation = { __typename?: 'Mutation', businessPartnerPortalUpdatePurchaseInvoiceHeaderById?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, businessPartnerId: string, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null, createdAt?: string | null, updatedAt?: string | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, supplierDocument?: { __typename?: 'BusinessPartnerPortalSupplierDocument', id: string, rowId: number, documentNumber?: string | null, documentType?: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null, status: BusinessPartnerPortalSupplierDocumentStatusEnum, file?: any | null, fileHash?: string | null, supplierInvoiceNumber?: string | null, supplierInvoiceDate?: string | null, supplierInvoiceAmount?: number | null, currencyCode?: string | null, externalDocumentId?: string | null, externalCompanyCode?: string | null, externalProcessingStatus?: string | null, ocrConfidenceScore?: number | null, ocrData?: any | null, sentForProcessingAt?: string | null, processedAt?: string | null, linkedAt?: string | null, errorCode?: string | null, errorMessage?: string | null, retryCount: number, lastRetryAt?: string | null, notes?: string | null, supplierNotes?: string | null, rejectionNotes?: string | null, isArchived: boolean } | null } | null };

export type BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdMutation = { __typename?: 'Mutation', businessPartnerPortalDeletePurchaseInvoiceHeaderById?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, businessPartnerId: string, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null, createdAt?: string | null, updatedAt?: string | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, supplierDocument?: { __typename?: 'BusinessPartnerPortalSupplierDocument', id: string, rowId: number, documentNumber?: string | null, documentType?: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null, status: BusinessPartnerPortalSupplierDocumentStatusEnum, file?: any | null, fileHash?: string | null, supplierInvoiceNumber?: string | null, supplierInvoiceDate?: string | null, supplierInvoiceAmount?: number | null, currencyCode?: string | null, externalDocumentId?: string | null, externalCompanyCode?: string | null, externalProcessingStatus?: string | null, ocrConfidenceScore?: number | null, ocrData?: any | null, sentForProcessingAt?: string | null, processedAt?: string | null, linkedAt?: string | null, errorCode?: string | null, errorMessage?: string | null, retryCount: number, lastRetryAt?: string | null, notes?: string | null, supplierNotes?: string | null, rejectionNotes?: string | null, isArchived: boolean } | null } | null };

export type BusinessPartnerPortalPurchaseInvoicePositionFieldsFragment = { __typename?: 'BusinessPartnerPortalPurchaseInvoicePosition', rowId: number, purchaseInvoiceHeaderId: string, positionNumber: number, description: string, productCode?: string | null, quantity: number, unitPrice: number, discountPercent: number, discountAmount: number, taxPercent: number, taxAmount: number, subtotal: number, positionTotal: number, expenseCategory?: string | null, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, purchaseInvoiceHeader?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', id: string, rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null } | null };

export type BusinessPartnerPortalPaginatePurchaseInvoicePositionsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalPaginatePurchaseInvoicePositionsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type BusinessPartnerPortalGetPurchaseInvoicePositionsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalGetPurchaseInvoicePositionsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'BusinessPartnerPortalPurchaseInvoicePosition', id: string, rowId: number, purchaseInvoiceHeaderId: string, positionNumber: number, description: string, productCode?: string | null, quantity: number, unitPrice: number, discountPercent: number, discountAmount: number, taxPercent: number, taxAmount: number, subtotal: number, positionTotal: number, expenseCategory?: string | null, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, purchaseInvoiceHeader?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', id: string, rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null } | null } | null> };

export type BusinessPartnerPortalFindPurchaseInvoicePositionByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindPurchaseInvoicePositionByIdQuery = { __typename?: 'Query', object?: { __typename?: 'BusinessPartnerPortalPurchaseInvoicePosition', id: string, rowId: number, purchaseInvoiceHeaderId: string, positionNumber: number, description: string, productCode?: string | null, quantity: number, unitPrice: number, discountPercent: number, discountAmount: number, taxPercent: number, taxAmount: number, subtotal: number, positionTotal: number, expenseCategory?: string | null, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, purchaseInvoiceHeader?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', id: string, rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null } | null } | null };

export type BusinessPartnerPortalFindPurchaseInvoicePositionQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindPurchaseInvoicePositionQuery = { __typename?: 'Query', object?: { __typename?: 'BusinessPartnerPortalPurchaseInvoicePosition', id: string, rowId: number, purchaseInvoiceHeaderId: string, positionNumber: number, description: string, productCode?: string | null, quantity: number, unitPrice: number, discountPercent: number, discountAmount: number, taxPercent: number, taxAmount: number, subtotal: number, positionTotal: number, expenseCategory?: string | null, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, purchaseInvoiceHeader?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', id: string, rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null } | null } | null };

export type BusinessPartnerPortalCreatePurchaseInvoicePositionMutationVariables = Exact<{
  payload: BusinessPartnerPortalCreatePurchaseInvoicePositionInput;
}>;


export type BusinessPartnerPortalCreatePurchaseInvoicePositionMutation = { __typename?: 'Mutation', businessPartnerPortalCreatePurchaseInvoicePosition?: { __typename?: 'BusinessPartnerPortalPurchaseInvoicePosition', rowId: number, purchaseInvoiceHeaderId: string, positionNumber: number, description: string, productCode?: string | null, quantity: number, unitPrice: number, discountPercent: number, discountAmount: number, taxPercent: number, taxAmount: number, subtotal: number, positionTotal: number, expenseCategory?: string | null, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, purchaseInvoiceHeader?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', id: string, rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null } | null } | null };

export type BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdMutationVariables = Exact<{
  payload: BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdMutation = { __typename?: 'Mutation', businessPartnerPortalUpdatePurchaseInvoicePositionById?: { __typename?: 'BusinessPartnerPortalPurchaseInvoicePosition', rowId: number, purchaseInvoiceHeaderId: string, positionNumber: number, description: string, productCode?: string | null, quantity: number, unitPrice: number, discountPercent: number, discountAmount: number, taxPercent: number, taxAmount: number, subtotal: number, positionTotal: number, expenseCategory?: string | null, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, purchaseInvoiceHeader?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', id: string, rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null } | null } | null };

export type BusinessPartnerPortalDeletePurchaseInvoicePositionByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalDeletePurchaseInvoicePositionByIdMutation = { __typename?: 'Mutation', businessPartnerPortalDeletePurchaseInvoicePositionById?: { __typename?: 'BusinessPartnerPortalPurchaseInvoicePosition', rowId: number, purchaseInvoiceHeaderId: string, positionNumber: number, description: string, productCode?: string | null, quantity: number, unitPrice: number, discountPercent: number, discountAmount: number, taxPercent: number, taxAmount: number, subtotal: number, positionTotal: number, expenseCategory?: string | null, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, purchaseInvoiceHeader?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', id: string, rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null } | null } | null };

export type BusinessPartnerPortalSalesInvoiceHeaderFieldsFragment = { __typename?: 'BusinessPartnerPortalSalesInvoiceHeader', rowId: number, invoiceNumber: string, externalId?: string | null, externalSystemCode?: string | null, businessPartnerId: string, invoiceDate: string, dueDate?: string | null, status: BusinessPartnerPortalSalesInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, customerNotes?: string | null, createdAt?: string | null, updatedAt?: string | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null };

export type BusinessPartnerPortalPaginateSalesInvoiceHeadersQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalPaginateSalesInvoiceHeadersQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type BusinessPartnerPortalGetSalesInvoiceHeadersQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalGetSalesInvoiceHeadersQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'BusinessPartnerPortalSalesInvoiceHeader', id: string, rowId: number, invoiceNumber: string, externalId?: string | null, externalSystemCode?: string | null, businessPartnerId: string, invoiceDate: string, dueDate?: string | null, status: BusinessPartnerPortalSalesInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, customerNotes?: string | null, createdAt?: string | null, updatedAt?: string | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null } | null> };

export type BusinessPartnerPortalFindSalesInvoiceHeaderByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindSalesInvoiceHeaderByIdQuery = { __typename?: 'Query', object?: { __typename?: 'BusinessPartnerPortalSalesInvoiceHeader', id: string, rowId: number, invoiceNumber: string, externalId?: string | null, externalSystemCode?: string | null, businessPartnerId: string, invoiceDate: string, dueDate?: string | null, status: BusinessPartnerPortalSalesInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, customerNotes?: string | null, createdAt?: string | null, updatedAt?: string | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null } | null };

export type BusinessPartnerPortalFindSalesInvoiceHeaderQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindSalesInvoiceHeaderQuery = { __typename?: 'Query', object?: { __typename?: 'BusinessPartnerPortalSalesInvoiceHeader', id: string, rowId: number, invoiceNumber: string, externalId?: string | null, externalSystemCode?: string | null, businessPartnerId: string, invoiceDate: string, dueDate?: string | null, status: BusinessPartnerPortalSalesInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, customerNotes?: string | null, createdAt?: string | null, updatedAt?: string | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null } | null };

export type BusinessPartnerPortalCreateSalesInvoiceHeaderMutationVariables = Exact<{
  payload: BusinessPartnerPortalCreateSalesInvoiceHeaderInput;
}>;


export type BusinessPartnerPortalCreateSalesInvoiceHeaderMutation = { __typename?: 'Mutation', businessPartnerPortalCreateSalesInvoiceHeader?: { __typename?: 'BusinessPartnerPortalSalesInvoiceHeader', rowId: number, invoiceNumber: string, externalId?: string | null, externalSystemCode?: string | null, businessPartnerId: string, invoiceDate: string, dueDate?: string | null, status: BusinessPartnerPortalSalesInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, customerNotes?: string | null, createdAt?: string | null, updatedAt?: string | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null } | null };

export type BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdMutationVariables = Exact<{
  payload: BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdMutation = { __typename?: 'Mutation', businessPartnerPortalUpdateSalesInvoiceHeaderById?: { __typename?: 'BusinessPartnerPortalSalesInvoiceHeader', rowId: number, invoiceNumber: string, externalId?: string | null, externalSystemCode?: string | null, businessPartnerId: string, invoiceDate: string, dueDate?: string | null, status: BusinessPartnerPortalSalesInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, customerNotes?: string | null, createdAt?: string | null, updatedAt?: string | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null } | null };

export type BusinessPartnerPortalDeleteSalesInvoiceHeaderByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalDeleteSalesInvoiceHeaderByIdMutation = { __typename?: 'Mutation', businessPartnerPortalDeleteSalesInvoiceHeaderById?: { __typename?: 'BusinessPartnerPortalSalesInvoiceHeader', rowId: number, invoiceNumber: string, externalId?: string | null, externalSystemCode?: string | null, businessPartnerId: string, invoiceDate: string, dueDate?: string | null, status: BusinessPartnerPortalSalesInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, customerNotes?: string | null, createdAt?: string | null, updatedAt?: string | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null } | null };

export type BusinessPartnerPortalSalesInvoicePositionFieldsFragment = { __typename?: 'BusinessPartnerPortalSalesInvoicePosition', rowId: number, salesInvoiceHeaderId: string, positionNumber: number, description: string, productCode?: string | null, quantity: number, unitPrice: number, discountPercent: number, discountAmount: number, taxPercent: number, taxAmount: number, subtotal: number, positionTotal: number, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, salesInvoiceHeader?: { __typename?: 'BusinessPartnerPortalSalesInvoiceHeader', id: string, rowId: number, invoiceNumber: string, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, dueDate?: string | null, status: BusinessPartnerPortalSalesInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, customerNotes?: string | null } | null };

export type BusinessPartnerPortalPaginateSalesInvoicePositionsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalPaginateSalesInvoicePositionsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type BusinessPartnerPortalGetSalesInvoicePositionsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalGetSalesInvoicePositionsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'BusinessPartnerPortalSalesInvoicePosition', id: string, rowId: number, salesInvoiceHeaderId: string, positionNumber: number, description: string, productCode?: string | null, quantity: number, unitPrice: number, discountPercent: number, discountAmount: number, taxPercent: number, taxAmount: number, subtotal: number, positionTotal: number, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, salesInvoiceHeader?: { __typename?: 'BusinessPartnerPortalSalesInvoiceHeader', id: string, rowId: number, invoiceNumber: string, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, dueDate?: string | null, status: BusinessPartnerPortalSalesInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, customerNotes?: string | null } | null } | null> };

export type BusinessPartnerPortalFindSalesInvoicePositionByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindSalesInvoicePositionByIdQuery = { __typename?: 'Query', object?: { __typename?: 'BusinessPartnerPortalSalesInvoicePosition', id: string, rowId: number, salesInvoiceHeaderId: string, positionNumber: number, description: string, productCode?: string | null, quantity: number, unitPrice: number, discountPercent: number, discountAmount: number, taxPercent: number, taxAmount: number, subtotal: number, positionTotal: number, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, salesInvoiceHeader?: { __typename?: 'BusinessPartnerPortalSalesInvoiceHeader', id: string, rowId: number, invoiceNumber: string, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, dueDate?: string | null, status: BusinessPartnerPortalSalesInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, customerNotes?: string | null } | null } | null };

export type BusinessPartnerPortalFindSalesInvoicePositionQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindSalesInvoicePositionQuery = { __typename?: 'Query', object?: { __typename?: 'BusinessPartnerPortalSalesInvoicePosition', id: string, rowId: number, salesInvoiceHeaderId: string, positionNumber: number, description: string, productCode?: string | null, quantity: number, unitPrice: number, discountPercent: number, discountAmount: number, taxPercent: number, taxAmount: number, subtotal: number, positionTotal: number, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, salesInvoiceHeader?: { __typename?: 'BusinessPartnerPortalSalesInvoiceHeader', id: string, rowId: number, invoiceNumber: string, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, dueDate?: string | null, status: BusinessPartnerPortalSalesInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, customerNotes?: string | null } | null } | null };

export type BusinessPartnerPortalCreateSalesInvoicePositionMutationVariables = Exact<{
  payload: BusinessPartnerPortalCreateSalesInvoicePositionInput;
}>;


export type BusinessPartnerPortalCreateSalesInvoicePositionMutation = { __typename?: 'Mutation', businessPartnerPortalCreateSalesInvoicePosition?: { __typename?: 'BusinessPartnerPortalSalesInvoicePosition', rowId: number, salesInvoiceHeaderId: string, positionNumber: number, description: string, productCode?: string | null, quantity: number, unitPrice: number, discountPercent: number, discountAmount: number, taxPercent: number, taxAmount: number, subtotal: number, positionTotal: number, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, salesInvoiceHeader?: { __typename?: 'BusinessPartnerPortalSalesInvoiceHeader', id: string, rowId: number, invoiceNumber: string, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, dueDate?: string | null, status: BusinessPartnerPortalSalesInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, customerNotes?: string | null } | null } | null };

export type BusinessPartnerPortalUpdateSalesInvoicePositionByIdMutationVariables = Exact<{
  payload: BusinessPartnerPortalUpdateSalesInvoicePositionByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalUpdateSalesInvoicePositionByIdMutation = { __typename?: 'Mutation', businessPartnerPortalUpdateSalesInvoicePositionById?: { __typename?: 'BusinessPartnerPortalSalesInvoicePosition', rowId: number, salesInvoiceHeaderId: string, positionNumber: number, description: string, productCode?: string | null, quantity: number, unitPrice: number, discountPercent: number, discountAmount: number, taxPercent: number, taxAmount: number, subtotal: number, positionTotal: number, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, salesInvoiceHeader?: { __typename?: 'BusinessPartnerPortalSalesInvoiceHeader', id: string, rowId: number, invoiceNumber: string, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, dueDate?: string | null, status: BusinessPartnerPortalSalesInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, customerNotes?: string | null } | null } | null };

export type BusinessPartnerPortalDeleteSalesInvoicePositionByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalDeleteSalesInvoicePositionByIdMutation = { __typename?: 'Mutation', businessPartnerPortalDeleteSalesInvoicePositionById?: { __typename?: 'BusinessPartnerPortalSalesInvoicePosition', rowId: number, salesInvoiceHeaderId: string, positionNumber: number, description: string, productCode?: string | null, quantity: number, unitPrice: number, discountPercent: number, discountAmount: number, taxPercent: number, taxAmount: number, subtotal: number, positionTotal: number, notes?: string | null, createdAt?: string | null, updatedAt?: string | null, salesInvoiceHeader?: { __typename?: 'BusinessPartnerPortalSalesInvoiceHeader', id: string, rowId: number, invoiceNumber: string, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, dueDate?: string | null, status: BusinessPartnerPortalSalesInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, customerNotes?: string | null } | null } | null };

export type BusinessPartnerPortalSupplierDocumentFieldsFragment = { __typename?: 'BusinessPartnerPortalSupplierDocument', rowId: number, tenantId?: string | null, businessPartnerId?: string | null, legalEntityId?: string | null, receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum, documentNumber?: string | null, documentType?: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null, status: BusinessPartnerPortalSupplierDocumentStatusEnum, file?: any | null, fileHash?: string | null, supplierInvoiceNumber?: string | null, supplierInvoiceDate?: string | null, supplierInvoiceAmount?: number | null, currencyCode?: string | null, externalDocumentId?: string | null, externalCompanyCode?: string | null, externalProcessingStatus?: string | null, purchaseInvoiceHeaderId?: string | null, ocrConfidenceScore?: number | null, ocrData?: any | null, sentForProcessingAt?: string | null, processedAt?: string | null, linkedAt?: string | null, errorCode?: string | null, errorMessage?: string | null, retryCount: number, lastRetryAt?: string | null, notes?: string | null, supplierNotes?: string | null, rejectionNotes?: string | null, isArchived: boolean, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, legalEntity?: { __typename?: 'BusinessPartnerPortalLegalEntity', id: string, rowId: number, code: string, externalId?: string | null, name: string, legalName?: string | null, tin: string, registrationNumber?: string | null, addressLine1?: string | null, addressLine2?: string | null, city?: string | null, postalCode?: string | null, mailboxAddress?: string | null, isConfigurationComplete: boolean, isActive: boolean, meta?: any | null } | null, purchaseInvoiceHeader?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', id: string, rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null } | null };

export type BusinessPartnerPortalPaginateSupplierDocumentsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalPaginateSupplierDocumentsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type BusinessPartnerPortalGetSupplierDocumentsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalGetSupplierDocumentsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'BusinessPartnerPortalSupplierDocument', id: string, rowId: number, tenantId?: string | null, businessPartnerId?: string | null, legalEntityId?: string | null, receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum, documentNumber?: string | null, documentType?: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null, status: BusinessPartnerPortalSupplierDocumentStatusEnum, file?: any | null, fileHash?: string | null, supplierInvoiceNumber?: string | null, supplierInvoiceDate?: string | null, supplierInvoiceAmount?: number | null, currencyCode?: string | null, externalDocumentId?: string | null, externalCompanyCode?: string | null, externalProcessingStatus?: string | null, purchaseInvoiceHeaderId?: string | null, ocrConfidenceScore?: number | null, ocrData?: any | null, sentForProcessingAt?: string | null, processedAt?: string | null, linkedAt?: string | null, errorCode?: string | null, errorMessage?: string | null, retryCount: number, lastRetryAt?: string | null, notes?: string | null, supplierNotes?: string | null, rejectionNotes?: string | null, isArchived: boolean, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, legalEntity?: { __typename?: 'BusinessPartnerPortalLegalEntity', id: string, rowId: number, code: string, externalId?: string | null, name: string, legalName?: string | null, tin: string, registrationNumber?: string | null, addressLine1?: string | null, addressLine2?: string | null, city?: string | null, postalCode?: string | null, mailboxAddress?: string | null, isConfigurationComplete: boolean, isActive: boolean, meta?: any | null } | null, purchaseInvoiceHeader?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', id: string, rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null } | null } | null> };

export type BusinessPartnerPortalFindSupplierDocumentByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindSupplierDocumentByIdQuery = { __typename?: 'Query', object?: { __typename?: 'BusinessPartnerPortalSupplierDocument', id: string, rowId: number, tenantId?: string | null, businessPartnerId?: string | null, legalEntityId?: string | null, receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum, documentNumber?: string | null, documentType?: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null, status: BusinessPartnerPortalSupplierDocumentStatusEnum, file?: any | null, fileHash?: string | null, supplierInvoiceNumber?: string | null, supplierInvoiceDate?: string | null, supplierInvoiceAmount?: number | null, currencyCode?: string | null, externalDocumentId?: string | null, externalCompanyCode?: string | null, externalProcessingStatus?: string | null, purchaseInvoiceHeaderId?: string | null, ocrConfidenceScore?: number | null, ocrData?: any | null, sentForProcessingAt?: string | null, processedAt?: string | null, linkedAt?: string | null, errorCode?: string | null, errorMessage?: string | null, retryCount: number, lastRetryAt?: string | null, notes?: string | null, supplierNotes?: string | null, rejectionNotes?: string | null, isArchived: boolean, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, legalEntity?: { __typename?: 'BusinessPartnerPortalLegalEntity', id: string, rowId: number, code: string, externalId?: string | null, name: string, legalName?: string | null, tin: string, registrationNumber?: string | null, addressLine1?: string | null, addressLine2?: string | null, city?: string | null, postalCode?: string | null, mailboxAddress?: string | null, isConfigurationComplete: boolean, isActive: boolean, meta?: any | null } | null, purchaseInvoiceHeader?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', id: string, rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null } | null } | null };

export type BusinessPartnerPortalFindSupplierDocumentQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindSupplierDocumentQuery = { __typename?: 'Query', object?: { __typename?: 'BusinessPartnerPortalSupplierDocument', id: string, rowId: number, tenantId?: string | null, businessPartnerId?: string | null, legalEntityId?: string | null, receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum, documentNumber?: string | null, documentType?: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null, status: BusinessPartnerPortalSupplierDocumentStatusEnum, file?: any | null, fileHash?: string | null, supplierInvoiceNumber?: string | null, supplierInvoiceDate?: string | null, supplierInvoiceAmount?: number | null, currencyCode?: string | null, externalDocumentId?: string | null, externalCompanyCode?: string | null, externalProcessingStatus?: string | null, purchaseInvoiceHeaderId?: string | null, ocrConfidenceScore?: number | null, ocrData?: any | null, sentForProcessingAt?: string | null, processedAt?: string | null, linkedAt?: string | null, errorCode?: string | null, errorMessage?: string | null, retryCount: number, lastRetryAt?: string | null, notes?: string | null, supplierNotes?: string | null, rejectionNotes?: string | null, isArchived: boolean, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, legalEntity?: { __typename?: 'BusinessPartnerPortalLegalEntity', id: string, rowId: number, code: string, externalId?: string | null, name: string, legalName?: string | null, tin: string, registrationNumber?: string | null, addressLine1?: string | null, addressLine2?: string | null, city?: string | null, postalCode?: string | null, mailboxAddress?: string | null, isConfigurationComplete: boolean, isActive: boolean, meta?: any | null } | null, purchaseInvoiceHeader?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', id: string, rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null } | null } | null };

export type BusinessPartnerPortalCreateSupplierDocumentMutationVariables = Exact<{
  payload: BusinessPartnerPortalCreateSupplierDocumentInput;
}>;


export type BusinessPartnerPortalCreateSupplierDocumentMutation = { __typename?: 'Mutation', businessPartnerPortalCreateSupplierDocument?: { __typename?: 'BusinessPartnerPortalSupplierDocument', rowId: number, tenantId?: string | null, businessPartnerId?: string | null, legalEntityId?: string | null, receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum, documentNumber?: string | null, documentType?: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null, status: BusinessPartnerPortalSupplierDocumentStatusEnum, file?: any | null, fileHash?: string | null, supplierInvoiceNumber?: string | null, supplierInvoiceDate?: string | null, supplierInvoiceAmount?: number | null, currencyCode?: string | null, externalDocumentId?: string | null, externalCompanyCode?: string | null, externalProcessingStatus?: string | null, purchaseInvoiceHeaderId?: string | null, ocrConfidenceScore?: number | null, ocrData?: any | null, sentForProcessingAt?: string | null, processedAt?: string | null, linkedAt?: string | null, errorCode?: string | null, errorMessage?: string | null, retryCount: number, lastRetryAt?: string | null, notes?: string | null, supplierNotes?: string | null, rejectionNotes?: string | null, isArchived: boolean, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, legalEntity?: { __typename?: 'BusinessPartnerPortalLegalEntity', id: string, rowId: number, code: string, externalId?: string | null, name: string, legalName?: string | null, tin: string, registrationNumber?: string | null, addressLine1?: string | null, addressLine2?: string | null, city?: string | null, postalCode?: string | null, mailboxAddress?: string | null, isConfigurationComplete: boolean, isActive: boolean, meta?: any | null } | null, purchaseInvoiceHeader?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', id: string, rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null } | null } | null };

export type BusinessPartnerPortalUpdateSupplierDocumentByIdMutationVariables = Exact<{
  payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalUpdateSupplierDocumentByIdMutation = { __typename?: 'Mutation', businessPartnerPortalUpdateSupplierDocumentById?: { __typename?: 'BusinessPartnerPortalSupplierDocument', rowId: number, tenantId?: string | null, businessPartnerId?: string | null, legalEntityId?: string | null, receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum, documentNumber?: string | null, documentType?: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null, status: BusinessPartnerPortalSupplierDocumentStatusEnum, file?: any | null, fileHash?: string | null, supplierInvoiceNumber?: string | null, supplierInvoiceDate?: string | null, supplierInvoiceAmount?: number | null, currencyCode?: string | null, externalDocumentId?: string | null, externalCompanyCode?: string | null, externalProcessingStatus?: string | null, purchaseInvoiceHeaderId?: string | null, ocrConfidenceScore?: number | null, ocrData?: any | null, sentForProcessingAt?: string | null, processedAt?: string | null, linkedAt?: string | null, errorCode?: string | null, errorMessage?: string | null, retryCount: number, lastRetryAt?: string | null, notes?: string | null, supplierNotes?: string | null, rejectionNotes?: string | null, isArchived: boolean, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, legalEntity?: { __typename?: 'BusinessPartnerPortalLegalEntity', id: string, rowId: number, code: string, externalId?: string | null, name: string, legalName?: string | null, tin: string, registrationNumber?: string | null, addressLine1?: string | null, addressLine2?: string | null, city?: string | null, postalCode?: string | null, mailboxAddress?: string | null, isConfigurationComplete: boolean, isActive: boolean, meta?: any | null } | null, purchaseInvoiceHeader?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', id: string, rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null } | null } | null };

export type BusinessPartnerPortalDeleteSupplierDocumentByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalDeleteSupplierDocumentByIdMutation = { __typename?: 'Mutation', businessPartnerPortalDeleteSupplierDocumentById?: { __typename?: 'BusinessPartnerPortalSupplierDocument', rowId: number, tenantId?: string | null, businessPartnerId?: string | null, legalEntityId?: string | null, receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum, documentNumber?: string | null, documentType?: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null, status: BusinessPartnerPortalSupplierDocumentStatusEnum, file?: any | null, fileHash?: string | null, supplierInvoiceNumber?: string | null, supplierInvoiceDate?: string | null, supplierInvoiceAmount?: number | null, currencyCode?: string | null, externalDocumentId?: string | null, externalCompanyCode?: string | null, externalProcessingStatus?: string | null, purchaseInvoiceHeaderId?: string | null, ocrConfidenceScore?: number | null, ocrData?: any | null, sentForProcessingAt?: string | null, processedAt?: string | null, linkedAt?: string | null, errorCode?: string | null, errorMessage?: string | null, retryCount: number, lastRetryAt?: string | null, notes?: string | null, supplierNotes?: string | null, rejectionNotes?: string | null, isArchived: boolean, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, legalEntity?: { __typename?: 'BusinessPartnerPortalLegalEntity', id: string, rowId: number, code: string, externalId?: string | null, name: string, legalName?: string | null, tin: string, registrationNumber?: string | null, addressLine1?: string | null, addressLine2?: string | null, city?: string | null, postalCode?: string | null, mailboxAddress?: string | null, isConfigurationComplete: boolean, isActive: boolean, meta?: any | null } | null, purchaseInvoiceHeader?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', id: string, rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null } | null } | null };

export type BusinessPartnerPortalPaginateSupplierDocumentTenantQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalPaginateSupplierDocumentTenantQuery = { __typename?: 'Query', businessPartnerPortalPaginateSupplierDocumentTenant: Array<{ __typename?: 'BusinessPartnerPortalSupplierDocument', rowId: number, tenantId?: string | null, businessPartnerId?: string | null, legalEntityId?: string | null, receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum, documentNumber?: string | null, documentType?: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null, status: BusinessPartnerPortalSupplierDocumentStatusEnum, file?: any | null, fileHash?: string | null, supplierInvoiceNumber?: string | null, supplierInvoiceDate?: string | null, supplierInvoiceAmount?: number | null, currencyCode?: string | null, externalDocumentId?: string | null, externalCompanyCode?: string | null, externalProcessingStatus?: string | null, purchaseInvoiceHeaderId?: string | null, ocrConfidenceScore?: number | null, ocrData?: any | null, sentForProcessingAt?: string | null, processedAt?: string | null, linkedAt?: string | null, errorCode?: string | null, errorMessage?: string | null, retryCount: number, lastRetryAt?: string | null, notes?: string | null, supplierNotes?: string | null, rejectionNotes?: string | null, isArchived: boolean, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, legalEntity?: { __typename?: 'BusinessPartnerPortalLegalEntity', id: string, rowId: number, code: string, externalId?: string | null, name: string, legalName?: string | null, tin: string, registrationNumber?: string | null, addressLine1?: string | null, addressLine2?: string | null, city?: string | null, postalCode?: string | null, mailboxAddress?: string | null, isConfigurationComplete: boolean, isActive: boolean, meta?: any | null } | null, purchaseInvoiceHeader?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', id: string, rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null } | null } | null> };

export type BusinessPartnerPortalFindByIdSupplierDocumentTenantQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalFindByIdSupplierDocumentTenantQuery = { __typename?: 'Query', businessPartnerPortalFindByIdSupplierDocumentTenant: Array<{ __typename?: 'BusinessPartnerPortalSupplierDocument', rowId: number, tenantId?: string | null, businessPartnerId?: string | null, legalEntityId?: string | null, receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum, documentNumber?: string | null, documentType?: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null, status: BusinessPartnerPortalSupplierDocumentStatusEnum, file?: any | null, fileHash?: string | null, supplierInvoiceNumber?: string | null, supplierInvoiceDate?: string | null, supplierInvoiceAmount?: number | null, currencyCode?: string | null, externalDocumentId?: string | null, externalCompanyCode?: string | null, externalProcessingStatus?: string | null, purchaseInvoiceHeaderId?: string | null, ocrConfidenceScore?: number | null, ocrData?: any | null, sentForProcessingAt?: string | null, processedAt?: string | null, linkedAt?: string | null, errorCode?: string | null, errorMessage?: string | null, retryCount: number, lastRetryAt?: string | null, notes?: string | null, supplierNotes?: string | null, rejectionNotes?: string | null, isArchived: boolean, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, legalEntity?: { __typename?: 'BusinessPartnerPortalLegalEntity', id: string, rowId: number, code: string, externalId?: string | null, name: string, legalName?: string | null, tin: string, registrationNumber?: string | null, addressLine1?: string | null, addressLine2?: string | null, city?: string | null, postalCode?: string | null, mailboxAddress?: string | null, isConfigurationComplete: boolean, isActive: boolean, meta?: any | null } | null, purchaseInvoiceHeader?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', id: string, rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null } | null } | null> };

export type BusinessPartnerPortalCreateSupplierDocumentTenantMutationVariables = Exact<{
  payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalCreateSupplierDocumentTenantMutation = { __typename?: 'Mutation', businessPartnerPortalCreateSupplierDocumentTenant: boolean };

export type BusinessPartnerPortalDeleteByIdSupplierDocumentTenantMutationVariables = Exact<{
  payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalDeleteByIdSupplierDocumentTenantMutation = { __typename?: 'Mutation', businessPartnerPortalDeleteByIdSupplierDocumentTenant: boolean };

export type BusinessPartnerPortalUploadFilesSupplierDocumentTenantMutationVariables = Exact<{
  payload: BusinessPartnerPortalUploadFilesSupplierDocumentTenantInput;
}>;


export type BusinessPartnerPortalUploadFilesSupplierDocumentTenantMutation = { __typename?: 'Mutation', businessPartnerPortalUploadFilesSupplierDocumentTenant?: { __typename?: 'BusinessPartnerPortalSupplierDocument', rowId: number, tenantId?: string | null, businessPartnerId?: string | null, legalEntityId?: string | null, receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum, documentNumber?: string | null, documentType?: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null, status: BusinessPartnerPortalSupplierDocumentStatusEnum, file?: any | null, fileHash?: string | null, supplierInvoiceNumber?: string | null, supplierInvoiceDate?: string | null, supplierInvoiceAmount?: number | null, currencyCode?: string | null, externalDocumentId?: string | null, externalCompanyCode?: string | null, externalProcessingStatus?: string | null, purchaseInvoiceHeaderId?: string | null, ocrConfidenceScore?: number | null, ocrData?: any | null, sentForProcessingAt?: string | null, processedAt?: string | null, linkedAt?: string | null, errorCode?: string | null, errorMessage?: string | null, retryCount: number, lastRetryAt?: string | null, notes?: string | null, supplierNotes?: string | null, rejectionNotes?: string | null, isArchived: boolean, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, legalEntity?: { __typename?: 'BusinessPartnerPortalLegalEntity', id: string, rowId: number, code: string, externalId?: string | null, name: string, legalName?: string | null, tin: string, registrationNumber?: string | null, addressLine1?: string | null, addressLine2?: string | null, city?: string | null, postalCode?: string | null, mailboxAddress?: string | null, isConfigurationComplete: boolean, isActive: boolean, meta?: any | null } | null, purchaseInvoiceHeader?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', id: string, rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null } | null } | null };

export type BusinessPartnerPortalUploadFilesSupplierDocumentMutationVariables = Exact<{
  payload: BusinessPartnerPortalUploadFilesSupplierDocumentInput;
}>;


export type BusinessPartnerPortalUploadFilesSupplierDocumentMutation = { __typename?: 'Mutation', businessPartnerPortalUploadFilesSupplierDocument?: { __typename?: 'BusinessPartnerPortalSupplierDocument', rowId: number, tenantId?: string | null, businessPartnerId?: string | null, legalEntityId?: string | null, receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum, documentNumber?: string | null, documentType?: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null, status: BusinessPartnerPortalSupplierDocumentStatusEnum, file?: any | null, fileHash?: string | null, supplierInvoiceNumber?: string | null, supplierInvoiceDate?: string | null, supplierInvoiceAmount?: number | null, currencyCode?: string | null, externalDocumentId?: string | null, externalCompanyCode?: string | null, externalProcessingStatus?: string | null, purchaseInvoiceHeaderId?: string | null, ocrConfidenceScore?: number | null, ocrData?: any | null, sentForProcessingAt?: string | null, processedAt?: string | null, linkedAt?: string | null, errorCode?: string | null, errorMessage?: string | null, retryCount: number, lastRetryAt?: string | null, notes?: string | null, supplierNotes?: string | null, rejectionNotes?: string | null, isArchived: boolean, createdAt?: string | null, updatedAt?: string | null, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, businessPartner?: { __typename?: 'BusinessPartnerPortalBusinessPartner', id: string, rowId: number, externalId?: string | null, type: Array<string>, tin?: string | null, email?: string | null, website?: string | null, phone?: string | null, phoneCountryPrefix?: string | null, phoneSanitized?: string | null, meta?: any | null } | null, legalEntity?: { __typename?: 'BusinessPartnerPortalLegalEntity', id: string, rowId: number, code: string, externalId?: string | null, name: string, legalName?: string | null, tin: string, registrationNumber?: string | null, addressLine1?: string | null, addressLine2?: string | null, city?: string | null, postalCode?: string | null, mailboxAddress?: string | null, isConfigurationComplete: boolean, isActive: boolean, meta?: any | null } | null, purchaseInvoiceHeader?: { __typename?: 'BusinessPartnerPortalPurchaseInvoiceHeader', id: string, rowId: number, invoiceNumber: string, supplierInvoiceNumber?: string | null, externalId?: string | null, externalSystemCode?: string | null, invoiceDate: string, receivedDate?: string | null, dueDate?: string | null, status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum, subtotal: number, taxAmount: number, discountAmount: number, totalAmount: number, paidAmount: number, currencyCode: string, paymentTermDays?: number | null, notes?: string | null, approvalNotes?: string | null } | null } | null };

export type BusinessPartnerPortalRejectSupplierDocumentMutationVariables = Exact<{
  payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalRejectSupplierDocumentMutation = { __typename?: 'Mutation', businessPartnerPortalRejectSupplierDocument: boolean };

export type BusinessPartnerPortalValidateSupplierDocumentMutationVariables = Exact<{
  payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalValidateSupplierDocumentMutation = { __typename?: 'Mutation', businessPartnerPortalValidateSupplierDocument: boolean };

export type BusinessPartnerPortalRecoverSupplierDocumentMutationVariables = Exact<{
  payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type BusinessPartnerPortalRecoverSupplierDocumentMutation = { __typename?: 'Mutation', businessPartnerPortalRecoverSupplierDocument: boolean };

export type CommonAdministrativeAreaLevel1FieldsFragment = { __typename?: 'CommonAdministrativeAreaLevel1', rowId: number, countryId: string, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null };

export type CommonPaginateAdministrativeAreasLevel1QueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonPaginateAdministrativeAreasLevel1Query = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type CommonGetAdministrativeAreasLevel1QueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonGetAdministrativeAreasLevel1Query = { __typename?: 'Query', objects: Array<{ __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, countryId: string, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null } | null> };

export type CommonFindAdministrativeAreaLevel1ByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonFindAdministrativeAreaLevel1ByIdQuery = { __typename?: 'Query', object?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, countryId: string, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null } | null };

export type CommonFindAdministrativeAreaLevel1QueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonFindAdministrativeAreaLevel1Query = { __typename?: 'Query', object?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, countryId: string, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null } | null };

export type CommonCreateAdministrativeAreaLevel1MutationVariables = Exact<{
  payload: CommonCreateAdministrativeAreaLevel1Input;
}>;


export type CommonCreateAdministrativeAreaLevel1Mutation = { __typename?: 'Mutation', commonCreateAdministrativeAreaLevel1?: { __typename?: 'CommonAdministrativeAreaLevel1', rowId: number, countryId: string, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null } | null };

export type CommonCreateAdministrativeAreasLevel1MutationVariables = Exact<{
  payload: Array<InputMaybe<CommonCreateAdministrativeAreaLevel1Input>> | InputMaybe<CommonCreateAdministrativeAreaLevel1Input>;
}>;


export type CommonCreateAdministrativeAreasLevel1Mutation = { __typename?: 'Mutation', commonCreateAdministrativeAreasLevel1: boolean };

export type CommonUpdateAdministrativeAreaLevel1ByIdMutationVariables = Exact<{
  payload: CommonUpdateAdministrativeAreaLevel1ByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonUpdateAdministrativeAreaLevel1ByIdMutation = { __typename?: 'Mutation', commonUpdateAdministrativeAreaLevel1ById?: { __typename?: 'CommonAdministrativeAreaLevel1', rowId: number, countryId: string, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null } | null };

export type CommonDeleteAdministrativeAreaLevel1ByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonDeleteAdministrativeAreaLevel1ByIdMutation = { __typename?: 'Mutation', commonDeleteAdministrativeAreaLevel1ById?: { __typename?: 'CommonAdministrativeAreaLevel1', rowId: number, countryId: string, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null } | null };

export type CommonAdministrativeAreaLevel2FieldsFragment = { __typename?: 'CommonAdministrativeAreaLevel2', rowId: number, countryId: string, administrativeAreaLevel1Id: string, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel2MapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null, administrativeAreaLevel1?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null } | null };

export type CommonPaginateAdministrativeAreasLevel2QueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonPaginateAdministrativeAreasLevel2Query = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type CommonGetAdministrativeAreasLevel2QueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonGetAdministrativeAreasLevel2Query = { __typename?: 'Query', objects: Array<{ __typename?: 'CommonAdministrativeAreaLevel2', id: string, rowId: number, countryId: string, administrativeAreaLevel1Id: string, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel2MapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null, administrativeAreaLevel1?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null } | null } | null> };

export type CommonFindAdministrativeAreaLevel2ByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonFindAdministrativeAreaLevel2ByIdQuery = { __typename?: 'Query', object?: { __typename?: 'CommonAdministrativeAreaLevel2', id: string, rowId: number, countryId: string, administrativeAreaLevel1Id: string, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel2MapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null, administrativeAreaLevel1?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null } | null } | null };

export type CommonFindAdministrativeAreaLevel2QueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonFindAdministrativeAreaLevel2Query = { __typename?: 'Query', object?: { __typename?: 'CommonAdministrativeAreaLevel2', id: string, rowId: number, countryId: string, administrativeAreaLevel1Id: string, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel2MapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null, administrativeAreaLevel1?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null } | null } | null };

export type CommonCreateAdministrativeAreaLevel2MutationVariables = Exact<{
  payload: CommonCreateAdministrativeAreaLevel2Input;
}>;


export type CommonCreateAdministrativeAreaLevel2Mutation = { __typename?: 'Mutation', commonCreateAdministrativeAreaLevel2?: { __typename?: 'CommonAdministrativeAreaLevel2', rowId: number, countryId: string, administrativeAreaLevel1Id: string, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel2MapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null, administrativeAreaLevel1?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null } | null } | null };

export type CommonCreateAdministrativeAreasLevel2MutationVariables = Exact<{
  payload: Array<InputMaybe<CommonCreateAdministrativeAreaLevel2Input>> | InputMaybe<CommonCreateAdministrativeAreaLevel2Input>;
}>;


export type CommonCreateAdministrativeAreasLevel2Mutation = { __typename?: 'Mutation', commonCreateAdministrativeAreasLevel2: boolean };

export type CommonUpdateAdministrativeAreaLevel2ByIdMutationVariables = Exact<{
  payload: CommonUpdateAdministrativeAreaLevel2ByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonUpdateAdministrativeAreaLevel2ByIdMutation = { __typename?: 'Mutation', commonUpdateAdministrativeAreaLevel2ById?: { __typename?: 'CommonAdministrativeAreaLevel2', rowId: number, countryId: string, administrativeAreaLevel1Id: string, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel2MapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null, administrativeAreaLevel1?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null } | null } | null };

export type CommonDeleteAdministrativeAreaLevel2ByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonDeleteAdministrativeAreaLevel2ByIdMutation = { __typename?: 'Mutation', commonDeleteAdministrativeAreaLevel2ById?: { __typename?: 'CommonAdministrativeAreaLevel2', rowId: number, countryId: string, administrativeAreaLevel1Id: string, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel2MapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null, administrativeAreaLevel1?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null } | null } | null };

export type CommonAdministrativeAreaLevel3FieldsFragment = { __typename?: 'CommonAdministrativeAreaLevel3', rowId: number, countryId: string, administrativeAreaLevel1Id: string, administrativeAreaLevel2Id: string, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel3MapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null, administrativeAreaLevel1?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null } | null, administrativeAreaLevel2?: { __typename?: 'CommonAdministrativeAreaLevel2', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel2MapTypeEnum | null } | null };

export type CommonPaginateAdministrativeAreasLevel3QueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonPaginateAdministrativeAreasLevel3Query = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type CommonGetAdministrativeAreasLevel3QueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonGetAdministrativeAreasLevel3Query = { __typename?: 'Query', objects: Array<{ __typename?: 'CommonAdministrativeAreaLevel3', id: string, rowId: number, countryId: string, administrativeAreaLevel1Id: string, administrativeAreaLevel2Id: string, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel3MapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null, administrativeAreaLevel1?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null } | null, administrativeAreaLevel2?: { __typename?: 'CommonAdministrativeAreaLevel2', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel2MapTypeEnum | null } | null } | null> };

export type CommonFindAdministrativeAreaLevel3ByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonFindAdministrativeAreaLevel3ByIdQuery = { __typename?: 'Query', object?: { __typename?: 'CommonAdministrativeAreaLevel3', id: string, rowId: number, countryId: string, administrativeAreaLevel1Id: string, administrativeAreaLevel2Id: string, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel3MapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null, administrativeAreaLevel1?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null } | null, administrativeAreaLevel2?: { __typename?: 'CommonAdministrativeAreaLevel2', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel2MapTypeEnum | null } | null } | null };

export type CommonFindAdministrativeAreaLevel3QueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonFindAdministrativeAreaLevel3Query = { __typename?: 'Query', object?: { __typename?: 'CommonAdministrativeAreaLevel3', id: string, rowId: number, countryId: string, administrativeAreaLevel1Id: string, administrativeAreaLevel2Id: string, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel3MapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null, administrativeAreaLevel1?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null } | null, administrativeAreaLevel2?: { __typename?: 'CommonAdministrativeAreaLevel2', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel2MapTypeEnum | null } | null } | null };

export type CommonCreateAdministrativeAreaLevel3MutationVariables = Exact<{
  payload: CommonCreateAdministrativeAreaLevel3Input;
}>;


export type CommonCreateAdministrativeAreaLevel3Mutation = { __typename?: 'Mutation', commonCreateAdministrativeAreaLevel3?: { __typename?: 'CommonAdministrativeAreaLevel3', rowId: number, countryId: string, administrativeAreaLevel1Id: string, administrativeAreaLevel2Id: string, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel3MapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null, administrativeAreaLevel1?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null } | null, administrativeAreaLevel2?: { __typename?: 'CommonAdministrativeAreaLevel2', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel2MapTypeEnum | null } | null } | null };

export type CommonCreateAdministrativeAreasLevel3MutationVariables = Exact<{
  payload: Array<InputMaybe<CommonCreateAdministrativeAreaLevel3Input>> | InputMaybe<CommonCreateAdministrativeAreaLevel3Input>;
}>;


export type CommonCreateAdministrativeAreasLevel3Mutation = { __typename?: 'Mutation', commonCreateAdministrativeAreasLevel3: boolean };

export type CommonUpdateAdministrativeAreaLevel3ByIdMutationVariables = Exact<{
  payload: CommonUpdateAdministrativeAreaLevel3ByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonUpdateAdministrativeAreaLevel3ByIdMutation = { __typename?: 'Mutation', commonUpdateAdministrativeAreaLevel3ById?: { __typename?: 'CommonAdministrativeAreaLevel3', rowId: number, countryId: string, administrativeAreaLevel1Id: string, administrativeAreaLevel2Id: string, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel3MapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null, administrativeAreaLevel1?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null } | null, administrativeAreaLevel2?: { __typename?: 'CommonAdministrativeAreaLevel2', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel2MapTypeEnum | null } | null } | null };

export type CommonDeleteAdministrativeAreaLevel3ByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonDeleteAdministrativeAreaLevel3ByIdMutation = { __typename?: 'Mutation', commonDeleteAdministrativeAreaLevel3ById?: { __typename?: 'CommonAdministrativeAreaLevel3', rowId: number, countryId: string, administrativeAreaLevel1Id: string, administrativeAreaLevel2Id: string, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel3MapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, country?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null } | null, administrativeAreaLevel1?: { __typename?: 'CommonAdministrativeAreaLevel1', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel1MapTypeEnum | null } | null, administrativeAreaLevel2?: { __typename?: 'CommonAdministrativeAreaLevel2', id: string, rowId: number, code: string, customCode?: string | null, name: string, slug: string, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonAdministrativeAreaLevel2MapTypeEnum | null } | null } | null };

export type CommonCountryFieldsFragment = { __typename?: 'CommonCountry', rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null, translatedLocales?: Array<string> | null };

export type CommonPaginateCountriesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonPaginateCountriesQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type CommonGetCountriesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonGetCountriesQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null, translatedLocales?: Array<string> | null } | null> };

export type CommonFindCountryByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonFindCountryByIdQuery = { __typename?: 'Query', object?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null, translatedLocales?: Array<string> | null } | null };

export type CommonFindCountryQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonFindCountryQuery = { __typename?: 'Query', object?: { __typename?: 'CommonCountry', id: string, rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null, translatedLocales?: Array<string> | null } | null };

export type CommonCreateCountryMutationVariables = Exact<{
  payload: CommonCreateCountryInput;
}>;


export type CommonCreateCountryMutation = { __typename?: 'Mutation', commonCreateCountry?: { __typename?: 'CommonCountry', rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null, translatedLocales?: Array<string> | null } | null };

export type CommonCreateCountriesMutationVariables = Exact<{
  payload: Array<InputMaybe<CommonCreateCountryInput>> | InputMaybe<CommonCreateCountryInput>;
}>;


export type CommonCreateCountriesMutation = { __typename?: 'Mutation', commonCreateCountries: boolean };

export type CommonUpdateCountryByIdMutationVariables = Exact<{
  payload: CommonUpdateCountryByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonUpdateCountryByIdMutation = { __typename?: 'Mutation', commonUpdateCountryById?: { __typename?: 'CommonCountry', rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null, translatedLocales?: Array<string> | null } | null };

export type CommonUpdateCountriesMutationVariables = Exact<{
  payload: CommonUpdateCountriesInput;
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonUpdateCountriesMutation = { __typename?: 'Mutation', commonUpdateCountries: Array<{ __typename?: 'CommonCountry', rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null, translatedLocales?: Array<string> | null } | null> };

export type CommonDeleteCountryByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonDeleteCountryByIdMutation = { __typename?: 'Mutation', commonDeleteCountryById?: { __typename?: 'CommonCountry', rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null, translatedLocales?: Array<string> | null } | null };

export type CommonDeleteCountriesMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonDeleteCountriesMutation = { __typename?: 'Mutation', commonDeleteCountries: Array<{ __typename?: 'CommonCountry', rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null, translatedLocales?: Array<string> | null } | null> };

export type CommonAdministrativeAreasCountryQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonAdministrativeAreasCountryQuery = { __typename?: 'Query', commonAdministrativeAreasCountry: Array<{ __typename?: 'CommonCountry', rowId: number, iso3166Alpha2: string, iso3166Alpha3: string, iso3166Numeric: string, customCode?: string | null, prefix?: string | null, image?: string | null, sort?: number | null, administrativeAreas?: any | null, latitude?: number | null, longitude?: number | null, zoom?: number | null, mapType?: CommonCountryMapTypeEnum | null, createdAt?: string | null, updatedAt?: string | null, name?: string | null, slug?: string | null, administrativeAreaLevel1?: string | null, administrativeAreaLevel2?: string | null, administrativeAreaLevel3?: string | null, translatedLocales?: Array<string> | null } | null> };

export type CommonLangFieldsFragment = { __typename?: 'CommonLang', rowId: number, name: string, image?: string | null, iso6392: string, iso6393: string, ietf: string, customCode?: string | null, dir: CommonLangDirEnum, sort?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null };

export type CommonPaginateLangsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonPaginateLangsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type CommonGetLangsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonGetLangsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'CommonLang', id: string, rowId: number, name: string, image?: string | null, iso6392: string, iso6393: string, ietf: string, customCode?: string | null, dir: CommonLangDirEnum, sort?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null> };

export type CommonFindLangByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonFindLangByIdQuery = { __typename?: 'Query', object?: { __typename?: 'CommonLang', id: string, rowId: number, name: string, image?: string | null, iso6392: string, iso6393: string, ietf: string, customCode?: string | null, dir: CommonLangDirEnum, sort?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type CommonFindLangQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonFindLangQuery = { __typename?: 'Query', object?: { __typename?: 'CommonLang', id: string, rowId: number, name: string, image?: string | null, iso6392: string, iso6393: string, ietf: string, customCode?: string | null, dir: CommonLangDirEnum, sort?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type CommonCreateLangMutationVariables = Exact<{
  payload: CommonCreateLangInput;
}>;


export type CommonCreateLangMutation = { __typename?: 'Mutation', commonCreateLang?: { __typename?: 'CommonLang', rowId: number, name: string, image?: string | null, iso6392: string, iso6393: string, ietf: string, customCode?: string | null, dir: CommonLangDirEnum, sort?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type CommonCreateLangsMutationVariables = Exact<{
  payload: Array<InputMaybe<CommonCreateLangInput>> | InputMaybe<CommonCreateLangInput>;
}>;


export type CommonCreateLangsMutation = { __typename?: 'Mutation', commonCreateLangs: boolean };

export type CommonUpdateLangByIdMutationVariables = Exact<{
  payload: CommonUpdateLangByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonUpdateLangByIdMutation = { __typename?: 'Mutation', commonUpdateLangById?: { __typename?: 'CommonLang', rowId: number, name: string, image?: string | null, iso6392: string, iso6393: string, ietf: string, customCode?: string | null, dir: CommonLangDirEnum, sort?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type CommonDeleteLangByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type CommonDeleteLangByIdMutation = { __typename?: 'Mutation', commonDeleteLangById?: { __typename?: 'CommonLang', rowId: number, name: string, image?: string | null, iso6392: string, iso6393: string, ietf: string, customCode?: string | null, dir: CommonLangDirEnum, sort?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type DashboardMyLayoutQueryVariables = Exact<{ [key: string]: never; }>;


export type DashboardMyLayoutQuery = { __typename?: 'Query', object?: { __typename?: 'DashboardLayout', id: string, accountId?: string | null, roleId?: string | null, name?: string | null, items?: Array<{ __typename?: 'DashboardLayoutItem', id: string, layoutId: string, widgetId: string, x: number, y: number, cols: number, rows: number, sort?: number | null } | null> | null } | null };

export type DashboardSaveMyLayoutMutationVariables = Exact<{
  payload: DashboardSaveMyLayoutInput;
}>;


export type DashboardSaveMyLayoutMutation = { __typename?: 'Mutation', saved: boolean };

export type FixtureCustomFieldChildFieldsFragment = { __typename?: 'FixtureCustomFieldChild', rowId: number, parentId: string, code: string, name: string, createdAt?: string | null, updatedAt?: string | null, parent?: { __typename?: 'FixtureCustomFieldParent', id: string, rowId: number, code: string, name?: string | null } | null, customFieldValues?: Array<{ __typename?: 'FixtureCustomFieldChildCustomFieldValue', id: string, definitionId: string, valueText?: string | null, valueNumber?: number | null, valueDate?: string | null, valueBoolean?: boolean | null, valueOptionId?: string | null, valueOptionIds?: Array<string> | null } | null> | null };

export type FixturePaginateCustomFieldChildrenQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type FixturePaginateCustomFieldChildrenQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type FixtureGetCustomFieldChildrenQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type FixtureGetCustomFieldChildrenQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'FixtureCustomFieldChild', id: string, rowId: number, parentId: string, code: string, name: string, createdAt?: string | null, updatedAt?: string | null, parent?: { __typename?: 'FixtureCustomFieldParent', id: string, rowId: number, code: string, name?: string | null } | null, customFieldValues?: Array<{ __typename?: 'FixtureCustomFieldChildCustomFieldValue', id: string, definitionId: string, valueText?: string | null, valueNumber?: number | null, valueDate?: string | null, valueBoolean?: boolean | null, valueOptionId?: string | null, valueOptionIds?: Array<string> | null } | null> | null } | null> };

export type FixtureFindCustomFieldChildByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type FixtureFindCustomFieldChildByIdQuery = { __typename?: 'Query', object?: { __typename?: 'FixtureCustomFieldChild', id: string, rowId: number, parentId: string, code: string, name: string, createdAt?: string | null, updatedAt?: string | null, parent?: { __typename?: 'FixtureCustomFieldParent', id: string, rowId: number, code: string, name?: string | null } | null, customFieldValues?: Array<{ __typename?: 'FixtureCustomFieldChildCustomFieldValue', id: string, definitionId: string, valueText?: string | null, valueNumber?: number | null, valueDate?: string | null, valueBoolean?: boolean | null, valueOptionId?: string | null, valueOptionIds?: Array<string> | null } | null> | null } | null };

export type FixtureFindCustomFieldChildQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type FixtureFindCustomFieldChildQuery = { __typename?: 'Query', object?: { __typename?: 'FixtureCustomFieldChild', id: string, rowId: number, parentId: string, code: string, name: string, createdAt?: string | null, updatedAt?: string | null, parent?: { __typename?: 'FixtureCustomFieldParent', id: string, rowId: number, code: string, name?: string | null } | null, customFieldValues?: Array<{ __typename?: 'FixtureCustomFieldChildCustomFieldValue', id: string, definitionId: string, valueText?: string | null, valueNumber?: number | null, valueDate?: string | null, valueBoolean?: boolean | null, valueOptionId?: string | null, valueOptionIds?: Array<string> | null } | null> | null } | null };

export type FixtureCreateCustomFieldChildMutationVariables = Exact<{
  payload: FixtureCreateCustomFieldChildInput;
}>;


export type FixtureCreateCustomFieldChildMutation = { __typename?: 'Mutation', fixtureCreateCustomFieldChild?: { __typename?: 'FixtureCustomFieldChild', rowId: number, parentId: string, code: string, name: string, createdAt?: string | null, updatedAt?: string | null, parent?: { __typename?: 'FixtureCustomFieldParent', id: string, rowId: number, code: string, name?: string | null } | null, customFieldValues?: Array<{ __typename?: 'FixtureCustomFieldChildCustomFieldValue', id: string, definitionId: string, valueText?: string | null, valueNumber?: number | null, valueDate?: string | null, valueBoolean?: boolean | null, valueOptionId?: string | null, valueOptionIds?: Array<string> | null } | null> | null } | null };

export type FixtureCreateCustomFieldChildrenMutationVariables = Exact<{
  payload: Array<InputMaybe<FixtureCreateCustomFieldChildInput>> | InputMaybe<FixtureCreateCustomFieldChildInput>;
}>;


export type FixtureCreateCustomFieldChildrenMutation = { __typename?: 'Mutation', fixtureCreateCustomFieldChildren: boolean };

export type FixtureUpdateCustomFieldChildByIdMutationVariables = Exact<{
  payload: FixtureUpdateCustomFieldChildByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type FixtureUpdateCustomFieldChildByIdMutation = { __typename?: 'Mutation', fixtureUpdateCustomFieldChildById?: { __typename?: 'FixtureCustomFieldChild', rowId: number, parentId: string, code: string, name: string, createdAt?: string | null, updatedAt?: string | null, parent?: { __typename?: 'FixtureCustomFieldParent', id: string, rowId: number, code: string, name?: string | null } | null, customFieldValues?: Array<{ __typename?: 'FixtureCustomFieldChildCustomFieldValue', id: string, definitionId: string, valueText?: string | null, valueNumber?: number | null, valueDate?: string | null, valueBoolean?: boolean | null, valueOptionId?: string | null, valueOptionIds?: Array<string> | null } | null> | null } | null };

export type FixtureUpdateCustomFieldChildrenMutationVariables = Exact<{
  payload: FixtureUpdateCustomFieldChildrenInput;
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type FixtureUpdateCustomFieldChildrenMutation = { __typename?: 'Mutation', fixtureUpdateCustomFieldChildren: Array<{ __typename?: 'FixtureCustomFieldChild', rowId: number, parentId: string, code: string, name: string, createdAt?: string | null, updatedAt?: string | null, parent?: { __typename?: 'FixtureCustomFieldParent', id: string, rowId: number, code: string, name?: string | null } | null, customFieldValues?: Array<{ __typename?: 'FixtureCustomFieldChildCustomFieldValue', id: string, definitionId: string, valueText?: string | null, valueNumber?: number | null, valueDate?: string | null, valueBoolean?: boolean | null, valueOptionId?: string | null, valueOptionIds?: Array<string> | null } | null> | null } | null> };

export type FixtureDeleteCustomFieldChildByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type FixtureDeleteCustomFieldChildByIdMutation = { __typename?: 'Mutation', fixtureDeleteCustomFieldChildById?: { __typename?: 'FixtureCustomFieldChild', rowId: number, parentId: string, code: string, name: string, createdAt?: string | null, updatedAt?: string | null, parent?: { __typename?: 'FixtureCustomFieldParent', id: string, rowId: number, code: string, name?: string | null } | null, customFieldValues?: Array<{ __typename?: 'FixtureCustomFieldChildCustomFieldValue', id: string, definitionId: string, valueText?: string | null, valueNumber?: number | null, valueDate?: string | null, valueBoolean?: boolean | null, valueOptionId?: string | null, valueOptionIds?: Array<string> | null } | null> | null } | null };

export type FixtureDeleteCustomFieldChildrenMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type FixtureDeleteCustomFieldChildrenMutation = { __typename?: 'Mutation', fixtureDeleteCustomFieldChildren: Array<{ __typename?: 'FixtureCustomFieldChild', rowId: number, parentId: string, code: string, name: string, createdAt?: string | null, updatedAt?: string | null, parent?: { __typename?: 'FixtureCustomFieldParent', id: string, rowId: number, code: string, name?: string | null } | null, customFieldValues?: Array<{ __typename?: 'FixtureCustomFieldChildCustomFieldValue', id: string, definitionId: string, valueText?: string | null, valueNumber?: number | null, valueDate?: string | null, valueBoolean?: boolean | null, valueOptionId?: string | null, valueOptionIds?: Array<string> | null } | null> | null } | null> };

export type FixtureCustomFieldParentFieldsFragment = { __typename?: 'FixtureCustomFieldParent', rowId: number, code: string, name?: string | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, customFieldValues?: Array<{ __typename?: 'FixtureCustomFieldParentCustomFieldValue', id: string, definitionId: string, valueText?: string | null, valueNumber?: number | null, valueDate?: string | null, valueBoolean?: boolean | null, valueOptionId?: string | null, valueOptionIds?: Array<string> | null } | null> | null };

export type FixturePaginateCustomFieldParentsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type FixturePaginateCustomFieldParentsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type FixtureGetCustomFieldParentsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type FixtureGetCustomFieldParentsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'FixtureCustomFieldParent', id: string, rowId: number, code: string, name?: string | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, customFieldValues?: Array<{ __typename?: 'FixtureCustomFieldParentCustomFieldValue', id: string, definitionId: string, valueText?: string | null, valueNumber?: number | null, valueDate?: string | null, valueBoolean?: boolean | null, valueOptionId?: string | null, valueOptionIds?: Array<string> | null } | null> | null } | null> };

export type FixtureFindCustomFieldParentByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type FixtureFindCustomFieldParentByIdQuery = { __typename?: 'Query', object?: { __typename?: 'FixtureCustomFieldParent', id: string, rowId: number, code: string, name?: string | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, customFieldValues?: Array<{ __typename?: 'FixtureCustomFieldParentCustomFieldValue', id: string, definitionId: string, valueText?: string | null, valueNumber?: number | null, valueDate?: string | null, valueBoolean?: boolean | null, valueOptionId?: string | null, valueOptionIds?: Array<string> | null } | null> | null } | null };

export type FixtureFindCustomFieldParentQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type FixtureFindCustomFieldParentQuery = { __typename?: 'Query', object?: { __typename?: 'FixtureCustomFieldParent', id: string, rowId: number, code: string, name?: string | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, customFieldValues?: Array<{ __typename?: 'FixtureCustomFieldParentCustomFieldValue', id: string, definitionId: string, valueText?: string | null, valueNumber?: number | null, valueDate?: string | null, valueBoolean?: boolean | null, valueOptionId?: string | null, valueOptionIds?: Array<string> | null } | null> | null } | null };

export type FixtureCreateCustomFieldParentMutationVariables = Exact<{
  payload: FixtureCreateCustomFieldParentInput;
}>;


export type FixtureCreateCustomFieldParentMutation = { __typename?: 'Mutation', fixtureCreateCustomFieldParent?: { __typename?: 'FixtureCustomFieldParent', rowId: number, code: string, name?: string | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, customFieldValues?: Array<{ __typename?: 'FixtureCustomFieldParentCustomFieldValue', id: string, definitionId: string, valueText?: string | null, valueNumber?: number | null, valueDate?: string | null, valueBoolean?: boolean | null, valueOptionId?: string | null, valueOptionIds?: Array<string> | null } | null> | null } | null };

export type FixtureCreateCustomFieldParentsMutationVariables = Exact<{
  payload: Array<InputMaybe<FixtureCreateCustomFieldParentInput>> | InputMaybe<FixtureCreateCustomFieldParentInput>;
}>;


export type FixtureCreateCustomFieldParentsMutation = { __typename?: 'Mutation', fixtureCreateCustomFieldParents: boolean };

export type FixtureUpdateCustomFieldParentByIdMutationVariables = Exact<{
  payload: FixtureUpdateCustomFieldParentByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type FixtureUpdateCustomFieldParentByIdMutation = { __typename?: 'Mutation', fixtureUpdateCustomFieldParentById?: { __typename?: 'FixtureCustomFieldParent', rowId: number, code: string, name?: string | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, customFieldValues?: Array<{ __typename?: 'FixtureCustomFieldParentCustomFieldValue', id: string, definitionId: string, valueText?: string | null, valueNumber?: number | null, valueDate?: string | null, valueBoolean?: boolean | null, valueOptionId?: string | null, valueOptionIds?: Array<string> | null } | null> | null } | null };

export type FixtureUpdateCustomFieldParentsMutationVariables = Exact<{
  payload: FixtureUpdateCustomFieldParentsInput;
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type FixtureUpdateCustomFieldParentsMutation = { __typename?: 'Mutation', fixtureUpdateCustomFieldParents: Array<{ __typename?: 'FixtureCustomFieldParent', rowId: number, code: string, name?: string | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, customFieldValues?: Array<{ __typename?: 'FixtureCustomFieldParentCustomFieldValue', id: string, definitionId: string, valueText?: string | null, valueNumber?: number | null, valueDate?: string | null, valueBoolean?: boolean | null, valueOptionId?: string | null, valueOptionIds?: Array<string> | null } | null> | null } | null> };

export type FixtureDeleteCustomFieldParentByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type FixtureDeleteCustomFieldParentByIdMutation = { __typename?: 'Mutation', fixtureDeleteCustomFieldParentById?: { __typename?: 'FixtureCustomFieldParent', rowId: number, code: string, name?: string | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, customFieldValues?: Array<{ __typename?: 'FixtureCustomFieldParentCustomFieldValue', id: string, definitionId: string, valueText?: string | null, valueNumber?: number | null, valueDate?: string | null, valueBoolean?: boolean | null, valueOptionId?: string | null, valueOptionIds?: Array<string> | null } | null> | null } | null };

export type FixtureDeleteCustomFieldParentsMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type FixtureDeleteCustomFieldParentsMutation = { __typename?: 'Mutation', fixtureDeleteCustomFieldParents: Array<{ __typename?: 'FixtureCustomFieldParent', rowId: number, code: string, name?: string | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, customFieldValues?: Array<{ __typename?: 'FixtureCustomFieldParentCustomFieldValue', id: string, definitionId: string, valueText?: string | null, valueNumber?: number | null, valueDate?: string | null, valueBoolean?: boolean | null, valueOptionId?: string | null, valueOptionIds?: Array<string> | null } | null> | null } | null> };

export type HubAppFieldsFragment = { __typename?: 'HubApp', rowId: number, code: string, name: string, description?: string | null, url: string, icon?: string | null, color?: string | null, sort?: number | null, applicationId: string, isActive: boolean, createdAt?: string | null, updatedAt?: string | null };

export type HubPaginateAppsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type HubPaginateAppsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type HubGetAppsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type HubGetAppsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'HubApp', id: string, rowId: number, code: string, name: string, description?: string | null, url: string, icon?: string | null, color?: string | null, sort?: number | null, applicationId: string, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null> };

export type HubFindAppByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type HubFindAppByIdQuery = { __typename?: 'Query', object?: { __typename?: 'HubApp', id: string, rowId: number, code: string, name: string, description?: string | null, url: string, icon?: string | null, color?: string | null, sort?: number | null, applicationId: string, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type HubFindAppQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type HubFindAppQuery = { __typename?: 'Query', object?: { __typename?: 'HubApp', id: string, rowId: number, code: string, name: string, description?: string | null, url: string, icon?: string | null, color?: string | null, sort?: number | null, applicationId: string, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type HubCreateAppMutationVariables = Exact<{
  payload: HubCreateAppInput;
}>;


export type HubCreateAppMutation = { __typename?: 'Mutation', hubCreateApp?: { __typename?: 'HubApp', rowId: number, code: string, name: string, description?: string | null, url: string, icon?: string | null, color?: string | null, sort?: number | null, applicationId: string, isActive: boolean, createdAt?: string | null, updatedAt?: string | null, credentials?: { __typename?: 'HubAppCredentials', hubServerUrl: string, code: string, secret: string, redirectUri: string } | null } | null };

export type HubUpdateAppByIdMutationVariables = Exact<{
  payload: HubUpdateAppByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type HubUpdateAppByIdMutation = { __typename?: 'Mutation', hubUpdateAppById?: { __typename?: 'HubApp', rowId: number, code: string, name: string, description?: string | null, url: string, icon?: string | null, color?: string | null, sort?: number | null, applicationId: string, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type HubDeleteAppByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type HubDeleteAppByIdMutation = { __typename?: 'Mutation', hubDeleteAppById?: { __typename?: 'HubApp', rowId: number, code: string, name: string, description?: string | null, url: string, icon?: string | null, color?: string | null, sort?: number | null, applicationId: string, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type HubMyPreferencesAppQueryVariables = Exact<{ [key: string]: never; }>;


export type HubMyPreferencesAppQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'HubAppPreference', appId: string, isFavorite: boolean, x?: number | null, y?: number | null }> };

export type HubToggleFavoriteAppMutationVariables = Exact<{
  payload: HubToggleFavoriteAppInput;
}>;


export type HubToggleFavoriteAppMutation = { __typename?: 'Mutation', hubToggleFavoriteApp: { __typename?: 'HubToggleFavoriteResult', appId: string, isFavorite: boolean } };

export type HubSaveMyLaunchpadLayoutAppMutationVariables = Exact<{
  payload: HubSaveMyLaunchpadLayoutInput;
}>;


export type HubSaveMyLaunchpadLayoutAppMutation = { __typename?: 'Mutation', hubSaveMyLaunchpadLayoutApp: boolean };

export type IamAccountFieldsFragment = { __typename?: 'IamAccount', rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, clientId: string, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null, roles?: Array<{ __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null> | null, tenants?: Array<{ __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null> | null, user?: { __typename?: 'IamUser', id: string, rowId: number, name: string, surname?: string | null, avatar?: string | null, mobile?: string | null, langId?: string | null, isTwoFactorAuthenticationEnabled: boolean, meta?: any | null } | null };

export type IamPaginateAccountsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamPaginateAccountsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type IamGetAccountsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamGetAccountsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, clientId: string, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null, roles?: Array<{ __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null> | null, tenants?: Array<{ __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null> | null, user?: { __typename?: 'IamUser', id: string, rowId: number, name: string, surname?: string | null, avatar?: string | null, mobile?: string | null, langId?: string | null, isTwoFactorAuthenticationEnabled: boolean, meta?: any | null } | null } | null> };

export type IamFindAccountByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamFindAccountByIdQuery = { __typename?: 'Query', object?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, clientId: string, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null, roles?: Array<{ __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null> | null, tenants?: Array<{ __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null> | null, user?: { __typename?: 'IamUser', id: string, rowId: number, name: string, surname?: string | null, avatar?: string | null, mobile?: string | null, langId?: string | null, isTwoFactorAuthenticationEnabled: boolean, meta?: any | null } | null } | null };

export type IamFindAccountQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamFindAccountQuery = { __typename?: 'Query', object?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, clientId: string, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null, roles?: Array<{ __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null> | null, tenants?: Array<{ __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null> | null, user?: { __typename?: 'IamUser', id: string, rowId: number, name: string, surname?: string | null, avatar?: string | null, mobile?: string | null, langId?: string | null, isTwoFactorAuthenticationEnabled: boolean, meta?: any | null } | null } | null };

export type IamCreateAccountMutationVariables = Exact<{
  payload: IamCreateAccountInput;
}>;


export type IamCreateAccountMutation = { __typename?: 'Mutation', iamCreateAccount?: { __typename?: 'IamAccount', rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, clientId: string, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null, roles?: Array<{ __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null> | null, tenants?: Array<{ __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null> | null, user?: { __typename?: 'IamUser', id: string, rowId: number, name: string, surname?: string | null, avatar?: string | null, mobile?: string | null, langId?: string | null, isTwoFactorAuthenticationEnabled: boolean, meta?: any | null } | null } | null };

export type IamUpdateAccountByIdMutationVariables = Exact<{
  payload: IamUpdateAccountByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamUpdateAccountByIdMutation = { __typename?: 'Mutation', iamUpdateAccountById?: { __typename?: 'IamAccount', rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, clientId: string, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null, roles?: Array<{ __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null> | null, tenants?: Array<{ __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null> | null, user?: { __typename?: 'IamUser', id: string, rowId: number, name: string, surname?: string | null, avatar?: string | null, mobile?: string | null, langId?: string | null, isTwoFactorAuthenticationEnabled: boolean, meta?: any | null } | null } | null };

export type IamUpdateAccountsMutationVariables = Exact<{
  payload: IamUpdateAccountsInput;
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamUpdateAccountsMutation = { __typename?: 'Mutation', iamUpdateAccounts: Array<{ __typename?: 'IamAccount', rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, clientId: string, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null, roles?: Array<{ __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null> | null, tenants?: Array<{ __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null> | null, user?: { __typename?: 'IamUser', id: string, rowId: number, name: string, surname?: string | null, avatar?: string | null, mobile?: string | null, langId?: string | null, isTwoFactorAuthenticationEnabled: boolean, meta?: any | null } | null } | null> };

export type IamDeleteAccountByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamDeleteAccountByIdMutation = { __typename?: 'Mutation', iamDeleteAccountById?: { __typename?: 'IamAccount', rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, clientId: string, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null, roles?: Array<{ __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null> | null, tenants?: Array<{ __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null> | null, user?: { __typename?: 'IamUser', id: string, rowId: number, name: string, surname?: string | null, avatar?: string | null, mobile?: string | null, langId?: string | null, isTwoFactorAuthenticationEnabled: boolean, meta?: any | null } | null } | null };

export type IamDeleteAccountsMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamDeleteAccountsMutation = { __typename?: 'Mutation', iamDeleteAccounts: Array<{ __typename?: 'IamAccount', rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, clientId: string, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null, roles?: Array<{ __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null> | null, tenants?: Array<{ __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null> | null, user?: { __typename?: 'IamUser', id: string, rowId: number, name: string, surname?: string | null, avatar?: string | null, mobile?: string | null, langId?: string | null, isTwoFactorAuthenticationEnabled: boolean, meta?: any | null } | null } | null> };

export type IamMeAccountQueryVariables = Exact<{ [key: string]: never; }>;


export type IamMeAccountQuery = { __typename?: 'Query', iamMeAccount: { __typename?: 'IamAccount', email?: string | null, username: string, dPermissions: any, user?: { __typename?: 'IamUser', name: string, surname?: string | null } | null, roles?: Array<{ __typename?: 'IamRole', id: string, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null } | null> | null } };

export type IamCheckPasswordMeAccountQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamCheckPasswordMeAccountQuery = { __typename?: 'Query', iamCheckPasswordMeAccount: Array<{ __typename?: 'IamAccount', rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, clientId: string, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null, roles?: Array<{ __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null> | null, tenants?: Array<{ __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null> | null, user?: { __typename?: 'IamUser', id: string, rowId: number, name: string, surname?: string | null, avatar?: string | null, mobile?: string | null, langId?: string | null, isTwoFactorAuthenticationEnabled: boolean, meta?: any | null } | null } | null> };

export type IamCheckUniqueUsernameAccountQueryVariables = Exact<{
  username: Scalars['String']['input'];
  avoidUsernames?: InputMaybe<Array<Scalars['String']['input']> | Scalars['String']['input']>;
}>;


export type IamCheckUniqueUsernameAccountQuery = { __typename?: 'Query', iamCheckUniqueUsernameAccount: boolean };

export type IamCheckUniqueEmailAccountQueryVariables = Exact<{
  email: Scalars['String']['input'];
  avoidEmails?: InputMaybe<Array<Scalars['String']['input']> | Scalars['String']['input']>;
}>;


export type IamCheckUniqueEmailAccountQuery = { __typename?: 'Query', iamCheckUniqueEmailAccount: boolean };

export type IamPaginateWithTenantConstraintAccountsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamPaginateWithTenantConstraintAccountsQuery = { __typename?: 'Query', iamPaginateWithTenantConstraintAccounts: Array<{ __typename?: 'IamAccount', rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, clientId: string, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null, roles?: Array<{ __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null> | null, tenants?: Array<{ __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null> | null, user?: { __typename?: 'IamUser', id: string, rowId: number, name: string, surname?: string | null, avatar?: string | null, mobile?: string | null, langId?: string | null, isTwoFactorAuthenticationEnabled: boolean, meta?: any | null } | null } | null> };

export type IamUpdateMeAccountMutationVariables = Exact<{
  payload: IamUpdateAccountByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamUpdateMeAccountMutation = { __typename?: 'Mutation', iamUpdateMeAccount: boolean };

export type IamBoundedContextFieldsFragment = { __typename?: 'IamBoundedContext', rowId: number, name: string, root: string, sort?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null };

export type IamPaginateBoundedContextsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamPaginateBoundedContextsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type IamGetBoundedContextsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamGetBoundedContextsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'IamBoundedContext', id: string, rowId: number, name: string, root: string, sort?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null> };

export type IamFindBoundedContextByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamFindBoundedContextByIdQuery = { __typename?: 'Query', object?: { __typename?: 'IamBoundedContext', id: string, rowId: number, name: string, root: string, sort?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type IamFindBoundedContextQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamFindBoundedContextQuery = { __typename?: 'Query', object?: { __typename?: 'IamBoundedContext', id: string, rowId: number, name: string, root: string, sort?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type IamCreateBoundedContextMutationVariables = Exact<{
  payload: IamCreateBoundedContextInput;
}>;


export type IamCreateBoundedContextMutation = { __typename?: 'Mutation', iamCreateBoundedContext?: { __typename?: 'IamBoundedContext', rowId: number, name: string, root: string, sort?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type IamCreateBoundedContextsMutationVariables = Exact<{
  payload: Array<InputMaybe<IamCreateBoundedContextInput>> | InputMaybe<IamCreateBoundedContextInput>;
}>;


export type IamCreateBoundedContextsMutation = { __typename?: 'Mutation', iamCreateBoundedContexts: boolean };

export type IamUpdateBoundedContextByIdMutationVariables = Exact<{
  payload: IamUpdateBoundedContextByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamUpdateBoundedContextByIdMutation = { __typename?: 'Mutation', iamUpdateBoundedContextById?: { __typename?: 'IamBoundedContext', rowId: number, name: string, root: string, sort?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type IamUpdateBoundedContextsMutationVariables = Exact<{
  payload: IamUpdateBoundedContextsInput;
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamUpdateBoundedContextsMutation = { __typename?: 'Mutation', iamUpdateBoundedContexts: Array<{ __typename?: 'IamBoundedContext', rowId: number, name: string, root: string, sort?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null> };

export type IamDeleteBoundedContextByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamDeleteBoundedContextByIdMutation = { __typename?: 'Mutation', iamDeleteBoundedContextById?: { __typename?: 'IamBoundedContext', rowId: number, name: string, root: string, sort?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type IamDeleteBoundedContextsMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamDeleteBoundedContextsMutation = { __typename?: 'Mutation', iamDeleteBoundedContexts: Array<{ __typename?: 'IamBoundedContext', rowId: number, name: string, root: string, sort?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null> };

export type IamPermissionRoleFieldsFragment = { __typename?: 'IamPermissionRole', permission?: { __typename?: 'IamPermission', id: string, rowId: number, name: string } | null, role?: { __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null };

export type IamPaginatePermissionsRolesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamPaginatePermissionsRolesQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type IamGetPermissionsRolesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamGetPermissionsRolesQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'IamPermissionRole', permissionId: string, roleId: string, permission?: { __typename?: 'IamPermission', id: string, rowId: number, name: string } | null, role?: { __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null } | null> };

export type IamFindPermissionRoleByIdQueryVariables = Exact<{
  permissionId?: InputMaybe<Scalars['ID']['input']>;
  roleId?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamFindPermissionRoleByIdQuery = { __typename?: 'Query', object?: { __typename?: 'IamPermissionRole', permissionId: string, roleId: string, permission?: { __typename?: 'IamPermission', id: string, rowId: number, name: string } | null, role?: { __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null } | null };

export type IamFindPermissionRoleQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamFindPermissionRoleQuery = { __typename?: 'Query', object?: { __typename?: 'IamPermissionRole', permissionId: string, roleId: string, permission?: { __typename?: 'IamPermission', id: string, rowId: number, name: string } | null, role?: { __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null } | null };

export type IamCreatePermissionRoleMutationVariables = Exact<{
  payload: IamCreatePermissionRoleInput;
}>;


export type IamCreatePermissionRoleMutation = { __typename?: 'Mutation', iamCreatePermissionRole?: { __typename?: 'IamPermissionRole', permission?: { __typename?: 'IamPermission', id: string, rowId: number, name: string } | null, role?: { __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null } | null };

export type IamCreatePermissionsRolesMutationVariables = Exact<{
  payload: Array<InputMaybe<IamCreatePermissionRoleInput>> | InputMaybe<IamCreatePermissionRoleInput>;
}>;


export type IamCreatePermissionsRolesMutation = { __typename?: 'Mutation', iamCreatePermissionsRoles: boolean };

export type IamUpdatePermissionRoleByIdMutationVariables = Exact<{
  payload: IamUpdatePermissionRoleByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamUpdatePermissionRoleByIdMutation = { __typename?: 'Mutation', iamUpdatePermissionRoleById?: { __typename?: 'IamPermissionRole', permission?: { __typename?: 'IamPermission', id: string, rowId: number, name: string } | null, role?: { __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null } | null };

export type IamUpdatePermissionsRolesMutationVariables = Exact<{
  payload: IamUpdatePermissionsRolesInput;
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamUpdatePermissionsRolesMutation = { __typename?: 'Mutation', iamUpdatePermissionsRoles: Array<{ __typename?: 'IamPermissionRole', permission?: { __typename?: 'IamPermission', id: string, rowId: number, name: string } | null, role?: { __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null } | null> };

export type IamDeletePermissionRoleByIdMutationVariables = Exact<{
  permissionId: Scalars['ID']['input'];
  roleId: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamDeletePermissionRoleByIdMutation = { __typename?: 'Mutation', iamDeletePermissionRoleById?: { __typename?: 'IamPermissionRole', permission?: { __typename?: 'IamPermission', id: string, rowId: number, name: string } | null, role?: { __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null } | null };

export type IamDeletePermissionsRolesMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamDeletePermissionsRolesMutation = { __typename?: 'Mutation', iamDeletePermissionsRoles: Array<{ __typename?: 'IamPermissionRole', permission?: { __typename?: 'IamPermission', id: string, rowId: number, name: string } | null, role?: { __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null } | null> };

export type IamPermissionFieldsFragment = { __typename?: 'IamPermission', rowId: number, name: string, boundedContextId: string, createdAt?: string | null, updatedAt?: string | null, boundedContext?: { __typename?: 'IamBoundedContext', id: string, rowId: number, name: string, root: string, sort?: number | null, isActive: boolean } | null, roles?: Array<{ __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null> | null };

export type IamPaginatePermissionsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamPaginatePermissionsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type IamGetPermissionsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamGetPermissionsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'IamPermission', id: string, rowId: number, name: string, boundedContextId: string, createdAt?: string | null, updatedAt?: string | null, boundedContext?: { __typename?: 'IamBoundedContext', id: string, rowId: number, name: string, root: string, sort?: number | null, isActive: boolean } | null, roles?: Array<{ __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null> | null } | null> };

export type IamFindPermissionByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamFindPermissionByIdQuery = { __typename?: 'Query', object?: { __typename?: 'IamPermission', id: string, rowId: number, name: string, boundedContextId: string, createdAt?: string | null, updatedAt?: string | null, boundedContext?: { __typename?: 'IamBoundedContext', id: string, rowId: number, name: string, root: string, sort?: number | null, isActive: boolean } | null, roles?: Array<{ __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null> | null } | null };

export type IamFindPermissionQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamFindPermissionQuery = { __typename?: 'Query', object?: { __typename?: 'IamPermission', id: string, rowId: number, name: string, boundedContextId: string, createdAt?: string | null, updatedAt?: string | null, boundedContext?: { __typename?: 'IamBoundedContext', id: string, rowId: number, name: string, root: string, sort?: number | null, isActive: boolean } | null, roles?: Array<{ __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null> | null } | null };

export type IamCreatePermissionMutationVariables = Exact<{
  payload: IamCreatePermissionInput;
}>;


export type IamCreatePermissionMutation = { __typename?: 'Mutation', iamCreatePermission?: { __typename?: 'IamPermission', rowId: number, name: string, boundedContextId: string, createdAt?: string | null, updatedAt?: string | null, boundedContext?: { __typename?: 'IamBoundedContext', id: string, rowId: number, name: string, root: string, sort?: number | null, isActive: boolean } | null, roles?: Array<{ __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null> | null } | null };

export type IamCreatePermissionsMutationVariables = Exact<{
  payload: Array<InputMaybe<IamCreatePermissionInput>> | InputMaybe<IamCreatePermissionInput>;
}>;


export type IamCreatePermissionsMutation = { __typename?: 'Mutation', iamCreatePermissions: boolean };

export type IamUpdatePermissionByIdMutationVariables = Exact<{
  payload: IamUpdatePermissionByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamUpdatePermissionByIdMutation = { __typename?: 'Mutation', iamUpdatePermissionById?: { __typename?: 'IamPermission', rowId: number, name: string, boundedContextId: string, createdAt?: string | null, updatedAt?: string | null, boundedContext?: { __typename?: 'IamBoundedContext', id: string, rowId: number, name: string, root: string, sort?: number | null, isActive: boolean } | null, roles?: Array<{ __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null> | null } | null };

export type IamUpdatePermissionsMutationVariables = Exact<{
  payload: IamUpdatePermissionsInput;
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamUpdatePermissionsMutation = { __typename?: 'Mutation', iamUpdatePermissions: Array<{ __typename?: 'IamPermission', rowId: number, name: string, boundedContextId: string, createdAt?: string | null, updatedAt?: string | null, boundedContext?: { __typename?: 'IamBoundedContext', id: string, rowId: number, name: string, root: string, sort?: number | null, isActive: boolean } | null, roles?: Array<{ __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null> | null } | null> };

export type IamDeletePermissionByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamDeletePermissionByIdMutation = { __typename?: 'Mutation', iamDeletePermissionById?: { __typename?: 'IamPermission', rowId: number, name: string, boundedContextId: string, createdAt?: string | null, updatedAt?: string | null, boundedContext?: { __typename?: 'IamBoundedContext', id: string, rowId: number, name: string, root: string, sort?: number | null, isActive: boolean } | null, roles?: Array<{ __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null> | null } | null };

export type IamDeletePermissionsMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamDeletePermissionsMutation = { __typename?: 'Mutation', iamDeletePermissions: Array<{ __typename?: 'IamPermission', rowId: number, name: string, boundedContextId: string, createdAt?: string | null, updatedAt?: string | null, boundedContext?: { __typename?: 'IamBoundedContext', id: string, rowId: number, name: string, root: string, sort?: number | null, isActive: boolean } | null, roles?: Array<{ __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null> | null } | null> };

export type IamRoleAccountFieldsFragment = { __typename?: 'IamRoleAccount', role?: { __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null };

export type IamPaginateRolesAccountsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamPaginateRolesAccountsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type IamGetRolesAccountsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamGetRolesAccountsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'IamRoleAccount', roleId: string, accountId: string, role?: { __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null } | null> };

export type IamFindRoleAccountByIdQueryVariables = Exact<{
  roleId?: InputMaybe<Scalars['ID']['input']>;
  accountId?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamFindRoleAccountByIdQuery = { __typename?: 'Query', object?: { __typename?: 'IamRoleAccount', roleId: string, accountId: string, role?: { __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null } | null };

export type IamFindRoleAccountQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamFindRoleAccountQuery = { __typename?: 'Query', object?: { __typename?: 'IamRoleAccount', roleId: string, accountId: string, role?: { __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null } | null };

export type IamCreateRoleAccountMutationVariables = Exact<{
  payload: IamCreateRoleAccountInput;
}>;


export type IamCreateRoleAccountMutation = { __typename?: 'Mutation', iamCreateRoleAccount?: { __typename?: 'IamRoleAccount', role?: { __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null } | null };

export type IamCreateRolesAccountsMutationVariables = Exact<{
  payload: Array<InputMaybe<IamCreateRoleAccountInput>> | InputMaybe<IamCreateRoleAccountInput>;
}>;


export type IamCreateRolesAccountsMutation = { __typename?: 'Mutation', iamCreateRolesAccounts: boolean };

export type IamUpdateRoleAccountByIdMutationVariables = Exact<{
  payload: IamUpdateRoleAccountByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamUpdateRoleAccountByIdMutation = { __typename?: 'Mutation', iamUpdateRoleAccountById?: { __typename?: 'IamRoleAccount', role?: { __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null } | null };

export type IamUpdateRolesAccountsMutationVariables = Exact<{
  payload: IamUpdateRolesAccountsInput;
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamUpdateRolesAccountsMutation = { __typename?: 'Mutation', iamUpdateRolesAccounts: Array<{ __typename?: 'IamRoleAccount', role?: { __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null } | null> };

export type IamDeleteRoleAccountByIdMutationVariables = Exact<{
  roleId: Scalars['ID']['input'];
  accountId: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamDeleteRoleAccountByIdMutation = { __typename?: 'Mutation', iamDeleteRoleAccountById?: { __typename?: 'IamRoleAccount', role?: { __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null } | null };

export type IamDeleteRolesAccountsMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamDeleteRolesAccountsMutation = { __typename?: 'Mutation', iamDeleteRolesAccounts: Array<{ __typename?: 'IamRoleAccount', role?: { __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null } | null> };

export type IamRoleFieldsFragment = { __typename?: 'IamRole', rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean, createdAt?: string | null, updatedAt?: string | null, permissions?: Array<{ __typename?: 'IamPermission', id: string, rowId: number, name: string } | null> | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null };

export type IamPaginateRolesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamPaginateRolesQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type IamGetRolesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamGetRolesQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean, createdAt?: string | null, updatedAt?: string | null, permissions?: Array<{ __typename?: 'IamPermission', id: string, rowId: number, name: string } | null> | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null> };

export type IamFindRoleByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamFindRoleByIdQuery = { __typename?: 'Query', object?: { __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean, createdAt?: string | null, updatedAt?: string | null, permissions?: Array<{ __typename?: 'IamPermission', id: string, rowId: number, name: string } | null> | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null };

export type IamFindRoleQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamFindRoleQuery = { __typename?: 'Query', object?: { __typename?: 'IamRole', id: string, rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean, createdAt?: string | null, updatedAt?: string | null, permissions?: Array<{ __typename?: 'IamPermission', id: string, rowId: number, name: string } | null> | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null };

export type IamCreateRoleMutationVariables = Exact<{
  payload: IamCreateRoleInput;
}>;


export type IamCreateRoleMutation = { __typename?: 'Mutation', iamCreateRole?: { __typename?: 'IamRole', rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean, createdAt?: string | null, updatedAt?: string | null, permissions?: Array<{ __typename?: 'IamPermission', id: string, rowId: number, name: string } | null> | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null };

export type IamCreateRolesMutationVariables = Exact<{
  payload: Array<InputMaybe<IamCreateRoleInput>> | InputMaybe<IamCreateRoleInput>;
}>;


export type IamCreateRolesMutation = { __typename?: 'Mutation', iamCreateRoles: boolean };

export type IamUpdateRoleByIdMutationVariables = Exact<{
  payload: IamUpdateRoleByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamUpdateRoleByIdMutation = { __typename?: 'Mutation', iamUpdateRoleById?: { __typename?: 'IamRole', rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean, createdAt?: string | null, updatedAt?: string | null, permissions?: Array<{ __typename?: 'IamPermission', id: string, rowId: number, name: string } | null> | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null };

export type IamUpdateRolesMutationVariables = Exact<{
  payload: IamUpdateRolesInput;
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamUpdateRolesMutation = { __typename?: 'Mutation', iamUpdateRoles: Array<{ __typename?: 'IamRole', rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean, createdAt?: string | null, updatedAt?: string | null, permissions?: Array<{ __typename?: 'IamPermission', id: string, rowId: number, name: string } | null> | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null> };

export type IamDeleteRoleByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamDeleteRoleByIdMutation = { __typename?: 'Mutation', iamDeleteRoleById?: { __typename?: 'IamRole', rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean, createdAt?: string | null, updatedAt?: string | null, permissions?: Array<{ __typename?: 'IamPermission', id: string, rowId: number, name: string } | null> | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null };

export type IamDeleteRolesMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamDeleteRolesMutation = { __typename?: 'Mutation', iamDeleteRoles: Array<{ __typename?: 'IamRole', rowId: number, name: string, code?: string | null, defaultRedirection?: string | null, hasHiddenVerticalNavigation?: boolean | null, isMaster: boolean, createdAt?: string | null, updatedAt?: string | null, permissions?: Array<{ __typename?: 'IamPermission', id: string, rowId: number, name: string } | null> | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null> };

export type IamInheritPermissionsRoleRoleMutationVariables = Exact<{
  payload: IamUpdateRoleByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamInheritPermissionsRoleRoleMutation = { __typename?: 'Mutation', iamInheritPermissionsRoleRole: boolean };

export type IamTagFieldsFragment = { __typename?: 'IamTag', rowId: number, name: string, createdAt?: string | null, updatedAt?: string | null };

export type IamPaginateTagsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamPaginateTagsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type IamGetTagsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamGetTagsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'IamTag', id: string, rowId: number, name: string, createdAt?: string | null, updatedAt?: string | null } | null> };

export type IamFindTagByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamFindTagByIdQuery = { __typename?: 'Query', object?: { __typename?: 'IamTag', id: string, rowId: number, name: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type IamFindTagQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamFindTagQuery = { __typename?: 'Query', object?: { __typename?: 'IamTag', id: string, rowId: number, name: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type IamCreateTagMutationVariables = Exact<{
  payload: IamCreateTagInput;
}>;


export type IamCreateTagMutation = { __typename?: 'Mutation', iamCreateTag?: { __typename?: 'IamTag', rowId: number, name: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type IamUpdateTagByIdMutationVariables = Exact<{
  payload: IamUpdateTagByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamUpdateTagByIdMutation = { __typename?: 'Mutation', iamUpdateTagById?: { __typename?: 'IamTag', rowId: number, name: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type IamDeleteTagByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamDeleteTagByIdMutation = { __typename?: 'Mutation', iamDeleteTagById?: { __typename?: 'IamTag', rowId: number, name: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type IamTenantAccountFieldsFragment = { __typename?: 'IamTenantAccount', tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null };

export type IamPaginateTenantsAccountsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamPaginateTenantsAccountsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type IamGetTenantsAccountsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamGetTenantsAccountsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'IamTenantAccount', tenantId: string, accountId: string, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null } | null> };

export type IamFindTenantAccountByIdQueryVariables = Exact<{
  tenantId?: InputMaybe<Scalars['ID']['input']>;
  accountId?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamFindTenantAccountByIdQuery = { __typename?: 'Query', object?: { __typename?: 'IamTenantAccount', tenantId: string, accountId: string, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null } | null };

export type IamFindTenantAccountQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamFindTenantAccountQuery = { __typename?: 'Query', object?: { __typename?: 'IamTenantAccount', tenantId: string, accountId: string, tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null } | null };

export type IamCreateTenantAccountMutationVariables = Exact<{
  payload: IamCreateTenantAccountInput;
}>;


export type IamCreateTenantAccountMutation = { __typename?: 'Mutation', iamCreateTenantAccount?: { __typename?: 'IamTenantAccount', tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null } | null };

export type IamCreateTenantsAccountsMutationVariables = Exact<{
  payload: Array<InputMaybe<IamCreateTenantAccountInput>> | InputMaybe<IamCreateTenantAccountInput>;
}>;


export type IamCreateTenantsAccountsMutation = { __typename?: 'Mutation', iamCreateTenantsAccounts: boolean };

export type IamUpdateTenantAccountByIdMutationVariables = Exact<{
  payload: IamUpdateTenantAccountByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamUpdateTenantAccountByIdMutation = { __typename?: 'Mutation', iamUpdateTenantAccountById?: { __typename?: 'IamTenantAccount', tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null } | null };

export type IamUpdateTenantsAccountsMutationVariables = Exact<{
  payload: IamUpdateTenantsAccountsInput;
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamUpdateTenantsAccountsMutation = { __typename?: 'Mutation', iamUpdateTenantsAccounts: Array<{ __typename?: 'IamTenantAccount', tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null } | null> };

export type IamDeleteTenantAccountByIdMutationVariables = Exact<{
  tenantId: Scalars['ID']['input'];
  accountId: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamDeleteTenantAccountByIdMutation = { __typename?: 'Mutation', iamDeleteTenantAccountById?: { __typename?: 'IamTenantAccount', tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null } | null };

export type IamDeleteTenantsAccountsMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamDeleteTenantsAccountsMutation = { __typename?: 'Mutation', iamDeleteTenantsAccounts: Array<{ __typename?: 'IamTenantAccount', tenant?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null } | null> };

export type IamTenantFieldsFragment = { __typename?: 'IamTenant', rowId: number, parentId?: string | null, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, parent?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null };

export type IamPaginateTenantsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamPaginateTenantsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type IamGetTenantsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamGetTenantsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'IamTenant', id: string, rowId: number, parentId?: string | null, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, parent?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null> };

export type IamFindTenantByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamFindTenantByIdQuery = { __typename?: 'Query', object?: { __typename?: 'IamTenant', id: string, rowId: number, parentId?: string | null, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, parent?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null };

export type IamFindTenantQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamFindTenantQuery = { __typename?: 'Query', object?: { __typename?: 'IamTenant', id: string, rowId: number, parentId?: string | null, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, parent?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null };

export type IamCreateTenantMutationVariables = Exact<{
  payload: IamCreateTenantInput;
}>;


export type IamCreateTenantMutation = { __typename?: 'Mutation', iamCreateTenant?: { __typename?: 'IamTenant', rowId: number, parentId?: string | null, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, parent?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null };

export type IamCreateTenantsMutationVariables = Exact<{
  payload: Array<InputMaybe<IamCreateTenantInput>> | InputMaybe<IamCreateTenantInput>;
}>;


export type IamCreateTenantsMutation = { __typename?: 'Mutation', iamCreateTenants: boolean };

export type IamUpdateTenantByIdMutationVariables = Exact<{
  payload: IamUpdateTenantByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamUpdateTenantByIdMutation = { __typename?: 'Mutation', iamUpdateTenantById?: { __typename?: 'IamTenant', rowId: number, parentId?: string | null, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, parent?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null };

export type IamUpdateTenantsMutationVariables = Exact<{
  payload: IamUpdateTenantsInput;
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamUpdateTenantsMutation = { __typename?: 'Mutation', iamUpdateTenants: Array<{ __typename?: 'IamTenant', rowId: number, parentId?: string | null, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, parent?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null> };

export type IamDeleteTenantByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamDeleteTenantByIdMutation = { __typename?: 'Mutation', iamDeleteTenantById?: { __typename?: 'IamTenant', rowId: number, parentId?: string | null, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, parent?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null };

export type IamDeleteTenantsMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamDeleteTenantsMutation = { __typename?: 'Mutation', iamDeleteTenants: Array<{ __typename?: 'IamTenant', rowId: number, parentId?: string | null, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, parent?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null> };

export type IamGetWithTenantConstraintTenantsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamGetWithTenantConstraintTenantsQuery = { __typename?: 'Query', iamGetWithTenantConstraintTenants: Array<{ __typename?: 'IamTenant', rowId: number, parentId?: string | null, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, parent?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null> };

export type IamPaginateWithTenantConstraintTenantsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamPaginateWithTenantConstraintTenantsQuery = { __typename?: 'Query', iamPaginateWithTenantConstraintTenants: Array<{ __typename?: 'IamTenant', rowId: number, parentId?: string | null, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, parent?: { __typename?: 'IamTenant', id: string, rowId: number, name: string, code?: string | null, logo?: any | null, isActive: boolean, meta?: any | null } | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null> };

export type IamUserFieldsFragment = { __typename?: 'IamUser', rowId: number, accountId: string, name: string, surname?: string | null, avatar?: string | null, mobile?: string | null, langId?: string | null, isTwoFactorAuthenticationEnabled: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null };

export type IamPaginateUsersQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamPaginateUsersQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type IamGetUsersQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamGetUsersQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'IamUser', id: string, rowId: number, accountId: string, name: string, surname?: string | null, avatar?: string | null, mobile?: string | null, langId?: string | null, isTwoFactorAuthenticationEnabled: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null } | null> };

export type IamFindUserByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamFindUserByIdQuery = { __typename?: 'Query', object?: { __typename?: 'IamUser', id: string, rowId: number, accountId: string, name: string, surname?: string | null, avatar?: string | null, mobile?: string | null, langId?: string | null, isTwoFactorAuthenticationEnabled: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null } | null };

export type IamFindUserQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamFindUserQuery = { __typename?: 'Query', object?: { __typename?: 'IamUser', id: string, rowId: number, accountId: string, name: string, surname?: string | null, avatar?: string | null, mobile?: string | null, langId?: string | null, isTwoFactorAuthenticationEnabled: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null } | null };

export type IamUpdateUserByIdMutationVariables = Exact<{
  payload: IamUpdateUserByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamUpdateUserByIdMutation = { __typename?: 'Mutation', iamUpdateUserById?: { __typename?: 'IamUser', rowId: number, accountId: string, name: string, surname?: string | null, avatar?: string | null, mobile?: string | null, langId?: string | null, isTwoFactorAuthenticationEnabled: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null } | null };

export type IamUpdateUsersMutationVariables = Exact<{
  payload: IamUpdateUsersInput;
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamUpdateUsersMutation = { __typename?: 'Mutation', iamUpdateUsers: Array<{ __typename?: 'IamUser', rowId: number, accountId: string, name: string, surname?: string | null, avatar?: string | null, mobile?: string | null, langId?: string | null, isTwoFactorAuthenticationEnabled: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null } | null> };

export type IamDeleteUserByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamDeleteUserByIdMutation = { __typename?: 'Mutation', iamDeleteUserById?: { __typename?: 'IamUser', rowId: number, accountId: string, name: string, surname?: string | null, avatar?: string | null, mobile?: string | null, langId?: string | null, isTwoFactorAuthenticationEnabled: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null } | null };

export type IamDeleteUsersMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamDeleteUsersMutation = { __typename?: 'Mutation', iamDeleteUsers: Array<{ __typename?: 'IamUser', rowId: number, accountId: string, name: string, surname?: string | null, avatar?: string | null, mobile?: string | null, langId?: string | null, isTwoFactorAuthenticationEnabled: boolean, meta?: any | null, createdAt?: string | null, updatedAt?: string | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null } | null> };

export type IamForgotPasswordUserMutationVariables = Exact<{
  payload: IamUpdateUserByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamForgotPasswordUserMutation = { __typename?: 'Mutation', iamForgotPasswordUser: boolean };

export type IamResetPasswordUserMutationVariables = Exact<{
  payload: IamUpdateUserByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamResetPasswordUserMutation = { __typename?: 'Mutation', iamResetPasswordUser: boolean };

export type IamCountAccountsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamCountAccountsQuery = { __typename?: 'Query', count?: number | null };

export type IamGetAccountTypesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type IamGetAccountTypesQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'IamAccount', id: string, type: IamAccountTypeEnum } | null> };

export type NorthwindShipmentFieldsFragment = { __typename?: 'NorthwindShipment', rowId: number, executedAt: string, status: NorthwindShipmentStatusEnum, attemptNumber: number, payload?: any | null, response?: string | null, createdAt?: string | null, updatedAt?: string | null };

export type NorthwindPaginateShipmentsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type NorthwindPaginateShipmentsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type NorthwindGetShipmentsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type NorthwindGetShipmentsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'NorthwindShipment', id: string, rowId: number, executedAt: string, status: NorthwindShipmentStatusEnum, attemptNumber: number, payload?: any | null, response?: string | null, createdAt?: string | null, updatedAt?: string | null } | null> };

export type NorthwindFindShipmentByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type NorthwindFindShipmentByIdQuery = { __typename?: 'Query', object?: { __typename?: 'NorthwindShipment', id: string, rowId: number, executedAt: string, status: NorthwindShipmentStatusEnum, attemptNumber: number, payload?: any | null, response?: string | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type NorthwindFindShipmentQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type NorthwindFindShipmentQuery = { __typename?: 'Query', object?: { __typename?: 'NorthwindShipment', id: string, rowId: number, executedAt: string, status: NorthwindShipmentStatusEnum, attemptNumber: number, payload?: any | null, response?: string | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type OAuthAccessTokenFieldsFragment = { __typename?: 'OAuthAccessToken', rowId: number, clientId: string, accountId?: string | null, name?: string | null, isRevoked: boolean, expiresAt?: string | null, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null, refreshToken?: { __typename?: 'OAuthRefreshToken', id: string, rowId: number, isRevoked: boolean, expiresAt?: string | null } | null };

export type OAuthPaginateAccessTokensQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthPaginateAccessTokensQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type OAuthGetAccessTokensQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthGetAccessTokensQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'OAuthAccessToken', id: string, rowId: number, clientId: string, accountId?: string | null, name?: string | null, isRevoked: boolean, expiresAt?: string | null, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null, refreshToken?: { __typename?: 'OAuthRefreshToken', id: string, rowId: number, isRevoked: boolean, expiresAt?: string | null } | null } | null> };

export type OAuthFindAccessTokenByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthFindAccessTokenByIdQuery = { __typename?: 'Query', object?: { __typename?: 'OAuthAccessToken', id: string, rowId: number, clientId: string, accountId?: string | null, name?: string | null, isRevoked: boolean, expiresAt?: string | null, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null, refreshToken?: { __typename?: 'OAuthRefreshToken', id: string, rowId: number, isRevoked: boolean, expiresAt?: string | null } | null } | null };

export type OAuthFindAccessTokenQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthFindAccessTokenQuery = { __typename?: 'Query', object?: { __typename?: 'OAuthAccessToken', id: string, rowId: number, clientId: string, accountId?: string | null, name?: string | null, isRevoked: boolean, expiresAt?: string | null, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null, refreshToken?: { __typename?: 'OAuthRefreshToken', id: string, rowId: number, isRevoked: boolean, expiresAt?: string | null } | null } | null };

export type OAuthDeleteAccessTokenByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthDeleteAccessTokenByIdMutation = { __typename?: 'Mutation', oAuthDeleteAccessTokenById?: { __typename?: 'OAuthAccessToken', rowId: number, clientId: string, accountId?: string | null, name?: string | null, isRevoked: boolean, expiresAt?: string | null, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null, refreshToken?: { __typename?: 'OAuthRefreshToken', id: string, rowId: number, isRevoked: boolean, expiresAt?: string | null } | null } | null };

export type OAuthApplicationFieldsFragment = { __typename?: 'OAuthApplication', rowId: number, code: string, name: string, isMaster: boolean, createdAt?: string | null, updatedAt?: string | null, clients?: Array<{ __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null> | null };

export type OAuthPaginateApplicationsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthPaginateApplicationsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type OAuthGetApplicationsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthGetApplicationsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'OAuthApplication', id: string, rowId: number, code: string, name: string, isMaster: boolean, createdAt?: string | null, updatedAt?: string | null, clients?: Array<{ __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null> | null } | null> };

export type OAuthFindApplicationByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthFindApplicationByIdQuery = { __typename?: 'Query', object?: { __typename?: 'OAuthApplication', id: string, rowId: number, code: string, name: string, isMaster: boolean, createdAt?: string | null, updatedAt?: string | null, clients?: Array<{ __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null> | null } | null };

export type OAuthFindApplicationQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthFindApplicationQuery = { __typename?: 'Query', object?: { __typename?: 'OAuthApplication', id: string, rowId: number, code: string, name: string, isMaster: boolean, createdAt?: string | null, updatedAt?: string | null, clients?: Array<{ __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null> | null } | null };

export type OAuthCreateApplicationMutationVariables = Exact<{
  payload: OAuthCreateApplicationInput;
}>;


export type OAuthCreateApplicationMutation = { __typename?: 'Mutation', oAuthCreateApplication?: { __typename?: 'OAuthApplication', rowId: number, code: string, name: string, isMaster: boolean, createdAt?: string | null, updatedAt?: string | null, clients?: Array<{ __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null> | null } | null };

export type OAuthUpdateApplicationByIdMutationVariables = Exact<{
  payload: OAuthUpdateApplicationByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthUpdateApplicationByIdMutation = { __typename?: 'Mutation', oAuthUpdateApplicationById?: { __typename?: 'OAuthApplication', rowId: number, code: string, name: string, isMaster: boolean, createdAt?: string | null, updatedAt?: string | null, clients?: Array<{ __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null> | null } | null };

export type OAuthDeleteApplicationByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthDeleteApplicationByIdMutation = { __typename?: 'Mutation', oAuthDeleteApplicationById?: { __typename?: 'OAuthApplication', rowId: number, code: string, name: string, isMaster: boolean, createdAt?: string | null, updatedAt?: string | null, clients?: Array<{ __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null> | null } | null };

export type OAuthAuthorizationCodeFieldsFragment = { __typename?: 'OAuthAuthorizationCode', rowId: number, code: string, clientId: string, accountId: string, redirectUri: string, scopes?: any | null, codeChallenge?: string | null, codeChallengeMethod?: string | null, expiresAt: string, isUsed: boolean, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null };

export type OAuthPaginateAuthorizationCodesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthPaginateAuthorizationCodesQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type OAuthGetAuthorizationCodesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthGetAuthorizationCodesQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'OAuthAuthorizationCode', id: string, rowId: number, code: string, clientId: string, accountId: string, redirectUri: string, scopes?: any | null, codeChallenge?: string | null, codeChallengeMethod?: string | null, expiresAt: string, isUsed: boolean, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null } | null> };

export type OAuthFindAuthorizationCodeByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthFindAuthorizationCodeByIdQuery = { __typename?: 'Query', object?: { __typename?: 'OAuthAuthorizationCode', id: string, rowId: number, code: string, clientId: string, accountId: string, redirectUri: string, scopes?: any | null, codeChallenge?: string | null, codeChallengeMethod?: string | null, expiresAt: string, isUsed: boolean, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null } | null };

export type OAuthFindAuthorizationCodeQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthFindAuthorizationCodeQuery = { __typename?: 'Query', object?: { __typename?: 'OAuthAuthorizationCode', id: string, rowId: number, code: string, clientId: string, accountId: string, redirectUri: string, scopes?: any | null, codeChallenge?: string | null, codeChallengeMethod?: string | null, expiresAt: string, isUsed: boolean, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null } | null };

export type OAuthCreateAuthorizationCodeMutationVariables = Exact<{
  payload: OAuthCreateAuthorizationCodeInput;
}>;


export type OAuthCreateAuthorizationCodeMutation = { __typename?: 'Mutation', oAuthCreateAuthorizationCode?: { __typename?: 'OAuthAuthorizationCode', rowId: number, code: string, clientId: string, accountId: string, redirectUri: string, scopes?: any | null, codeChallenge?: string | null, codeChallengeMethod?: string | null, expiresAt: string, isUsed: boolean, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null } | null };

export type OAuthUpdateAuthorizationCodeByIdMutationVariables = Exact<{
  payload: OAuthUpdateAuthorizationCodeByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthUpdateAuthorizationCodeByIdMutation = { __typename?: 'Mutation', oAuthUpdateAuthorizationCodeById?: { __typename?: 'OAuthAuthorizationCode', rowId: number, code: string, clientId: string, accountId: string, redirectUri: string, scopes?: any | null, codeChallenge?: string | null, codeChallengeMethod?: string | null, expiresAt: string, isUsed: boolean, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null } | null };

export type OAuthDeleteAuthorizationCodeByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthDeleteAuthorizationCodeByIdMutation = { __typename?: 'Mutation', oAuthDeleteAuthorizationCodeById?: { __typename?: 'OAuthAuthorizationCode', rowId: number, code: string, clientId: string, accountId: string, redirectUri: string, scopes?: any | null, codeChallenge?: string | null, codeChallengeMethod?: string | null, expiresAt: string, isUsed: boolean, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null } | null };

export type OAuthDeleteAuthorizationCodesMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthDeleteAuthorizationCodesMutation = { __typename?: 'Mutation', oAuthDeleteAuthorizationCodes: Array<{ __typename?: 'OAuthAuthorizationCode', rowId: number, code: string, clientId: string, accountId: string, redirectUri: string, scopes?: any | null, codeChallenge?: string | null, codeChallengeMethod?: string | null, expiresAt: string, isUsed: boolean, createdAt?: string | null, updatedAt?: string | null, client?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean } | null } | null> };

export type OAuthClientFieldsFragment = { __typename?: 'OAuthClient', rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null, applications?: Array<{ __typename?: 'OAuthApplication', id: string, rowId: number, code: string, name: string, isMaster: boolean } | null> | null };

export type OAuthPaginateClientsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthPaginateClientsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type OAuthGetClientsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthGetClientsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null, applications?: Array<{ __typename?: 'OAuthApplication', id: string, rowId: number, code: string, name: string, isMaster: boolean } | null> | null } | null> };

export type OAuthFindClientByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthFindClientByIdQuery = { __typename?: 'Query', object?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null, applications?: Array<{ __typename?: 'OAuthApplication', id: string, rowId: number, code: string, name: string, isMaster: boolean } | null> | null } | null };

export type OAuthFindClientQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthFindClientQuery = { __typename?: 'Query', object?: { __typename?: 'OAuthClient', id: string, rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null, applications?: Array<{ __typename?: 'OAuthApplication', id: string, rowId: number, code: string, name: string, isMaster: boolean } | null> | null } | null };

export type OAuthCreateClientMutationVariables = Exact<{
  payload: OAuthCreateClientInput;
}>;


export type OAuthCreateClientMutation = { __typename?: 'Mutation', oAuthCreateClient?: { __typename?: 'OAuthClient', rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null, applications?: Array<{ __typename?: 'OAuthApplication', id: string, rowId: number, code: string, name: string, isMaster: boolean } | null> | null } | null };

export type OAuthUpdateClientByIdMutationVariables = Exact<{
  payload: OAuthUpdateClientByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthUpdateClientByIdMutation = { __typename?: 'Mutation', oAuthUpdateClientById?: { __typename?: 'OAuthClient', rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null, applications?: Array<{ __typename?: 'OAuthApplication', id: string, rowId: number, code: string, name: string, isMaster: boolean } | null> | null } | null };

export type OAuthDeleteClientByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthDeleteClientByIdMutation = { __typename?: 'Mutation', oAuthDeleteClientById?: { __typename?: 'OAuthClient', rowId: number, grantType: OAuthClientGrantTypeEnum, scopeOptions?: Array<string> | null, name: string, isMaster: boolean, authUrl?: string | null, redirect?: string | null, accessTokenLifetimeSeconds?: number | null, refreshTokenLifetimeSeconds?: number | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null, applications?: Array<{ __typename?: 'OAuthApplication', id: string, rowId: number, code: string, name: string, isMaster: boolean } | null> | null } | null };

export type OAuthRefreshTokenFieldsFragment = { __typename?: 'OAuthRefreshToken', rowId: number, accessTokenId: string, isRevoked: boolean, expiresAt?: string | null, createdAt?: string | null, updatedAt?: string | null, accessToken?: { __typename?: 'OAuthAccessToken', id: string, rowId: number, accountId?: string | null, name?: string | null, isRevoked: boolean, expiresAt?: string | null } | null };

export type OAuthPaginateRefreshTokensQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthPaginateRefreshTokensQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type OAuthGetRefreshTokensQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthGetRefreshTokensQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'OAuthRefreshToken', id: string, rowId: number, accessTokenId: string, isRevoked: boolean, expiresAt?: string | null, createdAt?: string | null, updatedAt?: string | null, accessToken?: { __typename?: 'OAuthAccessToken', id: string, rowId: number, accountId?: string | null, name?: string | null, isRevoked: boolean, expiresAt?: string | null } | null } | null> };

export type OAuthFindRefreshTokenByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthFindRefreshTokenByIdQuery = { __typename?: 'Query', object?: { __typename?: 'OAuthRefreshToken', id: string, rowId: number, accessTokenId: string, isRevoked: boolean, expiresAt?: string | null, createdAt?: string | null, updatedAt?: string | null, accessToken?: { __typename?: 'OAuthAccessToken', id: string, rowId: number, accountId?: string | null, name?: string | null, isRevoked: boolean, expiresAt?: string | null } | null } | null };

export type OAuthFindRefreshTokenQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthFindRefreshTokenQuery = { __typename?: 'Query', object?: { __typename?: 'OAuthRefreshToken', id: string, rowId: number, accessTokenId: string, isRevoked: boolean, expiresAt?: string | null, createdAt?: string | null, updatedAt?: string | null, accessToken?: { __typename?: 'OAuthAccessToken', id: string, rowId: number, accountId?: string | null, name?: string | null, isRevoked: boolean, expiresAt?: string | null } | null } | null };

export type OAuthDeleteRefreshTokenByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthDeleteRefreshTokenByIdMutation = { __typename?: 'Mutation', oAuthDeleteRefreshTokenById?: { __typename?: 'OAuthRefreshToken', rowId: number, accessTokenId: string, isRevoked: boolean, expiresAt?: string | null, createdAt?: string | null, updatedAt?: string | null, accessToken?: { __typename?: 'OAuthAccessToken', id: string, rowId: number, accountId?: string | null, name?: string | null, isRevoked: boolean, expiresAt?: string | null } | null } | null };

export type OAuthScopeFieldsFragment = { __typename?: 'OAuthScope', rowId: number, code: string, name: string, roleIds?: Array<string> | null, createdAt?: string | null, updatedAt?: string | null };

export type OAuthPaginateScopesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthPaginateScopesQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type OAuthGetScopesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthGetScopesQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'OAuthScope', id: string, rowId: number, code: string, name: string, roleIds?: Array<string> | null, createdAt?: string | null, updatedAt?: string | null } | null> };

export type OAuthFindScopeByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthFindScopeByIdQuery = { __typename?: 'Query', object?: { __typename?: 'OAuthScope', id: string, rowId: number, code: string, name: string, roleIds?: Array<string> | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type OAuthFindScopeQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthFindScopeQuery = { __typename?: 'Query', object?: { __typename?: 'OAuthScope', id: string, rowId: number, code: string, name: string, roleIds?: Array<string> | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type OAuthCreateScopeMutationVariables = Exact<{
  payload: OAuthCreateScopeInput;
}>;


export type OAuthCreateScopeMutation = { __typename?: 'Mutation', oAuthCreateScope?: { __typename?: 'OAuthScope', rowId: number, code: string, name: string, roleIds?: Array<string> | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type OAuthUpdateScopeByIdMutationVariables = Exact<{
  payload: OAuthUpdateScopeByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthUpdateScopeByIdMutation = { __typename?: 'Mutation', oAuthUpdateScopeById?: { __typename?: 'OAuthScope', rowId: number, code: string, name: string, roleIds?: Array<string> | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type OAuthDeleteScopeByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthDeleteScopeByIdMutation = { __typename?: 'Mutation', oAuthDeleteScopeById?: { __typename?: 'OAuthScope', rowId: number, code: string, name: string, roleIds?: Array<string> | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type OAuthCountAccessTokensQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthCountAccessTokensQuery = { __typename?: 'Query', count?: number | null };

export type OAuthGetClientGrantTypesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthGetClientGrantTypesQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'OAuthClient', id: string, grantType: OAuthClientGrantTypeEnum } | null> };

export type OAuthGetRecentAccessTokensQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type OAuthGetRecentAccessTokensQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'OAuthAccessToken', id: string, rowId: number, isRevoked: boolean, expiresAt?: string | null, createdAt?: string | null } | null> };

export type ProductionPlanningEquipmentFormatFieldsFragment = { __typename?: 'ProductionPlanningEquipmentFormat', rowId: number, name: string, equipmentId: string, createdAt?: string | null, updatedAt?: string | null, equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null };

export type ProductionPlanningPaginateEquipmentFormatsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningPaginateEquipmentFormatsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type ProductionPlanningGetEquipmentFormatsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningGetEquipmentFormatsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'ProductionPlanningEquipmentFormat', id: string, rowId: number, name: string, equipmentId: string, createdAt?: string | null, updatedAt?: string | null, equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null } | null> };

export type ProductionPlanningFindEquipmentFormatByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFindEquipmentFormatByIdQuery = { __typename?: 'Query', object?: { __typename?: 'ProductionPlanningEquipmentFormat', id: string, rowId: number, name: string, equipmentId: string, createdAt?: string | null, updatedAt?: string | null, equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null } | null };

export type ProductionPlanningFindEquipmentFormatQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFindEquipmentFormatQuery = { __typename?: 'Query', object?: { __typename?: 'ProductionPlanningEquipmentFormat', id: string, rowId: number, name: string, equipmentId: string, createdAt?: string | null, updatedAt?: string | null, equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null } | null };

export type ProductionPlanningCreateEquipmentFormatMutationVariables = Exact<{
  payload: ProductionPlanningCreateEquipmentFormatInput;
}>;


export type ProductionPlanningCreateEquipmentFormatMutation = { __typename?: 'Mutation', productionPlanningCreateEquipmentFormat?: { __typename?: 'ProductionPlanningEquipmentFormat', rowId: number, name: string, equipmentId: string, createdAt?: string | null, updatedAt?: string | null, equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null } | null };

export type ProductionPlanningUpdateEquipmentFormatByIdMutationVariables = Exact<{
  payload: ProductionPlanningUpdateEquipmentFormatByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningUpdateEquipmentFormatByIdMutation = { __typename?: 'Mutation', productionPlanningUpdateEquipmentFormatById?: { __typename?: 'ProductionPlanningEquipmentFormat', rowId: number, name: string, equipmentId: string, createdAt?: string | null, updatedAt?: string | null, equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null } | null };

export type ProductionPlanningDeleteEquipmentFormatByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningDeleteEquipmentFormatByIdMutation = { __typename?: 'Mutation', productionPlanningDeleteEquipmentFormatById?: { __typename?: 'ProductionPlanningEquipmentFormat', rowId: number, name: string, equipmentId: string, createdAt?: string | null, updatedAt?: string | null, equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null } | null };

export type ProductionPlanningEquipmentProcessFieldsFragment = { __typename?: 'ProductionPlanningEquipmentProcess', equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null, process?: { __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null };

export type ProductionPlanningPaginateEquipmentsProcessesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningPaginateEquipmentsProcessesQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type ProductionPlanningGetEquipmentsProcessesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningGetEquipmentsProcessesQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'ProductionPlanningEquipmentProcess', equipmentId: string, processId: string, equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null, process?: { __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null } | null> };

export type ProductionPlanningFindEquipmentProcessByIdQueryVariables = Exact<{
  equipmentId?: InputMaybe<Scalars['ID']['input']>;
  processId?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFindEquipmentProcessByIdQuery = { __typename?: 'Query', object?: { __typename?: 'ProductionPlanningEquipmentProcess', equipmentId: string, processId: string, equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null, process?: { __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null } | null };

export type ProductionPlanningFindEquipmentProcessQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFindEquipmentProcessQuery = { __typename?: 'Query', object?: { __typename?: 'ProductionPlanningEquipmentProcess', equipmentId: string, processId: string, equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null, process?: { __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null } | null };

export type ProductionPlanningCreateEquipmentProcessMutationVariables = Exact<{
  payload: ProductionPlanningCreateEquipmentProcessInput;
}>;


export type ProductionPlanningCreateEquipmentProcessMutation = { __typename?: 'Mutation', productionPlanningCreateEquipmentProcess?: { __typename?: 'ProductionPlanningEquipmentProcess', equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null, process?: { __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null } | null };

export type ProductionPlanningCreateEquipmentsProcessesMutationVariables = Exact<{
  payload: Array<InputMaybe<ProductionPlanningCreateEquipmentProcessInput>> | InputMaybe<ProductionPlanningCreateEquipmentProcessInput>;
}>;


export type ProductionPlanningCreateEquipmentsProcessesMutation = { __typename?: 'Mutation', productionPlanningCreateEquipmentsProcesses: boolean };

export type ProductionPlanningUpdateEquipmentProcessByIdMutationVariables = Exact<{
  payload: ProductionPlanningUpdateEquipmentProcessByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningUpdateEquipmentProcessByIdMutation = { __typename?: 'Mutation', productionPlanningUpdateEquipmentProcessById?: { __typename?: 'ProductionPlanningEquipmentProcess', equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null, process?: { __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null } | null };

export type ProductionPlanningDeleteEquipmentProcessByIdMutationVariables = Exact<{
  equipmentId: Scalars['ID']['input'];
  processId: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningDeleteEquipmentProcessByIdMutation = { __typename?: 'Mutation', productionPlanningDeleteEquipmentProcessById?: { __typename?: 'ProductionPlanningEquipmentProcess', equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null, process?: { __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null } | null };

export type ProductionPlanningDeleteEquipmentsProcessesMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningDeleteEquipmentsProcessesMutation = { __typename?: 'Mutation', productionPlanningDeleteEquipmentsProcesses: Array<{ __typename?: 'ProductionPlanningEquipmentProcess', equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null, process?: { __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null } | null> };

export type ProductionPlanningEquipmentFieldsFragment = { __typename?: 'ProductionPlanningEquipment', rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum, productionCenterId: string, roomId?: string | null, createdAt?: string | null, updatedAt?: string | null, processes?: Array<{ __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null> | null, productionCenter?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string } | null, room?: { __typename?: 'ProductionPlanningRoom', id: string, rowId: number, name: string } | null, equipmentFormats?: Array<{ __typename?: 'ProductionPlanningEquipmentFormat', id: string, rowId: number, name: string } | null> | null };

export type ProductionPlanningPaginateEquipmentsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningPaginateEquipmentsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type ProductionPlanningGetEquipmentsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningGetEquipmentsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum, productionCenterId: string, roomId?: string | null, createdAt?: string | null, updatedAt?: string | null, processes?: Array<{ __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null> | null, productionCenter?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string } | null, room?: { __typename?: 'ProductionPlanningRoom', id: string, rowId: number, name: string } | null, equipmentFormats?: Array<{ __typename?: 'ProductionPlanningEquipmentFormat', id: string, rowId: number, name: string } | null> | null } | null> };

export type ProductionPlanningFindEquipmentByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFindEquipmentByIdQuery = { __typename?: 'Query', object?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum, productionCenterId: string, roomId?: string | null, createdAt?: string | null, updatedAt?: string | null, processes?: Array<{ __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null> | null, productionCenter?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string } | null, room?: { __typename?: 'ProductionPlanningRoom', id: string, rowId: number, name: string } | null, equipmentFormats?: Array<{ __typename?: 'ProductionPlanningEquipmentFormat', id: string, rowId: number, name: string } | null> | null } | null };

export type ProductionPlanningFindEquipmentQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFindEquipmentQuery = { __typename?: 'Query', object?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum, productionCenterId: string, roomId?: string | null, createdAt?: string | null, updatedAt?: string | null, processes?: Array<{ __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null> | null, productionCenter?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string } | null, room?: { __typename?: 'ProductionPlanningRoom', id: string, rowId: number, name: string } | null, equipmentFormats?: Array<{ __typename?: 'ProductionPlanningEquipmentFormat', id: string, rowId: number, name: string } | null> | null } | null };

export type ProductionPlanningCreateEquipmentMutationVariables = Exact<{
  payload: ProductionPlanningCreateEquipmentInput;
}>;


export type ProductionPlanningCreateEquipmentMutation = { __typename?: 'Mutation', productionPlanningCreateEquipment?: { __typename?: 'ProductionPlanningEquipment', rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum, productionCenterId: string, roomId?: string | null, createdAt?: string | null, updatedAt?: string | null, processes?: Array<{ __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null> | null, productionCenter?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string } | null, room?: { __typename?: 'ProductionPlanningRoom', id: string, rowId: number, name: string } | null, equipmentFormats?: Array<{ __typename?: 'ProductionPlanningEquipmentFormat', id: string, rowId: number, name: string } | null> | null } | null };

export type ProductionPlanningUpdateEquipmentByIdMutationVariables = Exact<{
  payload: ProductionPlanningUpdateEquipmentByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningUpdateEquipmentByIdMutation = { __typename?: 'Mutation', productionPlanningUpdateEquipmentById?: { __typename?: 'ProductionPlanningEquipment', rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum, productionCenterId: string, roomId?: string | null, createdAt?: string | null, updatedAt?: string | null, processes?: Array<{ __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null> | null, productionCenter?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string } | null, room?: { __typename?: 'ProductionPlanningRoom', id: string, rowId: number, name: string } | null, equipmentFormats?: Array<{ __typename?: 'ProductionPlanningEquipmentFormat', id: string, rowId: number, name: string } | null> | null } | null };

export type ProductionPlanningDeleteEquipmentByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningDeleteEquipmentByIdMutation = { __typename?: 'Mutation', productionPlanningDeleteEquipmentById?: { __typename?: 'ProductionPlanningEquipment', rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum, productionCenterId: string, roomId?: string | null, createdAt?: string | null, updatedAt?: string | null, processes?: Array<{ __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null> | null, productionCenter?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string } | null, room?: { __typename?: 'ProductionPlanningRoom', id: string, rowId: number, name: string } | null, equipmentFormats?: Array<{ __typename?: 'ProductionPlanningEquipmentFormat', id: string, rowId: number, name: string } | null> | null } | null };

export type ProductionPlanningIssueTypeFieldsFragment = { __typename?: 'ProductionPlanningIssueType', rowId: number, name: string, createdAt?: string | null, updatedAt?: string | null };

export type ProductionPlanningPaginateIssueTypesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningPaginateIssueTypesQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type ProductionPlanningGetIssueTypesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningGetIssueTypesQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'ProductionPlanningIssueType', id: string, rowId: number, name: string, createdAt?: string | null, updatedAt?: string | null } | null> };

export type ProductionPlanningFindIssueTypeByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFindIssueTypeByIdQuery = { __typename?: 'Query', object?: { __typename?: 'ProductionPlanningIssueType', id: string, rowId: number, name: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type ProductionPlanningFindIssueTypeQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFindIssueTypeQuery = { __typename?: 'Query', object?: { __typename?: 'ProductionPlanningIssueType', id: string, rowId: number, name: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type ProductionPlanningCreateIssueTypeMutationVariables = Exact<{
  payload: ProductionPlanningCreateIssueTypeInput;
}>;


export type ProductionPlanningCreateIssueTypeMutation = { __typename?: 'Mutation', productionPlanningCreateIssueType?: { __typename?: 'ProductionPlanningIssueType', rowId: number, name: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type ProductionPlanningUpdateIssueTypeByIdMutationVariables = Exact<{
  payload: ProductionPlanningUpdateIssueTypeByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningUpdateIssueTypeByIdMutation = { __typename?: 'Mutation', productionPlanningUpdateIssueTypeById?: { __typename?: 'ProductionPlanningIssueType', rowId: number, name: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type ProductionPlanningDeleteIssueTypeByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningDeleteIssueTypeByIdMutation = { __typename?: 'Mutation', productionPlanningDeleteIssueTypeById?: { __typename?: 'ProductionPlanningIssueType', rowId: number, name: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type ProductionPlanningGetPositionsForPlannerQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningGetPositionsForPlannerQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'ProductionPlanningProductionOrderPosition', id: string, code?: string | null, status: ProductionPlanningProductionOrderPositionStatusEnum, batch?: string | null, totalWeight?: number | null, totalProcessedWeight?: number | null, productionOrderHeaderId: string, accounts?: Array<{ __typename?: 'IamAccount', id: string, username: string, email?: string | null, user?: { __typename?: 'IamUser', name: string, surname?: string | null } | null } | null> | null, productionOrderHeader?: { __typename?: 'ProductionPlanningProductionOrderHeader', id: string, productionCenterId: string, totalEstimatedWeight?: number | null, totalProcessedWeight?: number | null, estimatedEndDate?: string | null, productionCenter?: { __typename?: 'ProductionPlanningProductionCenter', id: string, name: string } | null, product?: { __typename?: 'ProductionPlanningProduct', id: string, name: string, reference: string } | null } | null } | null> };

export type ProductionPlanningGetOperatorAccountsForPlannerQueryVariables = Exact<{ [key: string]: never; }>;


export type ProductionPlanningGetOperatorAccountsForPlannerQuery = { __typename?: 'Query', productionPlanningGetOperatorAccountsProductionOrderPosition: Array<{ __typename?: 'ProductionPlanningOperatorAccount', id: string, username: string, email?: string | null, name?: string | null, surname?: string | null } | null> };

export type ProductionPlanningProcessFieldsFragment = { __typename?: 'ProductionPlanningProcess', rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean, createdAt?: string | null, updatedAt?: string | null };

export type ProductionPlanningPaginateProcessesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningPaginateProcessesQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type ProductionPlanningGetProcessesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningGetProcessesQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean, createdAt?: string | null, updatedAt?: string | null } | null> };

export type ProductionPlanningFindProcessByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFindProcessByIdQuery = { __typename?: 'Query', object?: { __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type ProductionPlanningFindProcessQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFindProcessQuery = { __typename?: 'Query', object?: { __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type ProductionPlanningCreateProcessMutationVariables = Exact<{
  payload: ProductionPlanningCreateProcessInput;
}>;


export type ProductionPlanningCreateProcessMutation = { __typename?: 'Mutation', productionPlanningCreateProcess?: { __typename?: 'ProductionPlanningProcess', rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type ProductionPlanningCreateProcessesMutationVariables = Exact<{
  payload: Array<InputMaybe<ProductionPlanningCreateProcessInput>> | InputMaybe<ProductionPlanningCreateProcessInput>;
}>;


export type ProductionPlanningCreateProcessesMutation = { __typename?: 'Mutation', productionPlanningCreateProcesses: boolean };

export type ProductionPlanningUpdateProcessByIdMutationVariables = Exact<{
  payload: ProductionPlanningUpdateProcessByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningUpdateProcessByIdMutation = { __typename?: 'Mutation', productionPlanningUpdateProcessById?: { __typename?: 'ProductionPlanningProcess', rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type ProductionPlanningDeleteProcessByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningDeleteProcessByIdMutation = { __typename?: 'Mutation', productionPlanningDeleteProcessById?: { __typename?: 'ProductionPlanningProcess', rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type ProductionPlanningProductFieldsFragment = { __typename?: 'ProductionPlanningProduct', rowId: number, name: string, reference: string, createdAt?: string | null, updatedAt?: string | null };

export type ProductionPlanningPaginateProductsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningPaginateProductsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type ProductionPlanningGetProductsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningGetProductsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'ProductionPlanningProduct', id: string, rowId: number, name: string, reference: string, createdAt?: string | null, updatedAt?: string | null } | null> };

export type ProductionPlanningFindProductByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFindProductByIdQuery = { __typename?: 'Query', object?: { __typename?: 'ProductionPlanningProduct', id: string, rowId: number, name: string, reference: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type ProductionPlanningFindProductQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFindProductQuery = { __typename?: 'Query', object?: { __typename?: 'ProductionPlanningProduct', id: string, rowId: number, name: string, reference: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type ProductionPlanningCreateProductMutationVariables = Exact<{
  payload: ProductionPlanningCreateProductInput;
}>;


export type ProductionPlanningCreateProductMutation = { __typename?: 'Mutation', productionPlanningCreateProduct?: { __typename?: 'ProductionPlanningProduct', rowId: number, name: string, reference: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type ProductionPlanningUpdateProductByIdMutationVariables = Exact<{
  payload: ProductionPlanningUpdateProductByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningUpdateProductByIdMutation = { __typename?: 'Mutation', productionPlanningUpdateProductById?: { __typename?: 'ProductionPlanningProduct', rowId: number, name: string, reference: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type ProductionPlanningDeleteProductByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningDeleteProductByIdMutation = { __typename?: 'Mutation', productionPlanningDeleteProductById?: { __typename?: 'ProductionPlanningProduct', rowId: number, name: string, reference: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type ProductionPlanningProductionCenterFieldsFragment = { __typename?: 'ProductionPlanningProductionCenter', rowId: number, name: string, createdAt?: string | null, updatedAt?: string | null };

export type ProductionPlanningPaginateProductionCentersQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningPaginateProductionCentersQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type ProductionPlanningGetProductionCentersQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningGetProductionCentersQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string, createdAt?: string | null, updatedAt?: string | null } | null> };

export type ProductionPlanningFindProductionCenterByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFindProductionCenterByIdQuery = { __typename?: 'Query', object?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type ProductionPlanningFindProductionCenterQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFindProductionCenterQuery = { __typename?: 'Query', object?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type ProductionPlanningCreateProductionCenterMutationVariables = Exact<{
  payload: ProductionPlanningCreateProductionCenterInput;
}>;


export type ProductionPlanningCreateProductionCenterMutation = { __typename?: 'Mutation', productionPlanningCreateProductionCenter?: { __typename?: 'ProductionPlanningProductionCenter', rowId: number, name: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type ProductionPlanningUpdateProductionCenterByIdMutationVariables = Exact<{
  payload: ProductionPlanningUpdateProductionCenterByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningUpdateProductionCenterByIdMutation = { __typename?: 'Mutation', productionPlanningUpdateProductionCenterById?: { __typename?: 'ProductionPlanningProductionCenter', rowId: number, name: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type ProductionPlanningDeleteProductionCenterByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningDeleteProductionCenterByIdMutation = { __typename?: 'Mutation', productionPlanningDeleteProductionCenterById?: { __typename?: 'ProductionPlanningProductionCenter', rowId: number, name: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type ProductionPlanningProductionOrderHeaderFieldsFragment = { __typename?: 'ProductionPlanningProductionOrderHeader', rowId: number, productionCenterId: string, code?: string | null, status: ProductionPlanningProductionOrderHeaderStatusEnum, productId: string, estimatedStartDate?: string | null, estimatedEndDate?: string | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null, createdAt?: string | null, updatedAt?: string | null, productionCenter?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string } | null, product?: { __typename?: 'ProductionPlanningProduct', id: string, rowId: number, name: string, reference: string } | null };

export type ProductionPlanningPaginateProductionOrderHeadersQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningPaginateProductionOrderHeadersQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type ProductionPlanningGetProductionOrderHeadersQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningGetProductionOrderHeadersQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'ProductionPlanningProductionOrderHeader', id: string, rowId: number, productionCenterId: string, code?: string | null, status: ProductionPlanningProductionOrderHeaderStatusEnum, productId: string, estimatedStartDate?: string | null, estimatedEndDate?: string | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null, createdAt?: string | null, updatedAt?: string | null, productionCenter?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string } | null, product?: { __typename?: 'ProductionPlanningProduct', id: string, rowId: number, name: string, reference: string } | null } | null> };

export type ProductionPlanningFindProductionOrderHeaderByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFindProductionOrderHeaderByIdQuery = { __typename?: 'Query', object?: { __typename?: 'ProductionPlanningProductionOrderHeader', id: string, rowId: number, productionCenterId: string, code?: string | null, status: ProductionPlanningProductionOrderHeaderStatusEnum, productId: string, estimatedStartDate?: string | null, estimatedEndDate?: string | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null, createdAt?: string | null, updatedAt?: string | null, productionCenter?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string } | null, product?: { __typename?: 'ProductionPlanningProduct', id: string, rowId: number, name: string, reference: string } | null } | null };

export type ProductionPlanningFindProductionOrderHeaderQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFindProductionOrderHeaderQuery = { __typename?: 'Query', object?: { __typename?: 'ProductionPlanningProductionOrderHeader', id: string, rowId: number, productionCenterId: string, code?: string | null, status: ProductionPlanningProductionOrderHeaderStatusEnum, productId: string, estimatedStartDate?: string | null, estimatedEndDate?: string | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null, createdAt?: string | null, updatedAt?: string | null, productionCenter?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string } | null, product?: { __typename?: 'ProductionPlanningProduct', id: string, rowId: number, name: string, reference: string } | null } | null };

export type ProductionPlanningCreateProductionOrderHeaderMutationVariables = Exact<{
  payload: ProductionPlanningCreateProductionOrderHeaderInput;
}>;


export type ProductionPlanningCreateProductionOrderHeaderMutation = { __typename?: 'Mutation', productionPlanningCreateProductionOrderHeader?: { __typename?: 'ProductionPlanningProductionOrderHeader', rowId: number, productionCenterId: string, code?: string | null, status: ProductionPlanningProductionOrderHeaderStatusEnum, productId: string, estimatedStartDate?: string | null, estimatedEndDate?: string | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null, createdAt?: string | null, updatedAt?: string | null, productionCenter?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string } | null, product?: { __typename?: 'ProductionPlanningProduct', id: string, rowId: number, name: string, reference: string } | null } | null };

export type ProductionPlanningUpdateProductionOrderHeaderByIdMutationVariables = Exact<{
  payload: ProductionPlanningUpdateProductionOrderHeaderByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningUpdateProductionOrderHeaderByIdMutation = { __typename?: 'Mutation', productionPlanningUpdateProductionOrderHeaderById?: { __typename?: 'ProductionPlanningProductionOrderHeader', rowId: number, productionCenterId: string, code?: string | null, status: ProductionPlanningProductionOrderHeaderStatusEnum, productId: string, estimatedStartDate?: string | null, estimatedEndDate?: string | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null, createdAt?: string | null, updatedAt?: string | null, productionCenter?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string } | null, product?: { __typename?: 'ProductionPlanningProduct', id: string, rowId: number, name: string, reference: string } | null } | null };

export type ProductionPlanningDeleteProductionOrderHeaderByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningDeleteProductionOrderHeaderByIdMutation = { __typename?: 'Mutation', productionPlanningDeleteProductionOrderHeaderById?: { __typename?: 'ProductionPlanningProductionOrderHeader', rowId: number, productionCenterId: string, code?: string | null, status: ProductionPlanningProductionOrderHeaderStatusEnum, productId: string, estimatedStartDate?: string | null, estimatedEndDate?: string | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null, createdAt?: string | null, updatedAt?: string | null, productionCenter?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string } | null, product?: { __typename?: 'ProductionPlanningProduct', id: string, rowId: number, name: string, reference: string } | null } | null };

export type ProductionPlanningProvisionProductionOrderHeaderMutationVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type ProductionPlanningProvisionProductionOrderHeaderMutation = { __typename?: 'Mutation', productionPlanningProvisionProductionOrderHeader: boolean };

export type ProductionPlanningProductionOrderPositionEventFieldsFragment = { __typename?: 'ProductionPlanningProductionOrderPositionEvent', rowId: number, productionOrderPositionId: string, accountId?: string | null, status: ProductionPlanningProductionOrderPositionEventStatusEnum, processId: string, roomId?: string | null, equipmentId?: string | null, startAt?: string | null, endAt?: string | null, typeStop: ProductionPlanningProductionOrderPositionEventTypeStopEnum, issueTypeId?: string | null, totalDuration?: number | null, observations?: string | null, totalWeight?: number | null, createdAt?: string | null, updatedAt?: string | null, productionOrderPosition?: { __typename?: 'ProductionPlanningProductionOrderPosition', id: string, rowId: number, status: ProductionPlanningProductionOrderPositionStatusEnum, code?: string | null, batch?: string | null, roomIds?: Array<string> | null, equipments?: any | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null, process?: { __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null, room?: { __typename?: 'ProductionPlanningRoom', id: string, rowId: number, name: string } | null, equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null, issueType?: { __typename?: 'ProductionPlanningIssueType', id: string, rowId: number, name: string } | null };

export type ProductionPlanningPaginateProductionOrderPositionEventsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningPaginateProductionOrderPositionEventsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type ProductionPlanningGetProductionOrderPositionEventsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningGetProductionOrderPositionEventsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'ProductionPlanningProductionOrderPositionEvent', id: string, rowId: number, productionOrderPositionId: string, accountId?: string | null, status: ProductionPlanningProductionOrderPositionEventStatusEnum, processId: string, roomId?: string | null, equipmentId?: string | null, startAt?: string | null, endAt?: string | null, typeStop: ProductionPlanningProductionOrderPositionEventTypeStopEnum, issueTypeId?: string | null, totalDuration?: number | null, observations?: string | null, totalWeight?: number | null, createdAt?: string | null, updatedAt?: string | null, productionOrderPosition?: { __typename?: 'ProductionPlanningProductionOrderPosition', id: string, rowId: number, status: ProductionPlanningProductionOrderPositionStatusEnum, code?: string | null, batch?: string | null, roomIds?: Array<string> | null, equipments?: any | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null, process?: { __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null, room?: { __typename?: 'ProductionPlanningRoom', id: string, rowId: number, name: string } | null, equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null, issueType?: { __typename?: 'ProductionPlanningIssueType', id: string, rowId: number, name: string } | null } | null> };

export type ProductionPlanningFindProductionOrderPositionEventByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFindProductionOrderPositionEventByIdQuery = { __typename?: 'Query', object?: { __typename?: 'ProductionPlanningProductionOrderPositionEvent', id: string, rowId: number, productionOrderPositionId: string, accountId?: string | null, status: ProductionPlanningProductionOrderPositionEventStatusEnum, processId: string, roomId?: string | null, equipmentId?: string | null, startAt?: string | null, endAt?: string | null, typeStop: ProductionPlanningProductionOrderPositionEventTypeStopEnum, issueTypeId?: string | null, totalDuration?: number | null, observations?: string | null, totalWeight?: number | null, createdAt?: string | null, updatedAt?: string | null, productionOrderPosition?: { __typename?: 'ProductionPlanningProductionOrderPosition', id: string, rowId: number, status: ProductionPlanningProductionOrderPositionStatusEnum, code?: string | null, batch?: string | null, roomIds?: Array<string> | null, equipments?: any | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null, process?: { __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null, room?: { __typename?: 'ProductionPlanningRoom', id: string, rowId: number, name: string } | null, equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null, issueType?: { __typename?: 'ProductionPlanningIssueType', id: string, rowId: number, name: string } | null } | null };

export type ProductionPlanningFindProductionOrderPositionEventQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFindProductionOrderPositionEventQuery = { __typename?: 'Query', object?: { __typename?: 'ProductionPlanningProductionOrderPositionEvent', id: string, rowId: number, productionOrderPositionId: string, accountId?: string | null, status: ProductionPlanningProductionOrderPositionEventStatusEnum, processId: string, roomId?: string | null, equipmentId?: string | null, startAt?: string | null, endAt?: string | null, typeStop: ProductionPlanningProductionOrderPositionEventTypeStopEnum, issueTypeId?: string | null, totalDuration?: number | null, observations?: string | null, totalWeight?: number | null, createdAt?: string | null, updatedAt?: string | null, productionOrderPosition?: { __typename?: 'ProductionPlanningProductionOrderPosition', id: string, rowId: number, status: ProductionPlanningProductionOrderPositionStatusEnum, code?: string | null, batch?: string | null, roomIds?: Array<string> | null, equipments?: any | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null, process?: { __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null, room?: { __typename?: 'ProductionPlanningRoom', id: string, rowId: number, name: string } | null, equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null, issueType?: { __typename?: 'ProductionPlanningIssueType', id: string, rowId: number, name: string } | null } | null };

export type ProductionPlanningCreateProductionOrderPositionEventMutationVariables = Exact<{
  payload: ProductionPlanningCreateProductionOrderPositionEventInput;
}>;


export type ProductionPlanningCreateProductionOrderPositionEventMutation = { __typename?: 'Mutation', productionPlanningCreateProductionOrderPositionEvent?: { __typename?: 'ProductionPlanningProductionOrderPositionEvent', rowId: number, productionOrderPositionId: string, accountId?: string | null, status: ProductionPlanningProductionOrderPositionEventStatusEnum, processId: string, roomId?: string | null, equipmentId?: string | null, startAt?: string | null, endAt?: string | null, typeStop: ProductionPlanningProductionOrderPositionEventTypeStopEnum, issueTypeId?: string | null, totalDuration?: number | null, observations?: string | null, totalWeight?: number | null, createdAt?: string | null, updatedAt?: string | null, productionOrderPosition?: { __typename?: 'ProductionPlanningProductionOrderPosition', id: string, rowId: number, status: ProductionPlanningProductionOrderPositionStatusEnum, code?: string | null, batch?: string | null, roomIds?: Array<string> | null, equipments?: any | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null, process?: { __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null, room?: { __typename?: 'ProductionPlanningRoom', id: string, rowId: number, name: string } | null, equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null, issueType?: { __typename?: 'ProductionPlanningIssueType', id: string, rowId: number, name: string } | null } | null };

export type ProductionPlanningUpdateProductionOrderPositionEventByIdMutationVariables = Exact<{
  payload: ProductionPlanningUpdateProductionOrderPositionEventByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningUpdateProductionOrderPositionEventByIdMutation = { __typename?: 'Mutation', productionPlanningUpdateProductionOrderPositionEventById?: { __typename?: 'ProductionPlanningProductionOrderPositionEvent', rowId: number, productionOrderPositionId: string, accountId?: string | null, status: ProductionPlanningProductionOrderPositionEventStatusEnum, processId: string, roomId?: string | null, equipmentId?: string | null, startAt?: string | null, endAt?: string | null, typeStop: ProductionPlanningProductionOrderPositionEventTypeStopEnum, issueTypeId?: string | null, totalDuration?: number | null, observations?: string | null, totalWeight?: number | null, createdAt?: string | null, updatedAt?: string | null, productionOrderPosition?: { __typename?: 'ProductionPlanningProductionOrderPosition', id: string, rowId: number, status: ProductionPlanningProductionOrderPositionStatusEnum, code?: string | null, batch?: string | null, roomIds?: Array<string> | null, equipments?: any | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null, process?: { __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null, room?: { __typename?: 'ProductionPlanningRoom', id: string, rowId: number, name: string } | null, equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null, issueType?: { __typename?: 'ProductionPlanningIssueType', id: string, rowId: number, name: string } | null } | null };

export type ProductionPlanningDeleteProductionOrderPositionEventByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningDeleteProductionOrderPositionEventByIdMutation = { __typename?: 'Mutation', productionPlanningDeleteProductionOrderPositionEventById?: { __typename?: 'ProductionPlanningProductionOrderPositionEvent', rowId: number, productionOrderPositionId: string, accountId?: string | null, status: ProductionPlanningProductionOrderPositionEventStatusEnum, processId: string, roomId?: string | null, equipmentId?: string | null, startAt?: string | null, endAt?: string | null, typeStop: ProductionPlanningProductionOrderPositionEventTypeStopEnum, issueTypeId?: string | null, totalDuration?: number | null, observations?: string | null, totalWeight?: number | null, createdAt?: string | null, updatedAt?: string | null, productionOrderPosition?: { __typename?: 'ProductionPlanningProductionOrderPosition', id: string, rowId: number, status: ProductionPlanningProductionOrderPositionStatusEnum, code?: string | null, batch?: string | null, roomIds?: Array<string> | null, equipments?: any | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null, process?: { __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null, room?: { __typename?: 'ProductionPlanningRoom', id: string, rowId: number, name: string } | null, equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null, issueType?: { __typename?: 'ProductionPlanningIssueType', id: string, rowId: number, name: string } | null } | null };

export type ProductionPlanningGetEventsByAccountProductionOrderPositionEventQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningGetEventsByAccountProductionOrderPositionEventQuery = { __typename?: 'Query', productionPlanningGetEventsByAccountProductionOrderPositionEvent: Array<{ __typename?: 'ProductionPlanningProductionOrderPositionEvent', rowId: number, productionOrderPositionId: string, accountId?: string | null, status: ProductionPlanningProductionOrderPositionEventStatusEnum, processId: string, roomId?: string | null, equipmentId?: string | null, startAt?: string | null, endAt?: string | null, typeStop: ProductionPlanningProductionOrderPositionEventTypeStopEnum, issueTypeId?: string | null, totalDuration?: number | null, observations?: string | null, totalWeight?: number | null, createdAt?: string | null, updatedAt?: string | null, productionOrderPosition?: { __typename?: 'ProductionPlanningProductionOrderPosition', id: string, rowId: number, status: ProductionPlanningProductionOrderPositionStatusEnum, code?: string | null, batch?: string | null, roomIds?: Array<string> | null, equipments?: any | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null } | null, account?: { __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, meta?: any | null } | null, process?: { __typename?: 'ProductionPlanningProcess', id: string, rowId: number, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null, room?: { __typename?: 'ProductionPlanningRoom', id: string, rowId: number, name: string } | null, equipment?: { __typename?: 'ProductionPlanningEquipment', id: string, rowId: number, name: string, type: ProductionPlanningEquipmentTypeEnum } | null, issueType?: { __typename?: 'ProductionPlanningIssueType', id: string, rowId: number, name: string } | null } | null> };

export type ProductionPlanningFinishProductionProductionOrderPositionEventMutationVariables = Exact<{
  payload: ProductionPlanningUpdateProductionOrderPositionEventByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFinishProductionProductionOrderPositionEventMutation = { __typename?: 'Mutation', productionPlanningFinishProductionProductionOrderPositionEvent: boolean };

export type ProductionPlanningProductionOrderPositionFieldsFragment = { __typename?: 'ProductionPlanningProductionOrderPosition', rowId: number, productionOrderHeaderId: string, status: ProductionPlanningProductionOrderPositionStatusEnum, code?: string | null, batch?: string | null, roomIds?: Array<string> | null, equipments?: any | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null, createdAt?: string | null, updatedAt?: string | null, productionOrderHeader?: { __typename?: 'ProductionPlanningProductionOrderHeader', id: string, rowId: number, code?: string | null, status: ProductionPlanningProductionOrderHeaderStatusEnum, estimatedStartDate?: string | null, estimatedEndDate?: string | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null, productionCenterId: string } | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null };

export type ProductionPlanningPaginateProductionOrderPositionsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningPaginateProductionOrderPositionsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type ProductionPlanningGetProductionOrderPositionsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningGetProductionOrderPositionsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'ProductionPlanningProductionOrderPosition', id: string, rowId: number, productionOrderHeaderId: string, status: ProductionPlanningProductionOrderPositionStatusEnum, code?: string | null, batch?: string | null, roomIds?: Array<string> | null, equipments?: any | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null, createdAt?: string | null, updatedAt?: string | null, productionOrderHeader?: { __typename?: 'ProductionPlanningProductionOrderHeader', id: string, rowId: number, code?: string | null, status: ProductionPlanningProductionOrderHeaderStatusEnum, estimatedStartDate?: string | null, estimatedEndDate?: string | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null, productionCenterId: string } | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null> };

export type ProductionPlanningFindProductionOrderPositionByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFindProductionOrderPositionByIdQuery = { __typename?: 'Query', object?: { __typename?: 'ProductionPlanningProductionOrderPosition', id: string, rowId: number, productionOrderHeaderId: string, status: ProductionPlanningProductionOrderPositionStatusEnum, code?: string | null, batch?: string | null, roomIds?: Array<string> | null, equipments?: any | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null, createdAt?: string | null, updatedAt?: string | null, productionOrderHeader?: { __typename?: 'ProductionPlanningProductionOrderHeader', id: string, rowId: number, code?: string | null, status: ProductionPlanningProductionOrderHeaderStatusEnum, estimatedStartDate?: string | null, estimatedEndDate?: string | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null, productionCenterId: string } | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null };

export type ProductionPlanningFindProductionOrderPositionQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFindProductionOrderPositionQuery = { __typename?: 'Query', object?: { __typename?: 'ProductionPlanningProductionOrderPosition', id: string, rowId: number, productionOrderHeaderId: string, status: ProductionPlanningProductionOrderPositionStatusEnum, code?: string | null, batch?: string | null, roomIds?: Array<string> | null, equipments?: any | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null, createdAt?: string | null, updatedAt?: string | null, productionOrderHeader?: { __typename?: 'ProductionPlanningProductionOrderHeader', id: string, rowId: number, code?: string | null, status: ProductionPlanningProductionOrderHeaderStatusEnum, estimatedStartDate?: string | null, estimatedEndDate?: string | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null, productionCenterId: string } | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null };

export type ProductionPlanningCreateProductionOrderPositionMutationVariables = Exact<{
  payload: ProductionPlanningCreateProductionOrderPositionInput;
}>;


export type ProductionPlanningCreateProductionOrderPositionMutation = { __typename?: 'Mutation', productionPlanningCreateProductionOrderPosition?: { __typename?: 'ProductionPlanningProductionOrderPosition', rowId: number, productionOrderHeaderId: string, status: ProductionPlanningProductionOrderPositionStatusEnum, code?: string | null, batch?: string | null, roomIds?: Array<string> | null, equipments?: any | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null, createdAt?: string | null, updatedAt?: string | null, productionOrderHeader?: { __typename?: 'ProductionPlanningProductionOrderHeader', id: string, rowId: number, code?: string | null, status: ProductionPlanningProductionOrderHeaderStatusEnum, estimatedStartDate?: string | null, estimatedEndDate?: string | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null, productionCenterId: string } | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null };

export type ProductionPlanningCreateProductionOrderPositionsMutationVariables = Exact<{
  payload: Array<InputMaybe<ProductionPlanningCreateProductionOrderPositionInput>> | InputMaybe<ProductionPlanningCreateProductionOrderPositionInput>;
}>;


export type ProductionPlanningCreateProductionOrderPositionsMutation = { __typename?: 'Mutation', productionPlanningCreateProductionOrderPositions: boolean };

export type ProductionPlanningUpdateProductionOrderPositionByIdMutationVariables = Exact<{
  payload: ProductionPlanningUpdateProductionOrderPositionByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningUpdateProductionOrderPositionByIdMutation = { __typename?: 'Mutation', productionPlanningUpdateProductionOrderPositionById?: { __typename?: 'ProductionPlanningProductionOrderPosition', rowId: number, productionOrderHeaderId: string, status: ProductionPlanningProductionOrderPositionStatusEnum, code?: string | null, batch?: string | null, roomIds?: Array<string> | null, equipments?: any | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null, createdAt?: string | null, updatedAt?: string | null, productionOrderHeader?: { __typename?: 'ProductionPlanningProductionOrderHeader', id: string, rowId: number, code?: string | null, status: ProductionPlanningProductionOrderHeaderStatusEnum, estimatedStartDate?: string | null, estimatedEndDate?: string | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null, productionCenterId: string } | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null };

export type ProductionPlanningDeleteProductionOrderPositionByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningDeleteProductionOrderPositionByIdMutation = { __typename?: 'Mutation', productionPlanningDeleteProductionOrderPositionById?: { __typename?: 'ProductionPlanningProductionOrderPosition', rowId: number, productionOrderHeaderId: string, status: ProductionPlanningProductionOrderPositionStatusEnum, code?: string | null, batch?: string | null, roomIds?: Array<string> | null, equipments?: any | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null, createdAt?: string | null, updatedAt?: string | null, productionOrderHeader?: { __typename?: 'ProductionPlanningProductionOrderHeader', id: string, rowId: number, code?: string | null, status: ProductionPlanningProductionOrderHeaderStatusEnum, estimatedStartDate?: string | null, estimatedEndDate?: string | null, startDate?: string | null, endDate?: string | null, totalEstimatedWeight?: number | null, totalWeight?: number | null, totalProcessedWeight?: number | null, totalDuration?: number | null, productionCenterId: string } | null, accounts?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null };

export type ProductionPlanningGetProcessesProductionOrderPositionQueryVariables = Exact<{
  productionOrderPositionId: Scalars['ID']['input'];
}>;


export type ProductionPlanningGetProcessesProductionOrderPositionQuery = { __typename?: 'Query', productionPlanningGetProcessesProductionOrderPosition: Array<{ __typename?: 'ProductionPlanningProcess', id: string, name: string, isWeightRequired: boolean, isEquipmentRequired: boolean } | null> };

export type ProductionPlanningGetOperatorAccountsForProductionOrderPositionQueryVariables = Exact<{ [key: string]: never; }>;


export type ProductionPlanningGetOperatorAccountsForProductionOrderPositionQuery = { __typename?: 'Query', productionPlanningGetOperatorAccountsProductionOrderPosition: Array<{ __typename?: 'ProductionPlanningOperatorAccount', id: string, username: string, email?: string | null, name?: string | null, surname?: string | null } | null> };

export type ProductionPlanningRoomFieldsFragment = { __typename?: 'ProductionPlanningRoom', rowId: number, name: string, productionCenterId: string, createdAt?: string | null, updatedAt?: string | null, productionCenter?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string } | null };

export type ProductionPlanningPaginateRoomsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningPaginateRoomsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type ProductionPlanningGetRoomsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningGetRoomsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'ProductionPlanningRoom', id: string, rowId: number, name: string, productionCenterId: string, createdAt?: string | null, updatedAt?: string | null, productionCenter?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string } | null } | null> };

export type ProductionPlanningFindRoomByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFindRoomByIdQuery = { __typename?: 'Query', object?: { __typename?: 'ProductionPlanningRoom', id: string, rowId: number, name: string, productionCenterId: string, createdAt?: string | null, updatedAt?: string | null, productionCenter?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string } | null } | null };

export type ProductionPlanningFindRoomQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningFindRoomQuery = { __typename?: 'Query', object?: { __typename?: 'ProductionPlanningRoom', id: string, rowId: number, name: string, productionCenterId: string, createdAt?: string | null, updatedAt?: string | null, productionCenter?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string } | null } | null };

export type ProductionPlanningCreateRoomMutationVariables = Exact<{
  payload: ProductionPlanningCreateRoomInput;
}>;


export type ProductionPlanningCreateRoomMutation = { __typename?: 'Mutation', productionPlanningCreateRoom?: { __typename?: 'ProductionPlanningRoom', rowId: number, name: string, productionCenterId: string, createdAt?: string | null, updatedAt?: string | null, productionCenter?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string } | null } | null };

export type ProductionPlanningUpdateRoomByIdMutationVariables = Exact<{
  payload: ProductionPlanningUpdateRoomByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningUpdateRoomByIdMutation = { __typename?: 'Mutation', productionPlanningUpdateRoomById?: { __typename?: 'ProductionPlanningRoom', rowId: number, name: string, productionCenterId: string, createdAt?: string | null, updatedAt?: string | null, productionCenter?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string } | null } | null };

export type ProductionPlanningDeleteRoomByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ProductionPlanningDeleteRoomByIdMutation = { __typename?: 'Mutation', productionPlanningDeleteRoomById?: { __typename?: 'ProductionPlanningRoom', rowId: number, name: string, productionCenterId: string, createdAt?: string | null, updatedAt?: string | null, productionCenter?: { __typename?: 'ProductionPlanningProductionCenter', id: string, rowId: number, name: string } | null } | null };

export type ReportingExecuteReportMutationVariables = Exact<{
  payload: ReportingExecuteReportInput;
}>;


export type ReportingExecuteReportMutation = { __typename?: 'Mutation', reportingExecuteReportReport: { __typename?: 'ReportingReportResult', rows: any, tooLarge?: boolean | null, columns: Array<{ __typename?: 'ReportingColumnMeta', key: string, type: string, label?: string | null, unit?: string | null, display?: any | null }>, meta: { __typename?: 'ReportingResultMeta', total?: number | null, mode: string } } };

export type ReportingGetCatalogQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ReportingGetCatalogQuery = { __typename?: 'Query', reportingGetReportingCatalogReport: Array<{ __typename?: 'ReportingReport', id: string, definitionKey: string, name: string, description?: string | null, owner?: string | null, updateFrequency?: string | null, selection: any, lastRunAt?: string | null, lastRowCount?: number | null, isSystem: boolean, visibility: string, category?: { __typename?: 'ReportingReportCategory', id: string, name: string, color: string } | null, favorites?: Array<{ __typename?: 'IamAccount', id: string } | null> | null } | null> };

export type ReportingToggleReportFavoriteMutationVariables = Exact<{
  payload: ReportingUpdateReportByIdInput;
}>;


export type ReportingToggleReportFavoriteMutation = { __typename?: 'Mutation', reportingToggleReportFavoriteReport: boolean };

export type ReportingReportCategoryFieldsFragment = { __typename?: 'ReportingReportCategory', rowId: number, name: string, color: string, createdAt?: string | null, updatedAt?: string | null };

export type ReportingPaginateReportCategoriesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ReportingPaginateReportCategoriesQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type ReportingGetReportCategoriesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ReportingGetReportCategoriesQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'ReportingReportCategory', id: string, rowId: number, name: string, color: string, createdAt?: string | null, updatedAt?: string | null } | null> };

export type ReportingFindReportCategoryByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ReportingFindReportCategoryByIdQuery = { __typename?: 'Query', object?: { __typename?: 'ReportingReportCategory', id: string, rowId: number, name: string, color: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type ReportingFindReportCategoryQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ReportingFindReportCategoryQuery = { __typename?: 'Query', object?: { __typename?: 'ReportingReportCategory', id: string, rowId: number, name: string, color: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type ReportingCreateReportCategoryMutationVariables = Exact<{
  payload: ReportingCreateReportCategoryInput;
}>;


export type ReportingCreateReportCategoryMutation = { __typename?: 'Mutation', reportingCreateReportCategory?: { __typename?: 'ReportingReportCategory', rowId: number, name: string, color: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type ReportingUpdateReportCategoryByIdMutationVariables = Exact<{
  payload: ReportingUpdateReportCategoryByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ReportingUpdateReportCategoryByIdMutation = { __typename?: 'Mutation', reportingUpdateReportCategoryById?: { __typename?: 'ReportingReportCategory', rowId: number, name: string, color: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type ReportingUpdateReportCategoriesMutationVariables = Exact<{
  payload: ReportingUpdateReportCategoriesInput;
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ReportingUpdateReportCategoriesMutation = { __typename?: 'Mutation', reportingUpdateReportCategories: Array<{ __typename?: 'ReportingReportCategory', rowId: number, name: string, color: string, createdAt?: string | null, updatedAt?: string | null } | null> };

export type ReportingDeleteReportCategoryByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ReportingDeleteReportCategoryByIdMutation = { __typename?: 'Mutation', reportingDeleteReportCategoryById?: { __typename?: 'ReportingReportCategory', rowId: number, name: string, color: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type ReportingDeleteReportCategoriesMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ReportingDeleteReportCategoriesMutation = { __typename?: 'Mutation', reportingDeleteReportCategories: Array<{ __typename?: 'ReportingReportCategory', rowId: number, name: string, color: string, createdAt?: string | null, updatedAt?: string | null } | null> };

export type ReportingReportFieldsFragment = { __typename?: 'ReportingReport', rowId: number, definitionKey: string, name: string, description?: string | null, categoryId: string, owner?: string | null, updateFrequency?: string | null, selection: any, isSystem: boolean, accountId?: string | null, visibility: string, tenantId?: string | null, lastRunAt?: string | null, lastRowCount?: number | null, createdAt?: string | null, updatedAt?: string | null, category?: { __typename?: 'ReportingReportCategory', id: string, rowId: number, name: string, color: string } | null, favorites?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null };

export type ReportingPaginateReportsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ReportingPaginateReportsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type ReportingGetReportsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ReportingGetReportsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'ReportingReport', id: string, rowId: number, definitionKey: string, name: string, description?: string | null, categoryId: string, owner?: string | null, updateFrequency?: string | null, selection: any, isSystem: boolean, accountId?: string | null, visibility: string, tenantId?: string | null, lastRunAt?: string | null, lastRowCount?: number | null, createdAt?: string | null, updatedAt?: string | null, category?: { __typename?: 'ReportingReportCategory', id: string, rowId: number, name: string, color: string } | null, favorites?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null> };

export type ReportingFindReportByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ReportingFindReportByIdQuery = { __typename?: 'Query', object?: { __typename?: 'ReportingReport', id: string, rowId: number, definitionKey: string, name: string, description?: string | null, categoryId: string, owner?: string | null, updateFrequency?: string | null, selection: any, isSystem: boolean, accountId?: string | null, visibility: string, tenantId?: string | null, lastRunAt?: string | null, lastRowCount?: number | null, createdAt?: string | null, updatedAt?: string | null, category?: { __typename?: 'ReportingReportCategory', id: string, rowId: number, name: string, color: string } | null, favorites?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null };

export type ReportingFindReportQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ReportingFindReportQuery = { __typename?: 'Query', object?: { __typename?: 'ReportingReport', id: string, rowId: number, definitionKey: string, name: string, description?: string | null, categoryId: string, owner?: string | null, updateFrequency?: string | null, selection: any, isSystem: boolean, accountId?: string | null, visibility: string, tenantId?: string | null, lastRunAt?: string | null, lastRowCount?: number | null, createdAt?: string | null, updatedAt?: string | null, category?: { __typename?: 'ReportingReportCategory', id: string, rowId: number, name: string, color: string } | null, favorites?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null };

export type ReportingCreateReportMutationVariables = Exact<{
  payload: ReportingCreateReportInput;
}>;


export type ReportingCreateReportMutation = { __typename?: 'Mutation', reportingCreateReport?: { __typename?: 'ReportingReport', rowId: number, definitionKey: string, name: string, description?: string | null, categoryId: string, owner?: string | null, updateFrequency?: string | null, selection: any, isSystem: boolean, accountId?: string | null, visibility: string, tenantId?: string | null, lastRunAt?: string | null, lastRowCount?: number | null, createdAt?: string | null, updatedAt?: string | null, category?: { __typename?: 'ReportingReportCategory', id: string, rowId: number, name: string, color: string } | null, favorites?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null };

export type ReportingUpdateReportByIdMutationVariables = Exact<{
  payload: ReportingUpdateReportByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ReportingUpdateReportByIdMutation = { __typename?: 'Mutation', reportingUpdateReportById?: { __typename?: 'ReportingReport', rowId: number, definitionKey: string, name: string, description?: string | null, categoryId: string, owner?: string | null, updateFrequency?: string | null, selection: any, isSystem: boolean, accountId?: string | null, visibility: string, tenantId?: string | null, lastRunAt?: string | null, lastRowCount?: number | null, createdAt?: string | null, updatedAt?: string | null, category?: { __typename?: 'ReportingReportCategory', id: string, rowId: number, name: string, color: string } | null, favorites?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null };

export type ReportingUpdateReportsMutationVariables = Exact<{
  payload: ReportingUpdateReportsInput;
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ReportingUpdateReportsMutation = { __typename?: 'Mutation', reportingUpdateReports: Array<{ __typename?: 'ReportingReport', rowId: number, definitionKey: string, name: string, description?: string | null, categoryId: string, owner?: string | null, updateFrequency?: string | null, selection: any, isSystem: boolean, accountId?: string | null, visibility: string, tenantId?: string | null, lastRunAt?: string | null, lastRowCount?: number | null, createdAt?: string | null, updatedAt?: string | null, category?: { __typename?: 'ReportingReportCategory', id: string, rowId: number, name: string, color: string } | null, favorites?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null> };

export type ReportingDeleteReportByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ReportingDeleteReportByIdMutation = { __typename?: 'Mutation', reportingDeleteReportById?: { __typename?: 'ReportingReport', rowId: number, definitionKey: string, name: string, description?: string | null, categoryId: string, owner?: string | null, updateFrequency?: string | null, selection: any, isSystem: boolean, accountId?: string | null, visibility: string, tenantId?: string | null, lastRunAt?: string | null, lastRowCount?: number | null, createdAt?: string | null, updatedAt?: string | null, category?: { __typename?: 'ReportingReportCategory', id: string, rowId: number, name: string, color: string } | null, favorites?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null };

export type ReportingDeleteReportsMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ReportingDeleteReportsMutation = { __typename?: 'Mutation', reportingDeleteReports: Array<{ __typename?: 'ReportingReport', rowId: number, definitionKey: string, name: string, description?: string | null, categoryId: string, owner?: string | null, updateFrequency?: string | null, selection: any, isSystem: boolean, accountId?: string | null, visibility: string, tenantId?: string | null, lastRunAt?: string | null, lastRowCount?: number | null, createdAt?: string | null, updatedAt?: string | null, category?: { __typename?: 'ReportingReportCategory', id: string, rowId: number, name: string, color: string } | null, favorites?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null> };

export type ReportingGetReportingCatalogReportQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ReportingGetReportingCatalogReportQuery = { __typename?: 'Query', reportingGetReportingCatalogReport: Array<{ __typename?: 'ReportingReport', rowId: number, definitionKey: string, name: string, description?: string | null, categoryId: string, owner?: string | null, updateFrequency?: string | null, selection: any, isSystem: boolean, accountId?: string | null, visibility: string, tenantId?: string | null, lastRunAt?: string | null, lastRowCount?: number | null, createdAt?: string | null, updatedAt?: string | null, category?: { __typename?: 'ReportingReportCategory', id: string, rowId: number, name: string, color: string } | null, favorites?: Array<{ __typename?: 'IamAccount', id: string, rowId: number, type: IamAccountTypeEnum, code?: string | null, email?: string | null, username: string, isActive: boolean, tags?: Array<string> | null, scopes?: Array<string> | null, dApplicationCodes: Array<string>, dPermissions: any, dTenants: Array<string>, hasAddChildTenants: boolean, meta?: any | null } | null> | null } | null> };

export type ReportingToggleReportFavoriteReportMutationVariables = Exact<{
  payload: ReportingUpdateReportByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ReportingToggleReportFavoriteReportMutation = { __typename?: 'Mutation', reportingToggleReportFavoriteReport: boolean };

export type SapIntegrationSapEventLogFieldsFragment = { __typename?: 'SapIntegrationSapEventLog', rowId: number, eventId: string, type: string, time: string, source: string, payload?: any | null, status: SapIntegrationSapEventLogStatusEnum, attempts: number, lastAttemptAt?: string | null, connectionId?: string | null, createdAt?: string | null, updatedAt?: string | null };

export type SapIntegrationPaginateSapEventLogsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type SapIntegrationPaginateSapEventLogsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type SapIntegrationGetSapEventLogsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type SapIntegrationGetSapEventLogsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'SapIntegrationSapEventLog', id: string, rowId: number, eventId: string, type: string, time: string, source: string, payload?: any | null, status: SapIntegrationSapEventLogStatusEnum, attempts: number, lastAttemptAt?: string | null, connectionId?: string | null, createdAt?: string | null, updatedAt?: string | null } | null> };

export type SapIntegrationFindSapEventLogByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type SapIntegrationFindSapEventLogByIdQuery = { __typename?: 'Query', object?: { __typename?: 'SapIntegrationSapEventLog', id: string, rowId: number, eventId: string, type: string, time: string, source: string, payload?: any | null, status: SapIntegrationSapEventLogStatusEnum, attempts: number, lastAttemptAt?: string | null, connectionId?: string | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type SapIntegrationFindSapEventLogQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type SapIntegrationFindSapEventLogQuery = { __typename?: 'Query', object?: { __typename?: 'SapIntegrationSapEventLog', id: string, rowId: number, eventId: string, type: string, time: string, source: string, payload?: any | null, status: SapIntegrationSapEventLogStatusEnum, attempts: number, lastAttemptAt?: string | null, connectionId?: string | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type SapIntegrationDeleteSapEventLogByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type SapIntegrationDeleteSapEventLogByIdMutation = { __typename?: 'Mutation', sapIntegrationDeleteSapEventLogById?: { __typename?: 'SapIntegrationSapEventLog', rowId: number, eventId: string, type: string, time: string, source: string, payload?: any | null, status: SapIntegrationSapEventLogStatusEnum, attempts: number, lastAttemptAt?: string | null, connectionId?: string | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type SapIntegrationDeleteSapEventLogsMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type SapIntegrationDeleteSapEventLogsMutation = { __typename?: 'Mutation', sapIntegrationDeleteSapEventLogs: Array<{ __typename?: 'SapIntegrationSapEventLog', rowId: number, eventId: string, type: string, time: string, source: string, payload?: any | null, status: SapIntegrationSapEventLogStatusEnum, attempts: number, lastAttemptAt?: string | null, connectionId?: string | null, createdAt?: string | null, updatedAt?: string | null } | null> };

export type SapIntegrationSapSyncErrorFieldsFragment = { __typename?: 'SapIntegrationSapSyncError', rowId: number, source: SapIntegrationSapSyncErrorSourceEnum, entityType: string, entityKey?: string | null, stage: SapIntegrationSapSyncErrorStageEnum, errorMessage: string, payload?: any | null, eventId?: string | null, connectionId?: string | null, occurredAt: string, createdAt?: string | null, updatedAt?: string | null };

export type SapIntegrationPaginateSapSyncErrorsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type SapIntegrationPaginateSapSyncErrorsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type SapIntegrationGetSapSyncErrorsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type SapIntegrationGetSapSyncErrorsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'SapIntegrationSapSyncError', id: string, rowId: number, source: SapIntegrationSapSyncErrorSourceEnum, entityType: string, entityKey?: string | null, stage: SapIntegrationSapSyncErrorStageEnum, errorMessage: string, payload?: any | null, eventId?: string | null, connectionId?: string | null, occurredAt: string, createdAt?: string | null, updatedAt?: string | null } | null> };

export type SapIntegrationFindSapSyncErrorByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type SapIntegrationFindSapSyncErrorByIdQuery = { __typename?: 'Query', object?: { __typename?: 'SapIntegrationSapSyncError', id: string, rowId: number, source: SapIntegrationSapSyncErrorSourceEnum, entityType: string, entityKey?: string | null, stage: SapIntegrationSapSyncErrorStageEnum, errorMessage: string, payload?: any | null, eventId?: string | null, connectionId?: string | null, occurredAt: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type SapIntegrationFindSapSyncErrorQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type SapIntegrationFindSapSyncErrorQuery = { __typename?: 'Query', object?: { __typename?: 'SapIntegrationSapSyncError', id: string, rowId: number, source: SapIntegrationSapSyncErrorSourceEnum, entityType: string, entityKey?: string | null, stage: SapIntegrationSapSyncErrorStageEnum, errorMessage: string, payload?: any | null, eventId?: string | null, connectionId?: string | null, occurredAt: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type SapIntegrationDeleteSapSyncErrorByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type SapIntegrationDeleteSapSyncErrorByIdMutation = { __typename?: 'Mutation', sapIntegrationDeleteSapSyncErrorById?: { __typename?: 'SapIntegrationSapSyncError', rowId: number, source: SapIntegrationSapSyncErrorSourceEnum, entityType: string, entityKey?: string | null, stage: SapIntegrationSapSyncErrorStageEnum, errorMessage: string, payload?: any | null, eventId?: string | null, connectionId?: string | null, occurredAt: string, createdAt?: string | null, updatedAt?: string | null } | null };

export type SapIntegrationDeleteSapSyncErrorsMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type SapIntegrationDeleteSapSyncErrorsMutation = { __typename?: 'Mutation', sapIntegrationDeleteSapSyncErrors: Array<{ __typename?: 'SapIntegrationSapSyncError', rowId: number, source: SapIntegrationSapSyncErrorSourceEnum, entityType: string, entityKey?: string | null, stage: SapIntegrationSapSyncErrorStageEnum, errorMessage: string, payload?: any | null, eventId?: string | null, connectionId?: string | null, occurredAt: string, createdAt?: string | null, updatedAt?: string | null } | null> };

export type SapIntegrationSapSyncStateFieldsFragment = { __typename?: 'SapIntegrationSapSyncState', rowId: number, connectionId?: string | null, entityType: string, lastSyncAt?: string | null, processedCount: number, failedCount: number, createdAt?: string | null, updatedAt?: string | null };

export type SapIntegrationPaginateSapSyncStatesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type SapIntegrationPaginateSapSyncStatesQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type SapIntegrationGetSapSyncStatesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type SapIntegrationGetSapSyncStatesQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'SapIntegrationSapSyncState', id: string, rowId: number, connectionId?: string | null, entityType: string, lastSyncAt?: string | null, processedCount: number, failedCount: number, createdAt?: string | null, updatedAt?: string | null } | null> };

export type SapIntegrationFindSapSyncStateByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type SapIntegrationFindSapSyncStateByIdQuery = { __typename?: 'Query', object?: { __typename?: 'SapIntegrationSapSyncState', id: string, rowId: number, connectionId?: string | null, entityType: string, lastSyncAt?: string | null, processedCount: number, failedCount: number, createdAt?: string | null, updatedAt?: string | null } | null };

export type SapIntegrationFindSapSyncStateQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type SapIntegrationFindSapSyncStateQuery = { __typename?: 'Query', object?: { __typename?: 'SapIntegrationSapSyncState', id: string, rowId: number, connectionId?: string | null, entityType: string, lastSyncAt?: string | null, processedCount: number, failedCount: number, createdAt?: string | null, updatedAt?: string | null } | null };

export type SapIntegrationCreateSapSyncStateMutationVariables = Exact<{
  payload: SapIntegrationCreateSapSyncStateInput;
}>;


export type SapIntegrationCreateSapSyncStateMutation = { __typename?: 'Mutation', sapIntegrationCreateSapSyncState?: { __typename?: 'SapIntegrationSapSyncState', rowId: number, connectionId?: string | null, entityType: string, lastSyncAt?: string | null, processedCount: number, failedCount: number, createdAt?: string | null, updatedAt?: string | null } | null };

export type SapIntegrationUpdateSapSyncStateByIdMutationVariables = Exact<{
  payload: SapIntegrationUpdateSapSyncStateByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type SapIntegrationUpdateSapSyncStateByIdMutation = { __typename?: 'Mutation', sapIntegrationUpdateSapSyncStateById?: { __typename?: 'SapIntegrationSapSyncState', rowId: number, connectionId?: string | null, entityType: string, lastSyncAt?: string | null, processedCount: number, failedCount: number, createdAt?: string | null, updatedAt?: string | null } | null };

export type SapIntegrationUpdateSapSyncStatesMutationVariables = Exact<{
  payload: SapIntegrationUpdateSapSyncStatesInput;
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type SapIntegrationUpdateSapSyncStatesMutation = { __typename?: 'Mutation', sapIntegrationUpdateSapSyncStates: Array<{ __typename?: 'SapIntegrationSapSyncState', rowId: number, connectionId?: string | null, entityType: string, lastSyncAt?: string | null, processedCount: number, failedCount: number, createdAt?: string | null, updatedAt?: string | null } | null> };

export type SapIntegrationDeleteSapSyncStateByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type SapIntegrationDeleteSapSyncStateByIdMutation = { __typename?: 'Mutation', sapIntegrationDeleteSapSyncStateById?: { __typename?: 'SapIntegrationSapSyncState', rowId: number, connectionId?: string | null, entityType: string, lastSyncAt?: string | null, processedCount: number, failedCount: number, createdAt?: string | null, updatedAt?: string | null } | null };

export type SapIntegrationDeleteSapSyncStatesMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type SapIntegrationDeleteSapSyncStatesMutation = { __typename?: 'Mutation', sapIntegrationDeleteSapSyncStates: Array<{ __typename?: 'SapIntegrationSapSyncState', rowId: number, connectionId?: string | null, entityType: string, lastSyncAt?: string | null, processedCount: number, failedCount: number, createdAt?: string | null, updatedAt?: string | null } | null> };

export type ToolsCustomFieldDefinitionFieldsFragment = { __typename?: 'ToolsCustomFieldDefinition', rowId: number, key: string, groupId: string, labelI18n?: any | null, type: ToolsCustomFieldDefinitionTypeEnum, scale?: number | null, required: boolean, searchable: boolean, filterable: boolean, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, group?: { __typename?: 'ToolsCustomFieldGroup', id: string, rowId: number, code: string, labelI18n?: any | null, sort?: number | null, icon?: string | null, entityTypes?: Array<string> | null, translatedLocales?: Array<string> | null } | null };

export type ToolsPaginateCustomFieldDefinitionsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsPaginateCustomFieldDefinitionsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type ToolsGetCustomFieldDefinitionsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsGetCustomFieldDefinitionsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'ToolsCustomFieldDefinition', id: string, rowId: number, key: string, groupId: string, labelI18n?: any | null, type: ToolsCustomFieldDefinitionTypeEnum, scale?: number | null, required: boolean, searchable: boolean, filterable: boolean, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, group?: { __typename?: 'ToolsCustomFieldGroup', id: string, rowId: number, code: string, labelI18n?: any | null, sort?: number | null, icon?: string | null, entityTypes?: Array<string> | null, translatedLocales?: Array<string> | null } | null } | null> };

export type ToolsFindCustomFieldDefinitionByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsFindCustomFieldDefinitionByIdQuery = { __typename?: 'Query', object?: { __typename?: 'ToolsCustomFieldDefinition', id: string, rowId: number, key: string, groupId: string, labelI18n?: any | null, type: ToolsCustomFieldDefinitionTypeEnum, scale?: number | null, required: boolean, searchable: boolean, filterable: boolean, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, group?: { __typename?: 'ToolsCustomFieldGroup', id: string, rowId: number, code: string, labelI18n?: any | null, sort?: number | null, icon?: string | null, entityTypes?: Array<string> | null, translatedLocales?: Array<string> | null } | null } | null };

export type ToolsFindCustomFieldDefinitionQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsFindCustomFieldDefinitionQuery = { __typename?: 'Query', object?: { __typename?: 'ToolsCustomFieldDefinition', id: string, rowId: number, key: string, groupId: string, labelI18n?: any | null, type: ToolsCustomFieldDefinitionTypeEnum, scale?: number | null, required: boolean, searchable: boolean, filterable: boolean, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, group?: { __typename?: 'ToolsCustomFieldGroup', id: string, rowId: number, code: string, labelI18n?: any | null, sort?: number | null, icon?: string | null, entityTypes?: Array<string> | null, translatedLocales?: Array<string> | null } | null } | null };

export type ToolsCreateCustomFieldDefinitionMutationVariables = Exact<{
  payload: ToolsCreateCustomFieldDefinitionInput;
}>;


export type ToolsCreateCustomFieldDefinitionMutation = { __typename?: 'Mutation', toolsCreateCustomFieldDefinition?: { __typename?: 'ToolsCustomFieldDefinition', rowId: number, key: string, groupId: string, labelI18n?: any | null, type: ToolsCustomFieldDefinitionTypeEnum, scale?: number | null, required: boolean, searchable: boolean, filterable: boolean, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, group?: { __typename?: 'ToolsCustomFieldGroup', id: string, rowId: number, code: string, labelI18n?: any | null, sort?: number | null, icon?: string | null, entityTypes?: Array<string> | null, translatedLocales?: Array<string> | null } | null } | null };

export type ToolsCreateCustomFieldDefinitionsMutationVariables = Exact<{
  payload: Array<InputMaybe<ToolsCreateCustomFieldDefinitionInput>> | InputMaybe<ToolsCreateCustomFieldDefinitionInput>;
}>;


export type ToolsCreateCustomFieldDefinitionsMutation = { __typename?: 'Mutation', toolsCreateCustomFieldDefinitions: boolean };

export type ToolsUpdateCustomFieldDefinitionByIdMutationVariables = Exact<{
  payload: ToolsUpdateCustomFieldDefinitionByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsUpdateCustomFieldDefinitionByIdMutation = { __typename?: 'Mutation', toolsUpdateCustomFieldDefinitionById?: { __typename?: 'ToolsCustomFieldDefinition', rowId: number, key: string, groupId: string, labelI18n?: any | null, type: ToolsCustomFieldDefinitionTypeEnum, scale?: number | null, required: boolean, searchable: boolean, filterable: boolean, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, group?: { __typename?: 'ToolsCustomFieldGroup', id: string, rowId: number, code: string, labelI18n?: any | null, sort?: number | null, icon?: string | null, entityTypes?: Array<string> | null, translatedLocales?: Array<string> | null } | null } | null };

export type ToolsDeleteCustomFieldDefinitionByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsDeleteCustomFieldDefinitionByIdMutation = { __typename?: 'Mutation', toolsDeleteCustomFieldDefinitionById?: { __typename?: 'ToolsCustomFieldDefinition', rowId: number, key: string, groupId: string, labelI18n?: any | null, type: ToolsCustomFieldDefinitionTypeEnum, scale?: number | null, required: boolean, searchable: boolean, filterable: boolean, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, group?: { __typename?: 'ToolsCustomFieldGroup', id: string, rowId: number, code: string, labelI18n?: any | null, sort?: number | null, icon?: string | null, entityTypes?: Array<string> | null, translatedLocales?: Array<string> | null } | null } | null };

export type ToolsDeleteCustomFieldDefinitionsMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsDeleteCustomFieldDefinitionsMutation = { __typename?: 'Mutation', toolsDeleteCustomFieldDefinitions: Array<{ __typename?: 'ToolsCustomFieldDefinition', rowId: number, key: string, groupId: string, labelI18n?: any | null, type: ToolsCustomFieldDefinitionTypeEnum, scale?: number | null, required: boolean, searchable: boolean, filterable: boolean, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, group?: { __typename?: 'ToolsCustomFieldGroup', id: string, rowId: number, code: string, labelI18n?: any | null, sort?: number | null, icon?: string | null, entityTypes?: Array<string> | null, translatedLocales?: Array<string> | null } | null } | null> };

export type ToolsCustomFieldEntityFieldsFragment = { __typename?: 'ToolsCustomFieldEntity', rowId: number, entityType: string, label?: string | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null };

export type ToolsPaginateCustomFieldEntitiesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsPaginateCustomFieldEntitiesQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type ToolsGetCustomFieldEntitiesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsGetCustomFieldEntitiesQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'ToolsCustomFieldEntity', id: string, rowId: number, entityType: string, label?: string | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null> };

export type ToolsFindCustomFieldEntityByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsFindCustomFieldEntityByIdQuery = { __typename?: 'Query', object?: { __typename?: 'ToolsCustomFieldEntity', id: string, rowId: number, entityType: string, label?: string | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type ToolsFindCustomFieldEntityQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsFindCustomFieldEntityQuery = { __typename?: 'Query', object?: { __typename?: 'ToolsCustomFieldEntity', id: string, rowId: number, entityType: string, label?: string | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type ToolsCreateCustomFieldEntityMutationVariables = Exact<{
  payload: ToolsCreateCustomFieldEntityInput;
}>;


export type ToolsCreateCustomFieldEntityMutation = { __typename?: 'Mutation', toolsCreateCustomFieldEntity?: { __typename?: 'ToolsCustomFieldEntity', rowId: number, entityType: string, label?: string | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type ToolsCreateCustomFieldEntitiesMutationVariables = Exact<{
  payload: Array<InputMaybe<ToolsCreateCustomFieldEntityInput>> | InputMaybe<ToolsCreateCustomFieldEntityInput>;
}>;


export type ToolsCreateCustomFieldEntitiesMutation = { __typename?: 'Mutation', toolsCreateCustomFieldEntities: boolean };

export type ToolsUpdateCustomFieldEntityByIdMutationVariables = Exact<{
  payload: ToolsUpdateCustomFieldEntityByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsUpdateCustomFieldEntityByIdMutation = { __typename?: 'Mutation', toolsUpdateCustomFieldEntityById?: { __typename?: 'ToolsCustomFieldEntity', rowId: number, entityType: string, label?: string | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type ToolsDeleteCustomFieldEntityByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsDeleteCustomFieldEntityByIdMutation = { __typename?: 'Mutation', toolsDeleteCustomFieldEntityById?: { __typename?: 'ToolsCustomFieldEntity', rowId: number, entityType: string, label?: string | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null };

export type ToolsDeleteCustomFieldEntitiesMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsDeleteCustomFieldEntitiesMutation = { __typename?: 'Mutation', toolsDeleteCustomFieldEntities: Array<{ __typename?: 'ToolsCustomFieldEntity', rowId: number, entityType: string, label?: string | null, isActive: boolean, createdAt?: string | null, updatedAt?: string | null } | null> };

export type ToolsCustomFieldGroupFieldsFragment = { __typename?: 'ToolsCustomFieldGroup', rowId: number, code: string, labelI18n?: any | null, sort?: number | null, icon?: string | null, entityTypes?: Array<string> | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null };

export type ToolsPaginateCustomFieldGroupsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsPaginateCustomFieldGroupsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type ToolsGetCustomFieldGroupsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsGetCustomFieldGroupsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'ToolsCustomFieldGroup', id: string, rowId: number, code: string, labelI18n?: any | null, sort?: number | null, icon?: string | null, entityTypes?: Array<string> | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null } | null> };

export type ToolsFindCustomFieldGroupByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsFindCustomFieldGroupByIdQuery = { __typename?: 'Query', object?: { __typename?: 'ToolsCustomFieldGroup', id: string, rowId: number, code: string, labelI18n?: any | null, sort?: number | null, icon?: string | null, entityTypes?: Array<string> | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null } | null };

export type ToolsFindCustomFieldGroupQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsFindCustomFieldGroupQuery = { __typename?: 'Query', object?: { __typename?: 'ToolsCustomFieldGroup', id: string, rowId: number, code: string, labelI18n?: any | null, sort?: number | null, icon?: string | null, entityTypes?: Array<string> | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null } | null };

export type ToolsCreateCustomFieldGroupMutationVariables = Exact<{
  payload: ToolsCreateCustomFieldGroupInput;
}>;


export type ToolsCreateCustomFieldGroupMutation = { __typename?: 'Mutation', toolsCreateCustomFieldGroup?: { __typename?: 'ToolsCustomFieldGroup', rowId: number, code: string, labelI18n?: any | null, sort?: number | null, icon?: string | null, entityTypes?: Array<string> | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null } | null };

export type ToolsCreateCustomFieldGroupsMutationVariables = Exact<{
  payload: Array<InputMaybe<ToolsCreateCustomFieldGroupInput>> | InputMaybe<ToolsCreateCustomFieldGroupInput>;
}>;


export type ToolsCreateCustomFieldGroupsMutation = { __typename?: 'Mutation', toolsCreateCustomFieldGroups: boolean };

export type ToolsUpdateCustomFieldGroupByIdMutationVariables = Exact<{
  payload: ToolsUpdateCustomFieldGroupByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsUpdateCustomFieldGroupByIdMutation = { __typename?: 'Mutation', toolsUpdateCustomFieldGroupById?: { __typename?: 'ToolsCustomFieldGroup', rowId: number, code: string, labelI18n?: any | null, sort?: number | null, icon?: string | null, entityTypes?: Array<string> | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null } | null };

export type ToolsDeleteCustomFieldGroupByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsDeleteCustomFieldGroupByIdMutation = { __typename?: 'Mutation', toolsDeleteCustomFieldGroupById?: { __typename?: 'ToolsCustomFieldGroup', rowId: number, code: string, labelI18n?: any | null, sort?: number | null, icon?: string | null, entityTypes?: Array<string> | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null } | null };

export type ToolsDeleteCustomFieldGroupsMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsDeleteCustomFieldGroupsMutation = { __typename?: 'Mutation', toolsDeleteCustomFieldGroups: Array<{ __typename?: 'ToolsCustomFieldGroup', rowId: number, code: string, labelI18n?: any | null, sort?: number | null, icon?: string | null, entityTypes?: Array<string> | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null } | null> };

export type ToolsCustomFieldOptionFieldsFragment = { __typename?: 'ToolsCustomFieldOption', rowId: number, definitionId: string, code: string, labelI18n?: any | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, definition?: { __typename?: 'ToolsCustomFieldDefinition', id: string, rowId: number, key: string, labelI18n?: any | null, type: ToolsCustomFieldDefinitionTypeEnum, scale?: number | null, required: boolean, searchable: boolean, filterable: boolean, translatedLocales?: Array<string> | null } | null };

export type ToolsPaginateCustomFieldOptionsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsPaginateCustomFieldOptionsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type ToolsGetCustomFieldOptionsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsGetCustomFieldOptionsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'ToolsCustomFieldOption', id: string, rowId: number, definitionId: string, code: string, labelI18n?: any | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, definition?: { __typename?: 'ToolsCustomFieldDefinition', id: string, rowId: number, key: string, labelI18n?: any | null, type: ToolsCustomFieldDefinitionTypeEnum, scale?: number | null, required: boolean, searchable: boolean, filterable: boolean, translatedLocales?: Array<string> | null } | null } | null> };

export type ToolsFindCustomFieldOptionByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsFindCustomFieldOptionByIdQuery = { __typename?: 'Query', object?: { __typename?: 'ToolsCustomFieldOption', id: string, rowId: number, definitionId: string, code: string, labelI18n?: any | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, definition?: { __typename?: 'ToolsCustomFieldDefinition', id: string, rowId: number, key: string, labelI18n?: any | null, type: ToolsCustomFieldDefinitionTypeEnum, scale?: number | null, required: boolean, searchable: boolean, filterable: boolean, translatedLocales?: Array<string> | null } | null } | null };

export type ToolsFindCustomFieldOptionQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsFindCustomFieldOptionQuery = { __typename?: 'Query', object?: { __typename?: 'ToolsCustomFieldOption', id: string, rowId: number, definitionId: string, code: string, labelI18n?: any | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, definition?: { __typename?: 'ToolsCustomFieldDefinition', id: string, rowId: number, key: string, labelI18n?: any | null, type: ToolsCustomFieldDefinitionTypeEnum, scale?: number | null, required: boolean, searchable: boolean, filterable: boolean, translatedLocales?: Array<string> | null } | null } | null };

export type ToolsCreateCustomFieldOptionMutationVariables = Exact<{
  payload: ToolsCreateCustomFieldOptionInput;
}>;


export type ToolsCreateCustomFieldOptionMutation = { __typename?: 'Mutation', toolsCreateCustomFieldOption?: { __typename?: 'ToolsCustomFieldOption', rowId: number, definitionId: string, code: string, labelI18n?: any | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, definition?: { __typename?: 'ToolsCustomFieldDefinition', id: string, rowId: number, key: string, labelI18n?: any | null, type: ToolsCustomFieldDefinitionTypeEnum, scale?: number | null, required: boolean, searchable: boolean, filterable: boolean, translatedLocales?: Array<string> | null } | null } | null };

export type ToolsCreateCustomFieldOptionsMutationVariables = Exact<{
  payload: Array<InputMaybe<ToolsCreateCustomFieldOptionInput>> | InputMaybe<ToolsCreateCustomFieldOptionInput>;
}>;


export type ToolsCreateCustomFieldOptionsMutation = { __typename?: 'Mutation', toolsCreateCustomFieldOptions: boolean };

export type ToolsUpdateCustomFieldOptionByIdMutationVariables = Exact<{
  payload: ToolsUpdateCustomFieldOptionByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsUpdateCustomFieldOptionByIdMutation = { __typename?: 'Mutation', toolsUpdateCustomFieldOptionById?: { __typename?: 'ToolsCustomFieldOption', rowId: number, definitionId: string, code: string, labelI18n?: any | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, definition?: { __typename?: 'ToolsCustomFieldDefinition', id: string, rowId: number, key: string, labelI18n?: any | null, type: ToolsCustomFieldDefinitionTypeEnum, scale?: number | null, required: boolean, searchable: boolean, filterable: boolean, translatedLocales?: Array<string> | null } | null } | null };

export type ToolsDeleteCustomFieldOptionByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsDeleteCustomFieldOptionByIdMutation = { __typename?: 'Mutation', toolsDeleteCustomFieldOptionById?: { __typename?: 'ToolsCustomFieldOption', rowId: number, definitionId: string, code: string, labelI18n?: any | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, definition?: { __typename?: 'ToolsCustomFieldDefinition', id: string, rowId: number, key: string, labelI18n?: any | null, type: ToolsCustomFieldDefinitionTypeEnum, scale?: number | null, required: boolean, searchable: boolean, filterable: boolean, translatedLocales?: Array<string> | null } | null } | null };

export type ToolsDeleteCustomFieldOptionsMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsDeleteCustomFieldOptionsMutation = { __typename?: 'Mutation', toolsDeleteCustomFieldOptions: Array<{ __typename?: 'ToolsCustomFieldOption', rowId: number, definitionId: string, code: string, labelI18n?: any | null, createdAt?: string | null, updatedAt?: string | null, translatedLocales?: Array<string> | null, definition?: { __typename?: 'ToolsCustomFieldDefinition', id: string, rowId: number, key: string, labelI18n?: any | null, type: ToolsCustomFieldDefinitionTypeEnum, scale?: number | null, required: boolean, searchable: boolean, filterable: boolean, translatedLocales?: Array<string> | null } | null } | null> };

export type ToolsKeyValueFieldsFragment = { __typename?: 'ToolsKeyValue', rowId: number, key: string, type: ToolsKeyValueTypeEnum, value?: string | null, isCached: boolean, isActive: boolean, description?: string | null, createdAt?: string | null, updatedAt?: string | null };

export type ToolsPaginateKeyValuesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsPaginateKeyValuesQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type ToolsGetKeyValuesQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsGetKeyValuesQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'ToolsKeyValue', id: string, rowId: number, key: string, type: ToolsKeyValueTypeEnum, value?: string | null, isCached: boolean, isActive: boolean, description?: string | null, createdAt?: string | null, updatedAt?: string | null } | null> };

export type ToolsFindKeyValueByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsFindKeyValueByIdQuery = { __typename?: 'Query', object?: { __typename?: 'ToolsKeyValue', id: string, rowId: number, key: string, type: ToolsKeyValueTypeEnum, value?: string | null, isCached: boolean, isActive: boolean, description?: string | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type ToolsFindKeyValueQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsFindKeyValueQuery = { __typename?: 'Query', object?: { __typename?: 'ToolsKeyValue', id: string, rowId: number, key: string, type: ToolsKeyValueTypeEnum, value?: string | null, isCached: boolean, isActive: boolean, description?: string | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type ToolsCreateKeyValueMutationVariables = Exact<{
  payload: ToolsCreateKeyValueInput;
}>;


export type ToolsCreateKeyValueMutation = { __typename?: 'Mutation', toolsCreateKeyValue?: { __typename?: 'ToolsKeyValue', rowId: number, key: string, type: ToolsKeyValueTypeEnum, value?: string | null, isCached: boolean, isActive: boolean, description?: string | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type ToolsCreateKeyValuesMutationVariables = Exact<{
  payload: Array<InputMaybe<ToolsCreateKeyValueInput>> | InputMaybe<ToolsCreateKeyValueInput>;
}>;


export type ToolsCreateKeyValuesMutation = { __typename?: 'Mutation', toolsCreateKeyValues: boolean };

export type ToolsUpdateKeyValueByIdMutationVariables = Exact<{
  payload: ToolsUpdateKeyValueByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsUpdateKeyValueByIdMutation = { __typename?: 'Mutation', toolsUpdateKeyValueById?: { __typename?: 'ToolsKeyValue', rowId: number, key: string, type: ToolsKeyValueTypeEnum, value?: string | null, isCached: boolean, isActive: boolean, description?: string | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type ToolsDeleteKeyValueByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsDeleteKeyValueByIdMutation = { __typename?: 'Mutation', toolsDeleteKeyValueById?: { __typename?: 'ToolsKeyValue', rowId: number, key: string, type: ToolsKeyValueTypeEnum, value?: string | null, isCached: boolean, isActive: boolean, description?: string | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type ToolsDeleteKeyValuesMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsDeleteKeyValuesMutation = { __typename?: 'Mutation', toolsDeleteKeyValues: Array<{ __typename?: 'ToolsKeyValue', rowId: number, key: string, type: ToolsKeyValueTypeEnum, value?: string | null, isCached: boolean, isActive: boolean, description?: string | null, createdAt?: string | null, updatedAt?: string | null } | null> };

export type ToolsMigrationFieldsFragment = { __typename?: 'ToolsMigration', rowId: number, name: string, isActive: boolean, isExecuted: boolean, upScript?: string | null, downScript?: string | null, executionOrder?: number | null, executedAt?: string | null, createdAt?: string | null, updatedAt?: string | null };

export type ToolsPaginateMigrationsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsPaginateMigrationsQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type ToolsGetMigrationsQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsGetMigrationsQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'ToolsMigration', id: string, rowId: number, name: string, isActive: boolean, isExecuted: boolean, upScript?: string | null, downScript?: string | null, executionOrder?: number | null, executedAt?: string | null, createdAt?: string | null, updatedAt?: string | null } | null> };

export type ToolsFindMigrationByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsFindMigrationByIdQuery = { __typename?: 'Query', object?: { __typename?: 'ToolsMigration', id: string, rowId: number, name: string, isActive: boolean, isExecuted: boolean, upScript?: string | null, downScript?: string | null, executionOrder?: number | null, executedAt?: string | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type ToolsFindMigrationQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsFindMigrationQuery = { __typename?: 'Query', object?: { __typename?: 'ToolsMigration', id: string, rowId: number, name: string, isActive: boolean, isExecuted: boolean, upScript?: string | null, downScript?: string | null, executionOrder?: number | null, executedAt?: string | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type ToolsUpdateMigrationByIdMutationVariables = Exact<{
  payload: ToolsUpdateMigrationByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsUpdateMigrationByIdMutation = { __typename?: 'Mutation', toolsUpdateMigrationById?: { __typename?: 'ToolsMigration', rowId: number, name: string, isActive: boolean, isExecuted: boolean, upScript?: string | null, downScript?: string | null, executionOrder?: number | null, executedAt?: string | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type ToolsUpdateMigrationsMutationVariables = Exact<{
  payload: ToolsUpdateMigrationsInput;
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsUpdateMigrationsMutation = { __typename?: 'Mutation', toolsUpdateMigrations: Array<{ __typename?: 'ToolsMigration', rowId: number, name: string, isActive: boolean, isExecuted: boolean, upScript?: string | null, downScript?: string | null, executionOrder?: number | null, executedAt?: string | null, createdAt?: string | null, updatedAt?: string | null } | null> };

export type ToolsDeleteMigrationByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsDeleteMigrationByIdMutation = { __typename?: 'Mutation', toolsDeleteMigrationById?: { __typename?: 'ToolsMigration', rowId: number, name: string, isActive: boolean, isExecuted: boolean, upScript?: string | null, downScript?: string | null, executionOrder?: number | null, executedAt?: string | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type ToolsDeleteMigrationsMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsDeleteMigrationsMutation = { __typename?: 'Mutation', toolsDeleteMigrations: Array<{ __typename?: 'ToolsMigration', rowId: number, name: string, isActive: boolean, isExecuted: boolean, upScript?: string | null, downScript?: string | null, executionOrder?: number | null, executedAt?: string | null, createdAt?: string | null, updatedAt?: string | null } | null> };

export type ToolsUpScriptMigrationMutationVariables = Exact<{
  payload: ToolsUpdateMigrationByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsUpScriptMigrationMutation = { __typename?: 'Mutation', toolsUpScriptMigration: boolean };

export type ToolsDownScriptMigrationMutationVariables = Exact<{
  payload: ToolsUpdateMigrationByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsDownScriptMigrationMutation = { __typename?: 'Mutation', toolsDownScriptMigration: boolean };

export type ToolsRunScriptsMigrationMutationVariables = Exact<{
  payload: ToolsUpdateMigrationByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsRunScriptsMigrationMutation = { __typename?: 'Mutation', toolsRunScriptsMigration: boolean };

export type ToolsProcedureFieldsFragment = { __typename?: 'ToolsProcedure', rowId: number, name: string, type: ToolsProcedureTypeEnum, version: number, isActive: boolean, isExecuted: boolean, isUpdated: boolean, upScript?: string | null, downScript?: string | null, sort?: number | null, hash?: string | null, executedAt?: string | null, checkedAt?: string | null, createdAt?: string | null, updatedAt?: string | null };

export type ToolsPaginateProceduresQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsPaginateProceduresQuery = { __typename?: 'Query', pagination: { __typename?: 'Pagination', total: number, rows: Array<any | null>, count: number } };

export type ToolsGetProceduresQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsGetProceduresQuery = { __typename?: 'Query', objects: Array<{ __typename?: 'ToolsProcedure', id: string, rowId: number, name: string, type: ToolsProcedureTypeEnum, version: number, isActive: boolean, isExecuted: boolean, isUpdated: boolean, upScript?: string | null, downScript?: string | null, sort?: number | null, hash?: string | null, executedAt?: string | null, checkedAt?: string | null, createdAt?: string | null, updatedAt?: string | null } | null> };

export type ToolsFindProcedureByIdQueryVariables = Exact<{
  id?: InputMaybe<Scalars['ID']['input']>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsFindProcedureByIdQuery = { __typename?: 'Query', object?: { __typename?: 'ToolsProcedure', id: string, rowId: number, name: string, type: ToolsProcedureTypeEnum, version: number, isActive: boolean, isExecuted: boolean, isUpdated: boolean, upScript?: string | null, downScript?: string | null, sort?: number | null, hash?: string | null, executedAt?: string | null, checkedAt?: string | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type ToolsFindProcedureQueryVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsFindProcedureQuery = { __typename?: 'Query', object?: { __typename?: 'ToolsProcedure', id: string, rowId: number, name: string, type: ToolsProcedureTypeEnum, version: number, isActive: boolean, isExecuted: boolean, isUpdated: boolean, upScript?: string | null, downScript?: string | null, sort?: number | null, hash?: string | null, executedAt?: string | null, checkedAt?: string | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type ToolsUpdateProcedureByIdMutationVariables = Exact<{
  payload: ToolsUpdateProcedureByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsUpdateProcedureByIdMutation = { __typename?: 'Mutation', toolsUpdateProcedureById?: { __typename?: 'ToolsProcedure', rowId: number, name: string, type: ToolsProcedureTypeEnum, version: number, isActive: boolean, isExecuted: boolean, isUpdated: boolean, upScript?: string | null, downScript?: string | null, sort?: number | null, hash?: string | null, executedAt?: string | null, checkedAt?: string | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type ToolsUpdateProceduresMutationVariables = Exact<{
  payload: ToolsUpdateProceduresInput;
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsUpdateProceduresMutation = { __typename?: 'Mutation', toolsUpdateProcedures: Array<{ __typename?: 'ToolsProcedure', rowId: number, name: string, type: ToolsProcedureTypeEnum, version: number, isActive: boolean, isExecuted: boolean, isUpdated: boolean, upScript?: string | null, downScript?: string | null, sort?: number | null, hash?: string | null, executedAt?: string | null, checkedAt?: string | null, createdAt?: string | null, updatedAt?: string | null } | null> };

export type ToolsDeleteProcedureByIdMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsDeleteProcedureByIdMutation = { __typename?: 'Mutation', toolsDeleteProcedureById?: { __typename?: 'ToolsProcedure', rowId: number, name: string, type: ToolsProcedureTypeEnum, version: number, isActive: boolean, isExecuted: boolean, isUpdated: boolean, upScript?: string | null, downScript?: string | null, sort?: number | null, hash?: string | null, executedAt?: string | null, checkedAt?: string | null, createdAt?: string | null, updatedAt?: string | null } | null };

export type ToolsDeleteProceduresMutationVariables = Exact<{
  query?: InputMaybe<QueryStatementInput>;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsDeleteProceduresMutation = { __typename?: 'Mutation', toolsDeleteProcedures: Array<{ __typename?: 'ToolsProcedure', rowId: number, name: string, type: ToolsProcedureTypeEnum, version: number, isActive: boolean, isExecuted: boolean, isUpdated: boolean, upScript?: string | null, downScript?: string | null, sort?: number | null, hash?: string | null, executedAt?: string | null, checkedAt?: string | null, createdAt?: string | null, updatedAt?: string | null } | null> };

export type ToolsUpScriptProcedureMutationVariables = Exact<{
  payload: ToolsUpdateProcedureByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsUpScriptProcedureMutation = { __typename?: 'Mutation', toolsUpScriptProcedure: boolean };

export type ToolsDownScriptProcedureMutationVariables = Exact<{
  payload: ToolsUpdateProcedureByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsDownScriptProcedureMutation = { __typename?: 'Mutation', toolsDownScriptProcedure: boolean };

export type ToolsCheckScriptProcedureMutationVariables = Exact<{
  payload: ToolsUpdateProcedureByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsCheckScriptProcedureMutation = { __typename?: 'Mutation', toolsCheckScriptProcedure: boolean };

export type ToolsRunScriptsProcedureMutationVariables = Exact<{
  payload: ToolsUpdateProcedureByIdInput;
  constraint?: InputMaybe<QueryStatementInput>;
}>;


export type ToolsRunScriptsProcedureMutation = { __typename?: 'Mutation', toolsRunScriptsProcedure: boolean };
