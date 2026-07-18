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
  businessPartnerId: Scalars['ID']['input'];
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
  linkedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  ocrConfidenceScore?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  ocrData?: InputMaybe<Scalars['JSON']['input']>;
  processedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  purchaseInvoiceHeaderId?: InputMaybe<Scalars['ID']['input']>;
  rejectionNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  retryCount: Scalars['GraphQLInt']['input'];
  sentForProcessingAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  status: BusinessPartnerPortalSupplierDocumentStatusEnum;
  supplierInvoiceAmount?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  supplierInvoiceDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  supplierInvoiceNumber?: InputMaybe<Scalars['GraphQLString']['input']>;
  supplierNotes?: InputMaybe<Scalars['GraphQLString']['input']>;
  tenantId: Scalars['ID']['input'];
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
  /** Foreign key to the business partner (supplier) who uploaded this document. Required field - every document must be associated with a supplier. Used to filter documents by supplier in the portal view, validate upload permissions, and associate with supplier master data. Partner type should be SUPPLIER or VENDOR. */
  businessPartnerId: Scalars['ID']['output'];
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
  /** Timestamp when purchase invoice was created and linked to this document. NULL until linking occurs. Set when status transitions to LINKED. Represents the moment the supplier's invoice becomes a registered purchase invoice in the system. */
  linkedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Internal notes about the document processing. Can include manual review comments, special handling instructions, or resolution notes for errors. NULL indicates no notes. Not visible to supplier unless explicitly shared. Used by accounts payable staff for coordination and documentation. */
  notes?: Maybe<Scalars['GraphQLString']['output']>;
  /** Overall OCR confidence score from the processing system (0.00 to 100.00). Indicates reliability of extracted data. NULL until OCR completes. Low scores may trigger manual review. Used for quality metrics and processing decisions. Display as percentage in UI. Scores below threshold (e.g., 80%) may require manual verification. */
  ocrConfidenceScore?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Raw OCR extraction results from the processing system in JSON format. Contains structured data extracted from document: invoice number, date, line items, amounts, vendor info, tax details, etc. NULL until OCR completes. Used to create purchase invoice and for displaying extracted data to supplier for verification. Schema depends on processing system configuration. */
  ocrData?: Maybe<Scalars['JSON']['output']>;
  /** Timestamp when the external system completed processing (success or failure). NULL until processing completes. Used for SLA tracking, processing time metrics, and audit trail. Set when status transitions to PROCESSED, ERROR, or REJECTED. Processing time = processedAt - sentForProcessingAt. */
  processedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  purchaseInvoiceHeader?: Maybe<BusinessPartnerPortalPurchaseInvoiceHeader>;
  /** Foreign key to the purchase invoice header created from this document after processing. NULL until processing completes and invoice is created in our system. Establishes the link between uploaded document and registered invoice. Allows supplier to navigate from their upload to the resulting invoice record. Set when status transitions to LINKED. */
  purchaseInvoiceHeaderId?: Maybe<Scalars['ID']['output']>;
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
  /** Foreign key reference to the tenant this document belongs to. Each document is associated with exactly one tenant organization. Required field establishing the many-to-one relationship. Indexed for efficient queries when loading all documents for a specific tenant. Constraint enforced to maintain referential integrity. */
  tenantId: Scalars['ID']['output'];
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
  linkedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  ocrConfidenceScore?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  ocrData?: InputMaybe<Scalars['JSON']['input']>;
  processedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  purchaseInvoiceHeaderId?: InputMaybe<Scalars['ID']['input']>;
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
  linkedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  ocrConfidenceScore?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  ocrData?: InputMaybe<Scalars['JSON']['input']>;
  processedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  purchaseInvoiceHeaderId?: InputMaybe<Scalars['ID']['input']>;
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

/**
 * V7 «Costes de IA» — the full cost-observability aggregation (design D1): budget, monthly
 * per-provider trend, mean cost per study + its delta vs. the previous month, per-task breakdown, and
 * the models with a known tariff. Read-only over data Fase 4A already writes; no schema change.
 */
export type GapFinderAiCosts = {
  __typename?: 'GapFinderAiCosts';
  availableModels: Array<GapFinderAiCostsModelOption>;
  budget: GapFinderAiCostsBudget;
  /**
   * `meanCostPerStudyUsd(this month) - meanCostPerStudyUsd(previous month)`. `null` (never a
   * fabricated `0`/`+100%`) under two months of data or an empty previous month (design D4).
   */
  meanCostPerStudyDeltaUsd?: Maybe<Scalars['GraphQLFloat']['output']>;
  /**
   * Priced month-to-date spend ÷ distinct non-null `studyRunId` count this month. `null` (never a
   * division by zero) when zero study runs consumed AI this month (design D4).
   */
  meanCostPerStudyUsd?: Maybe<Scalars['GraphQLFloat']['output']>;
  monthlyProviderCosts: Array<GapFinderAiCostsMonthlyProvider>;
  tasks: Array<GapFinderAiCostsTask>;
  /**
   * Total `ai_usage` rows in the observed 6-month window — `0` drives the view's honest empty state
   * (design D10): the AI layer is inert until an operator triggers AI-backed studies.
   */
  totalCalls: Scalars['GraphQLInt']['output'];
};

/**
 * The month-in-progress spend vs. the monthly budget (design D2/D9), sourced DIRECTLY from
 * `BudgetCheckService.checkBudget` — the SAME single source of truth the hard cap uses.
 * `budgetUsd: null` means "no budget configured" (neither key-value nor env) — the view renders
 * "presupuesto no configurado", NEVER a fabricated 0%/100% bar.
 */
export type GapFinderAiCostsBudget = {
  __typename?: 'GapFinderAiCostsBudget';
  budgetUsd?: Maybe<Scalars['GraphQLFloat']['output']>;
  monthToDateUsd: Scalars['GraphQLFloat']['output'];
  /**
   * Count of this month's `ai_usage` rows with `costUsd: null` (no tariff vigente, BR-GAPFINDER-029)
   * — excluded from `monthToDateUsd` but surfaced here, never hidden.
   */
  unpricedCalls: Scalars['GraphQLInt']['output'];
};

/**
 * A `(provider, model)` pair with a known tariff — derived from DISTINCT `ai_price` rows (design D6).
 * The task-model selector offers ONLY these options (plus the task's current model) so an operator
 * can never route a task to a model with no tariff.
 */
export type GapFinderAiCostsModelOption = {
  __typename?: 'GapFinderAiCostsModelOption';
  model: Scalars['GraphQLString']['output'];
  provider: Scalars['GraphQLString']['output'];
};

/**
 * One `(month, provider)` bar segment of the stacked-bars chart (design D2/D5). `month` is the UTC
 * month-start instant — the SAME boundary `BudgetCheckService` uses. A month with zero usage for a
 * provider still yields a row with `costUsd: 0` (a real zero), never a gap in the series.
 */
export type GapFinderAiCostsMonthlyProvider = {
  __typename?: 'GapFinderAiCostsMonthlyProvider';
  costUsd: Scalars['GraphQLFloat']['output'];
  month: Scalars['GraphQLISODateTime']['output'];
  provider: Scalars['GraphQLString']['output'];
  unpricedCalls: Scalars['GraphQLInt']['output'];
};

/**
 * One `ai_task_config` row joined with this month's `ai_usage` aggregation by `task` (design D1/D6).
 * `unitCostUsd` is `null` (never `0`/`NaN`) when the task had zero calls this month.
 */
export type GapFinderAiCostsTask = {
  __typename?: 'GapFinderAiCostsTask';
  id: Scalars['ID']['output'];
  model: Scalars['GraphQLString']['output'];
  monthCostUsd: Scalars['GraphQLFloat']['output'];
  provider: Scalars['GraphQLString']['output'];
  task: Scalars['GraphQLString']['output'];
  unitCostUsd?: Maybe<Scalars['GraphQLFloat']['output']>;
  unpricedCalls: Scalars['GraphQLInt']['output'];
};

export type GapFinderAiPrice = {
  __typename?: 'GapFinderAiPrice';
  /** Precio en dólares por millón de tokens servidos desde prompt cache (con descuento sobre inputPerMtok). NULL si el proveedor/modelo no soporta cache o no publica esta tarifa. */
  cachedPerMtok?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Timestamp de creación de la fila de tarifa. Gestionado automáticamente por la auditoría del módulo. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp de borrado lógico. NULL indica tarifa activa en el histórico. Las tarifas antiguas no se borran: son necesarias para recomputar costes pasados. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Identificador interno único de la fila de tarifa. UUID v4 generado automáticamente. */
  id: Scalars['ID']['output'];
  /** Precio en dólares por millón de tokens de entrada. Decimal[12,4]: los precios por Mtok son importes pequeños con fracciones (p.ej. 3.0000 USD/Mtok). NULL si el proveedor no tarifica la entrada por separado o el dato no se cargó. */
  inputPerMtok?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Modelo concreto al que aplica la tarifa (p.ej. "claude-sonnet-4-5"). Los precios difieren por modelo dentro del mismo proveedor. Segunda componente del índice único compuesto. */
  model: Scalars['GraphQLString']['output'];
  /** Precio en dólares por millón de tokens de salida. Habitualmente varias veces el precio de entrada. NULL si no aplica o no se cargó. */
  outputPerMtok?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Proveedor LLM al que aplica la tarifa (p.ej. "anthropic"). Forma parte del índice único compuesto (provider, model, validFrom) declarado en validFrom. Casa con ai-usage.provider en el cálculo de costes. */
  provider: Scalars['GraphQLString']['output'];
  /** Identificador secuencial autoincremental para ordenación cronológica interna y referencias legibles. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp de última modificación (corrección de una tarifa mal cargada antes de que se use). */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Fecha desde la que esta tarifa está vigente — la clave del versionado: una nueva fila con validFrom posterior sustituye FUNCIONALMENTE a la anterior sin borrarla, y las llamadas históricas siguen resolviendo su tarifa por fecha. Junto con provider y model forma el índice único compuesto (mejora sobre el DDL del PRD, ver descripción del módulo). OJO: la columna es timestamptz bajo el capó (el CLI mapea date→timestamptz): la unicidad "por fecha de vigencia" exige que el escritor normalice el valor a un instante canónico (medianoche UTC); dos horas distintas del mismo día serían tarifas distintas para la BD. Briefing CLI pendiente para emitir pg date nativo. */
  validFrom: Scalars['GraphQLISODateTime']['output'];
};

export type GapFinderAiTaskConfig = {
  __typename?: 'GapFinderAiTaskConfig';
  /** Timestamp de alta de la configuración. Gestionado automáticamente por la auditoría del módulo. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp de borrado lógico. NULL indica configuración activa. Borrar una config deja su tarea sin resolver: preferir siempre editarla. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Configuración alternativa {provider, model, params?} cuando el principal falla o no soporta una capacidad requerida por la tarea (p.ej. webSearch sin soporte → degradación al fallback o a un adaptador de búsqueda propio, PRD §4.6). NULL si la tarea no tiene fallback definido (fallar es aceptable para tareas no críticas, que además respetan el hard cap de presupuesto). */
  fallback?: Maybe<Scalars['JSON']['output']>;
  /** Identificador interno único de la configuración. UUID v4 generado automáticamente (el PRD usa task como PK natural; en Aurora el id uuid es obligatorio y task pasa a campo unique). */
  id: Scalars['ID']['output'];
  /** Modelo concreto asignado a la tarea (p.ej. "claude-sonnet-4-5"). Obligatorio. La elección por tarea permite optimizar coste: tareas mecánicas en modelos baratos, narrativa en modelos capaces. */
  model: Scalars['GraphQLString']['output'];
  /** Parámetros de invocación específicos de la tarea (temperature, max_tokens, flags de json mode o web search...). JSON libre: el espacio de parámetros depende del proveedor y lo definirá el puerto LlmProvider en Fase 4. NULL si la tarea usa los defaults del adaptador. */
  params?: Maybe<Scalars['JSON']['output']>;
  /** Proveedor LLM asignado a la tarea (p.ej. "anthropic"). Obligatorio: una tarea sin proveedor no es resoluble. Editable en runtime — cambiarlo redirige la tarea sin tocar código (FR-27). */
  provider: Scalars['GraphQLString']['output'];
  /** Identificador secuencial autoincremental para ordenación interna y referencias legibles. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Nombre único de la tarea de IA (p.ej. "narrative", "peer-curation", "sector-thesis"). Es la clave natural del mapa: el código resuelve proveedor y modelo buscando por este nombre. Único a nivel de base de datos — dos configs para la misma tarea serían ambiguas. Varchar deliberado, no enum (Open Question del design): el catálogo queda abierto hasta Fase 4 y crecerá por fases; se re-evaluará convertirlo en enum cuando el dominio se cierre. */
  task: Scalars['GraphQLString']['output'];
  /** Timestamp de última modificación — el rastro de auditoría de los cambios de proveedor/modelo en runtime (quién redirigió qué tarea y cuándo). */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type GapFinderAiUsage = {
  __typename?: 'GapFinderAiUsage';
  /** Tokens servidos desde prompt cache, tarificados con descuento (ai-price.cachedPerMtok). NULL si el proveedor no soporta cache o no los reportó. Medir el ahorro real del cacheo es parte de la optimización de coste de FR-28. */
  cachedTokens?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Timestamp de la llamada al proveedor LLM. Obligatorio: es el eje temporal de la agregación mensual de gasto y determina qué fila del tarifario versionado (ai-price.validFrom) aplica al cálculo del coste. */
  calledAt: Scalars['GraphQLISODateTime']['output'];
  /** Coste de la llamada en dólares, calculado por el middleware con el tarifario vigente. Decimal[12,6] — desviación deliberada de las familias D4: el coste de una llamada individual es del orden de fracciones de céntimo (p.ej. 0.000450 USD) y con 2 decimales casi todos los apuntes serían 0.00, haciendo inútil la agregación; 6 decimales preservan el detalle por llamada sin perder capacidad para agregados grandes. NULL si el coste no pudo calcularse (sin tarifa vigente para el par provider/model). */
  costUsd?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Timestamp de creación del apunte. Gestionado automáticamente por la auditoría del módulo; en la práctica coincide con calledAt. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp de borrado lógico. NULL indica apunte activo. Un apunte contable no se borra en el flujo normal; solo retención administrativa (D6). */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Identificador interno único del apunte de consumo. UUID v4 generado automáticamente. */
  id: Scalars['ID']['output'];
  /** Tokens de entrada consumidos por la llamada. NULL si el proveedor no los reportó (llamada fallida o API sin métricas). Base del cálculo de coste junto al tarifario. */
  inputTokens?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Modelo concreto usado en la llamada (p.ej. "claude-sonnet-4-5"). Obligatorio: los precios varían por modelo dentro del mismo proveedor, y la config de tareas (ai-task-config) puede cambiar el modelo de una tarea con el tiempo — este campo conserva cuál se usó realmente. */
  model: Scalars['GraphQLString']['output'];
  /** Tokens de salida generados por la llamada. NULL si el proveedor no los reportó. Los tokens de salida suelen costar varias veces más que los de entrada — de ahí la separación. */
  outputTokens?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Versión del prompt usado en la llamada (los prompts viven versionados en contracts/prompts/, PRD §4.6). Permite correlacionar cambios de prompt con cambios de coste o de calidad de salida, y reproduce el contexto exacto de una llamada pasada. NULL si la llamada no usó un prompt versionado. */
  promptVersion?: Maybe<Scalars['GraphQLString']['output']>;
  /** Proveedor LLM llamado (p.ej. "anthropic", "openai"). Obligatorio: primera dimensión de la agregación de gasto y clave (junto a model) contra el tarifario ai-price. */
  provider: Scalars['GraphQLString']['output'];
  /** Identificador secuencial autoincremental para ordenación cronológica interna y referencias legibles. */
  rowId: Scalars['GraphQLInt']['output'];
  studyRun?: Maybe<GapFinderStudyRun>;
  /** FK opcional a la ejecución de estudio que originó la llamada. NULLABLE a propósito: no todo consumo de IA ocurre dentro de un estudio — los crons de sentimiento, la curación periódica de peers o el triaje de ideas llaman al LLM sin study-run asociado. Cuando existe, permite atribuir el coste total de un estudio concreto (apéndice de datos del informe). Sin navegación inversa en study-run (D5). */
  studyRunId?: Maybe<Scalars['ID']['output']>;
  /** Tarea de IA que originó la llamada (p.ej. "narrative", "peer-curation", "sector-thesis"). Referencia informativa a ai-task-config.task (no FK: el apunte contable debe sobrevivir aunque la tarea se renombre o borre del catálogo). Indexada: es el eje principal de la vista de gasto mensual de FR-28 — ¿qué tarea se está comiendo el presupuesto? */
  task: Scalars['GraphQLString']['output'];
  /** Timestamp de última modificación. En un log contable append-only no debería cambiar tras la creación; se mantiene por consistencia con la arquitectura Aurora. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type GapFinderAnalystEstimate = {
  __typename?: 'GapFinderAnalystEstimate';
  /** Número de analistas cuyas estimaciones componen este vintage (renombrado de n_analysts del PRD por D7: se prefiere el nombre semántico al literal de la columna SQL). Usado para ponderar la fiabilidad del consenso: una estimación de 20 analistas pesa distinto que una de 2. NULL si el proveedor no reporta el tamaño del panel. */
  analystCount?: Maybe<Scalars['GraphQLInt']['output']>;
  company?: Maybe<GapFinderCompany>;
  /** FK a la empresa sobre la que se hizo la estimación. Indexado: es el filtro habitual para reconstruir la serie histórica de vintages de una empresa. */
  companyId: Scalars['ID']['output'];
  /** Timestamp de creación del registro. Gestionado automáticamente por la auditoría del módulo; en una serie append-only equivale de facto al momento de captura del vintage. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp de borrado lógico. NULL indica vintage activo. El borrado (delete/deleteById) se mantiene disponible como corrección administrativa ante una captura errónea (D6); no forma parte del flujo normal de la serie. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Beneficio por acción (earnings per share) estimado para targetFiscalYear. A diferencia de revenueEstimate (magnitud absoluta de empresa), eps es un valor por acción del orden de unidades o decenas; se trata como la familia "precios" de D4 (decimal[12,4]) por ser un importe monetario pequeño con precisión de céntimos de céntimo, igual que fairValue o price en study. NULL si el proveedor no publicó estimación de EPS en este vintage. */
  epsEstimate?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Fecha en que se capturó esta estimación concreta — el "vintage". Es la clave temporal de la serie append-only: dos filas con el mismo companyId y targetFiscalYear pero distinto estimateDate son dos vintages distintos, ambos válidos y conservados (ADR-004). */
  estimateDate: Scalars['GraphQLISODateTime']['output'];
  /** Identificador interno único del vintage de estimación. UUID v4 generado automáticamente. */
  id: Scalars['ID']['output'];
  /** Ingresos estimados para targetFiscalYear en la divisa de reporte de la empresa. Magnitud financiera absoluta (D4): decimal[18,2]. NULL si el proveedor no publicó estimación de ingresos en este vintage. */
  revenueEstimate?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Extremo alto del rango de estimaciones de ingresos entre los analistas cubiertos en este vintage. Junto con revenueEstimateLow, permite medir la dispersión (consenso vs. desacuerdo) del panel de analistas. NULL si el proveedor no reporta rango. */
  revenueEstimateHigh?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Extremo bajo del rango de estimaciones de ingresos entre los analistas cubiertos en este vintage. NULL si el proveedor no reporta rango. */
  revenueEstimateLow?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Identificador secuencial autoincremental para ordenación cronológica interna y referencias legibles. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Identificador del adaptador o proveedor de datos que capturó este vintage (p.ej. "fmp"). Referencia informativa a gap-finder/source-registry.code; deliberadamente NO es FK: el vintage debe sobrevivir aunque la fuente se dé de baja del registro. */
  source?: Maybe<Scalars['GraphQLString']['output']>;
  /** Año fiscal que la estimación proyecta (p.ej. una estimación hecha en 2024 puede proyectar el fiscalYear 2025). No confundir con estimateDate: este campo es el año objeto de la predicción, no cuándo se hizo. */
  targetFiscalYear: Scalars['GraphQLInt']['output'];
  /** Timestamp de última modificación del registro. En la práctica no debería cambiar tras la creación (append-only), pero se mantiene por consistencia con la arquitectura Aurora. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type GapFinderAnnualFinancial = {
  __typename?: 'GapFinderAnnualFinancial';
  /** Caja y equivalentes de caja al cierre del ejercicio. Usado para calcular netDebt y para evaluar la liquidez de la empresa. NULL si no se ha ingerido. */
  cash?: Maybe<Scalars['GraphQLFloat']['output']>;
  company?: Maybe<GapFinderCompany>;
  /** FK a la empresa dueña de esta serie de fundamentales. Forma parte del índice único compuesto (companyId, fiscalYear) declarado en el campo fiscalYear; no lleva índice propio adicional porque el compuesto ya cubre las búsquedas por sola empresa (prefijo izquierdo del índice). */
  companyId: Scalars['ID']['output'];
  /** Timestamp de creación del registro. Gestionado automáticamente por la auditoría del módulo (distinto de ingestedAt, que es un dato de dominio). */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp de borrado lógico. NULL indica fila activa. Se conserva por defecto para no perder el histórico de revisiones de un mismo año fiscal. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Beneficio operativo (antes de intereses e impuestos, después de depreciación y amortización) del ejercicio. Complementa a ebitda para evaluar la carga real de amortización del negocio. NULL si no se ha ingerido. */
  ebit?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Beneficio antes de intereses, impuestos, depreciación y amortización del ejercicio. Base habitual del múltiplo EV/EBITDA usado en study. NULL si no se ha ingerido. */
  ebitda?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Margen EBITDA del ejercicio (ebitda / revenue), expresado como ratio. NULL si no se ha ingerido. */
  ebitdaMargin?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Patrimonio neto (equity) al cierre del ejercicio. Base de debt_equity y de roe. NULL si no se ha ingerido. */
  equity?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Flujo de caja libre (free cash flow) del ejercicio. Métrica central del baremo de valoración (p_fcf, fcf_yield en study): mide caja generada tras capex, menos manipulable contablemente que el beneficio neto. NULL si no se ha ingerido. */
  fcf?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Fecha en que la empresa publicó públicamente estos fundamentales (fecha del 10-K/20-F ante el regulador), no la fecha en que gap-finder los ingirió. Es el dato "point-in-time" que exige FR-31 para el backtesting (gap G9): sin esta fecha no se puede saber si, en una fecha pasada dada, este fundamental ya era público o todavía no (look-ahead bias). NULL si el dato se cargó sin metadato de publicación (p.ej. carga manual inicial); el motor de backtesting (fase posterior) debe tratar NULL como "fecha de publicación desconocida", no como "publicado inmediatamente". OJO: la columna es timestamptz bajo el capó (el CLI mapea date→timestamptz): las comparaciones point-in-time (filingDate ≤ asOf) exigen que el escritor normalice a un instante canónico (medianoche UTC). Briefing CLI pendiente para emitir pg date nativo. NOTA sobre el typo del PRD: ver descripción del módulo. */
  filingDate?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Fecha de cierre del periodo fiscal al que corresponden estos fundamentales (p.ej. "2023-09-30"), capturada del campo `date` del statement de origen (FMP). Distinta de filingDate (fecha de PUBLICACIÓN del 10-K/20-F, normalmente meses después del cierre) y de fiscalYear (el año fiscal como entero, clave natural de la serie): fiscalPeriodEnd es el día exacto de cierre, no el año ni la publicación. Es la fecha contra la que se resuelve el tipo de cambio point-in-time (gap-finder-fx-normalization, Fase 2b): la tasa aplicable a un ejercicio es la del día hábil inmediatamente anterior o igual a este cierre, nunca la tasa de hoy sobre un dato histórico. NULL si el dato se cargó sin metadato de cierre (p.ej. carga manual inicial); el motor de normalización de divisa debe tratar NULL como "cierre fiscal desconocido" y degradar ese punto en vez de inventar una fecha. OJO: la columna es timestamptz bajo el capó (el CLI mapea date→timestamptz): las comparaciones point-in-time exigen que el escritor normalice a un instante canónico (medianoche UTC), mismo gotcha ya documentado en filingDate. Briefing CLI pendiente para emitir pg date nativo (compartido con filingDate). */
  fiscalPeriodEnd?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Año fiscal (según fiscalYearEnd de la empresa, no necesariamente año natural) al que corresponden estos fundamentales. Junto con companyId forma la clave natural de la serie: la base de datos rechaza una segunda fila para el mismo (companyId, fiscalYear), reflejando que financials_annual se refresca (una fila por año-empresa) y no es un snapshot append-only. */
  fiscalYear: Scalars['GraphQLInt']['output'];
  /** Margen bruto del ejercicio (gross profit / revenue), expresado como ratio. Familia de múltiplos/ratios (D4): decimal[10,4]. NULL si no se ha ingerido o no es aplicable al modelo de negocio. */
  grossMargin?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Identificador interno único de la fila de fundamentales anuales. UUID v4 generado automáticamente (la tabla original del PRD usa PK compuesta companyId+fiscalYear; D2 traduce esto a id uuid + índice único compuesto, primer uso de indexFields en el proyecto). */
  id: Scalars['ID']['output'];
  /** Timestamp en que esta fila fue escrita por el proceso de ingesta (distinto de filingDate: aquí es cuándo gap-finder se enteró del dato, no cuándo la empresa lo publicó). Obligatorio: toda ingesta debe declarar cuándo ocurrió, para poder auditar la frescura de los datos usados en cada study. */
  ingestedAt: Scalars['GraphQLISODateTime']['output'];
  /** Deuda financiera neta (deuda total menos caja y equivalentes) al cierre del ejercicio. Base de net_debt_ebitda, el ratio de apalancamiento más usado en el baremo de valoración. NULL si no se ha ingerido. */
  netDebt?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Beneficio neto atribuible del ejercicio. Base de netMargin y de comparativas de rentabilidad final. NULL si no se ha ingerido. */
  netIncome?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Margen neto del ejercicio (netIncome / revenue), expresado como ratio. NULL si no se ha ingerido. */
  netMargin?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Divisa del ESTADO FINANCIERO de este ejercicio (código ISO 4217, p.ej. "JPY", "USD"), capturada del campo reportedCurrency del statement de origen (FMP income-statement). ENMIENDA D10 (gap-finder-fx-normalization, hallazgo del smoke): es la divisa AUTORITATIVA para la conversión de FX de este ejercicio — distinta de company.reportingCurrency, que se toma del profile de FMP y para ADRs (empresas extranjeras cotizadas en NYSE/NASDAQ, p.ej. Sony o TSMC) es la divisa de COTIZACIÓN del valor (USD), no la divisa en la que la empresa realmente reporta sus cuentas. El ensamblador del motor (engine-input.assembler.ts) hila la divisa de cada punto anual desde ESTE campo, usando company.reportingCurrency solo como fallback cuando esta fila no lo tenga capturado (backfills antiguos). NULL si el dato se cargó sin metadato de divisa (p.ej. carga manual inicial o ingesta previa a esta enmienda). */
  reportedCurrency?: Maybe<Scalars['GraphQLString']['output']>;
  /** Ingresos totales del ejercicio, en la divisa de reporte de la empresa (company.reportingCurrency). NULL si el dato aún no se ha ingerido para este año. Magnitud financiera absoluta (D4): decimal[18,2] cubre cifras de hasta billones con céntimos. */
  revenue?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Retorno sobre el patrimonio neto (return on equity) del ejercicio. Complementa a roic con una vista apalancada de la rentabilidad. NULL si no se ha ingerido. */
  roe?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Retorno sobre el capital invertido (return on invested capital) del ejercicio. Métrica de calidad del negocio usada en el baremo para distinguir crecimiento rentable de crecimiento destructor de valor. NULL si no se ha ingerido. */
  roic?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Identificador secuencial autoincremental para ordenación cronológica interna y referencias legibles. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Número de acciones en circulación al cierre del ejercicio. Base para calcular market_cap y eps a partir de netIncome. Se modela como decimal (no int) porque algunas fuentes reportan cifras diluidas con fracciones. NULL si no se ha ingerido. */
  sharesOutstanding?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Identificador del adaptador o proveedor de datos que ingirió esta fila (p.ej. "fmp", "manual", "sec-edgar"). Referencia informativa a gap-finder/source-registry.code; deliberadamente NO es FK: la fila debe sobrevivir aunque la fuente se dé de baja del registro. */
  source?: Maybe<Scalars['GraphQLString']['output']>;
  /** Deuda financiera total (corto + largo plazo) al cierre del ejercicio. Base de debt_equity y de la evaluación de apalancamiento en el baremo. NULL si no se ha ingerido. */
  totalDebt?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Timestamp de la última modificación del registro (p.ej. al refrescar los fundamentales de un año ya cargado). */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type GapFinderBacktestResult = {
  __typename?: 'GapFinderBacktestResult';
  /** Fecha de corte de la simulación — la "fecha de conocimiento" del walk-forward: el veredicto de esta fila se calculó usando exclusivamente datos que eran públicos en asOf (filingDate ≤ asOf, FR-31), nunca información posterior (look-ahead bias). El runner avanza asOf trimestre a trimestre según backtest-run.rebalance. OJO: la columna es timestamptz bajo el capó (el CLI mapea date→timestamptz): el runner debe normalizar asOf a un instante canónico (medianoche UTC) para que la unicidad "por corte" del índice compuesto se cumpla de verdad. Briefing CLI pendiente para emitir pg date nativo. */
  asOf: Scalars['GraphQLISODateTime']['output'];
  backtestRun?: Maybe<GapFinderBacktestRun>;
  /** FK al run de backtest al que pertenece el resultado. Forma parte del índice único compuesto (backtestRunId, asOf, companyId) declarado en companyId; no lleva índice propio adicional porque el compuesto ya cubre las consultas por run (prefijo izquierdo). Expuesto en el detalle del run vía la navegación inversa backtestResults (D5). */
  backtestRunId: Scalars['ID']['output'];
  company?: Maybe<GapFinderCompany>;
  /** FK a la empresa evaluada en esta fecha de corte. Cierra la clave natural del resultado: junto con backtestRunId y asOf forma el índice único compuesto — la base de datos rechaza un segundo resultado para la misma terna (un run no evalúa dos veces la misma empresa en el mismo corte). Sin navegación inversa en company (D5). */
  companyId: Scalars['ID']['output'];
  /** Score compuesto del baremo en asOf, el valor continuo del que se deriva verdict. Obligatorio: sin score no hay resultado. Es la variable de los análisis de monotonía por quintiles (el veredicto discreto pierde granularidad). Familia múltiplos/ratios/scores (D4): decimal[10,4]. */
  compositeScore: Scalars['GraphQLFloat']['output'];
  /** Timestamp de creación del resultado (cuando el runner evaluó el corte). Gestionado automáticamente por la auditoría del módulo. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp de borrado lógico. NULL indica resultado activo. El borrado se reserva a la invalidación administrativa de un run defectuoso completo (D6). */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Retorno del activo en los 6 meses POSTERIORES a asOf, como porcentaje. NULL hasta que el horizonte madura (asOf + 6 meses aún no ha llegado o los precios no se han computado). La "respuesta corta" del backtest al veredicto. Familia porcentajes/retornos (D4): decimal[8,4]. */
  fwdReturn6M?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Retorno del activo a 12 meses desde asOf. NULL hasta que el horizonte madura. El horizonte de referencia (coincide con las referencias de sector y mercado). */
  fwdReturn12M?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Retorno del activo a 24 meses desde asOf. NULL hasta que el horizonte madura. El horizonte largo: las tesis de infravaloración suelen tardar más de un año en cerrarse (ventana coherente con ADR-012). */
  fwdReturn24M?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Identificador interno único del resultado. UUID v4 generado automáticamente (el PRD usa PK compuesta runId+asOf+companyId; D2 la traduce a id uuid + índice único compuesto). */
  id: Scalars['ID']['output'];
  /** Retorno del índice de mercado en los 12 meses posteriores a asOf. La segunda referencia del análisis (par de sectorReturn12m). NULL hasta que madura el horizonte. */
  marketReturn12M?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Identificador secuencial autoincremental para ordenación cronológica interna y referencias legibles. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Retorno del sector del activo en los 12 meses posteriores a asOf. Contextualiza fwdReturn12m: un +30% cuando el sector hizo +40% es alfa negativa. NULL hasta que madura el horizonte o si no hay referencia sectorial disponible para el período histórico. */
  sectorReturn12M?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Timestamp de última modificación — en la práctica, el relleno de los retornos forward al madurar cada horizonte. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Veredicto que el baremo habría emitido en asOf, con los mismos 5 niveles que study.verdict (es literalmente el mismo baremo ejecutado retrospectivamente; los dominios deben mantenerse en lockstep). El análisis de calibración cruza este veredicto con los retornos forward: ¿las HIGHLY_UNDERVALUED de hace 5 años batieron de verdad al resto? Valores UPPERCASE (D3), mapeo lowercase en la frontera n8n (Fase 5). */
  verdict: GapFinderBacktestResultVerdictEnum;
};

export enum GapFinderBacktestResultVerdictEnum {
  FAIRLY_VALUED = 'FAIRLY_VALUED',
  HIGHLY_OVERVALUED = 'HIGHLY_OVERVALUED',
  HIGHLY_UNDERVALUED = 'HIGHLY_UNDERVALUED',
  OVERVALUED = 'OVERVALUED',
  UNDERVALUED = 'UNDERVALUED'
}

export type GapFinderBacktestRun = {
  __typename?: 'GapFinderBacktestRun';
  /** Navegación inversa hacia los resultados del run (D5: composición real — el detalle del run muestra su matriz de veredictos por trimestre y empresa, base del análisis de monotonía y spread de fases posteriores). */
  backtestResults?: Maybe<Array<Maybe<GapFinderBacktestResult>>>;
  /** Timestamp de creación del run. Gestionado automáticamente por la auditoría del módulo. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Cursor de progreso del walk-forward en curso cuando status es RUNNING (p.ej. "2018-Q1 · 12/320"). Deliberadamente varchar y NO enum como study-run.currentStep: study-run tiene un pipeline de pasos FIJOS y enumerables (INGESTION, PEERS, CALCULATION...), pero un backtest no tiene una secuencia de pasos cerrada — su progreso es un cursor libre (trimestre, empresa) que avanza sobre el producto cartesiano asOf × universo, cuyo tamaño y orden dependen de los parámetros del run (periodStart/periodEnd/rebalance/universe). Un enum forzaría a enumerar de antemano algo que varía por run. NULL cuando el run no está en ejecución (QUEUED, DONE, FAILED). */
  currentStep?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp de borrado lógico. NULL indica run activo. Los runs históricos se conservan: son la evidencia de la calibración del baremo a lo largo de sus versiones. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Versión del motor de cálculo (baremo) con la que se ejecutó la simulación, en formato semver (p.ej. "1.0.0"). Obligatoria e indexada: es la clave de comparabilidad de FR-34 — los resultados de dos runs solo se comparan entre sí si comparten engineVersion, porque un cambio en pesos o umbrales del baremo altera los scores de forma no comparable. El listado filtra por versión para agrupar simulaciones equivalentes. */
  engineVersion: Scalars['GraphQLString']['output'];
  /** Mensaje o traza del error de infraestructura que abortó la ejecución (BD caída, excepción no controlada). NULL salvo en status FAILED. Un corte (asOf, empresa) que el motor no puede computar (NOT_RATED) no aterriza aquí: el runner lo salta y continúa (design D2), este campo es solo para el fallo del run completo. */
  error?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp de finalización (transición a DONE o FAILED). NULL mientras el run sigue en QUEUED o RUNNING. La diferencia finishedAt − startedAt mide la duración total de la simulación walk-forward. */
  finishedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Identificador interno único del run de backtest. UUID v4 generado automáticamente. Referenciado por backtest-result (backtestRunId). */
  id: Scalars['ID']['output'];
  /** Parámetros adicionales de la simulación (pesos del baremo si se sobreescriben, filtros de liquidez, tamaño mínimo de peer group...). JSON libre porque el espacio de parámetros lo definirá el runner en Fase 3b; registrarlos aquí hace cada run reproducible. NULL si el run usó la configuración por defecto del motor. */
  params?: Maybe<Scalars['JSON']['output']>;
  /** Fecha de fin del período simulado. Debe dejar margen para que maduren los retornos forward de los últimos asOf (un resultado con asOf a 6 meses del final solo podrá rellenar fwdReturn6m). */
  periodEnd: Scalars['GraphQLISODateTime']['output'];
  /** Fecha de inicio del período simulado. Obligatoria: define, junto a periodEnd, la ventana walk-forward sobre la que el runner itera trimestre a trimestre. */
  periodStart: Scalars['GraphQLISODateTime']['output'];
  /** Frecuencia de re-evaluación del universo durante la simulación (p.ej. "QUARTERLY": el runner recalcula veredictos cada trimestre). Deliberadamente varchar y no enum: el PRD solo declara el default trimestral sin cerrar el dominio de frecuencias — se promoverá a enum cuando la Fase 3b defina las cadencias soportadas (mismo criterio que special-situation.status). */
  rebalance: Scalars['GraphQLString']['output'];
  /** Identificador secuencial autoincremental para ordenación cronológica interna y referencias legibles. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp de arranque del run. Obligatorio como en study-run: todo run nace con su marca temporal de inicio, base para medir la duración total del walk-forward. */
  startedAt: Scalars['GraphQLISODateTime']['output'];
  /** Estado de la ejecución del backtest walk-forward. QUEUED: encolado, pendiente de arrancar. RUNNING: en ejecución (ver currentStep). DONE: completado con éxito (backtestResults poblados). FAILED: abortado por un error de infraestructura (ver error) — un run con corte(s) sin veredicto por falta de datos NO es FAILED, es un skip normal del runner (design D2). Espeja el bloque de estado de study-run (design D8) para que la ejecución sea observable y gestionable. Indexado para los filtros del panel de monitorización (runs en curso, fallos pendientes). */
  status: GapFinderBacktestRunStatusEnum;
  /** Descripción del universo de empresas simulado (p.ej. "S&P 500 constituyentes históricos 2016-2024, incluidas deslistadas"). Debe incluir las empresas DESLISTADAS durante el período: excluirlas introduce sesgo de supervivencia (solo sobreviven las que fueron bien) y infla artificialmente los retornos del backtest. */
  universe: Scalars['GraphQLString']['output'];
  /** Timestamp de la última modificación del registro. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export enum GapFinderBacktestRunStatusEnum {
  DONE = 'DONE',
  FAILED = 'FAILED',
  QUEUED = 'QUEUED',
  RUNNING = 'RUNNING'
}

export type GapFinderClosePositionInput = {
  eventDate: Scalars['GraphQLISODateTime']['input'];
  /** Required only when `exitReason` is KILL_CRITERION. */
  exitKillCriterion?: InputMaybe<Scalars['GraphQLString']['input']>;
  exitPrice: Scalars['GraphQLFloat']['input'];
  /** All SIX schema exit reasons are valid (design D6 — the mockup shows five, the schema wins). */
  exitReason: GapFinderPositionExitReasonEnum;
  positionId: Scalars['ID']['input'];
};

export type GapFinderClosePositionResponse = {
  __typename?: 'GapFinderClosePositionResponse';
  positionId: Scalars['ID']['output'];
  realizedPnl: Scalars['GraphQLFloat']['output'];
  realizedPnlPct: Scalars['GraphQLFloat']['output'];
  status: GapFinderPositionStatusEnum;
};

export type GapFinderCompany = {
  __typename?: 'GapFinderCompany';
  /** Central Index Key asignado por la SEC (EDGAR) a la empresa emisora. Identificador regulatorio estable que sobrevive a cambios de ticker y de nombre; permite reconciliar la empresa con filings SEC incluso tras un delisting o relisting (gap G1). NULL si la empresa no cotiza en un mercado bajo jurisdicción SEC. */
  cik?: Maybe<Scalars['GraphQLString']['output']>;
  /** País de domicilio fiscal o de cotización principal de la empresa (texto libre, no es una FK a common/country: el dominio de análisis financiero no necesita la jerarquía administrativa completa de ese módulo, solo una etiqueta para filtrar y agrupar). NULL si no se ha determinado. */
  country?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp de creación del registro de empresa. Gestionado automáticamente por la auditoría del módulo. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp de borrado lógico. NULL indica empresa activa. Preserva el histórico aunque la empresa deje de seguirse activamente (delisting), ya que sigue siendo el ancla de estudios y decisiones pasadas. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Mes (y opcionalmente día) de cierre del ejercicio fiscal de la empresa, en formato corto (p.ej. "12-31", "03-31"). Necesario porque no todas las empresas cierran en diciembre; sin este dato, comparar fiscalYear entre empresas de financials_annual podría alinear periodos que en realidad no son comparables. NULL si no se ha determinado. */
  fiscalYearEnd?: Maybe<Scalars['GraphQLString']['output']>;
  /** Identificador interno único de la empresa. UUID v4 generado automáticamente. Es la clave primaria estable que referencian todos los demás módulos del BC (ticker-history, peer-group, annual-financial, analyst-estimate, market-share, decision, position...); nunca cambia aunque el ticker sí lo haga. */
  id: Scalars['ID']['output'];
  /** Industria específica dentro del sector (nivel de detalle mayor que sector, p.ej. sector "Technology" / industria "Semiconductors"). Afina la selección de peers cuando el sector es demasiado amplio para ser comparable. NULL si no se ha clasificado. */
  industry?: Maybe<Scalars['GraphQLString']['output']>;
  /** International Securities Identification Number (ISO 6166) del valor. Identificador global independiente del exchange o del ticker local, útil para empresas que cotizan en varias plazas con tickers distintos. NULL si no se ha capturado todavía. */
  isin?: Maybe<Scalars['GraphQLString']['output']>;
  /** Razón social o nombre comercial de la empresa. NULL indica que la ficha se creó a partir del ticker y aún no se ha enriquecido con datos de identidad (la ingesta puede completar este campo en una segunda pasada). */
  name?: Maybe<Scalars['GraphQLString']['output']>;
  /** Código de divisa (ISO 4217, p.ej. "USD", "EUR") en que la empresa reporta sus estados financieros. Determina cómo se interpretan los importes absolutos de annual-financial y evita comparar cifras de empresas que reportan en divisas distintas sin conversión. NULL si no se ha determinado. */
  reportingCurrency?: Maybe<Scalars['GraphQLString']['output']>;
  /** Identificador secuencial autoincremental. Uso interno para ordenación cronológica de altas y referencias legibles en depuración. No se expone como clave de negocio. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Sector económico (GICS o equivalente) al que pertenece la empresa. Usado para calcular el sentimiento de sector (sentiment-snapshot con scope SECTOR) y para comparativas de múltiplos sectoriales en el estudio. NULL si aún no se ha clasificado. */
  sector?: Maybe<Scalars['GraphQLString']['output']>;
  /** Símbolo bursátil vigente de la empresa (p.ej. "ONDS"). Único a nivel de base de datos: es el punto de entrada habitual del usuario (crea/busca un estudio por ticker), pero al ser mutable en el tiempo su historial de cambios se registra en ticker-history en vez de sobrescribirse sin rastro. */
  ticker: Scalars['GraphQLString']['output'];
  /** Navegación inversa hacia el historial de tickers de la empresa (D5: única navegación inversa declarada para company; el resto de ~10 módulos que referencian companyId no la necesitan y engordarían el tipo GraphQL sin un consumidor real). La pantalla de detalle de company la usa para mostrar la traza completa de cambios de símbolo. */
  tickerHistory?: Maybe<Array<Maybe<GapFinderTickerHistory>>>;
  /** Timestamp de la última modificación del registro. Se actualiza cuando se enriquece la ficha (nombre, sector, identificadores regulatorios...). */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type GapFinderCreateAiPriceInput = {
  cachedPerMtok?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id: Scalars['ID']['input'];
  inputPerMtok?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  model: Scalars['GraphQLString']['input'];
  outputPerMtok?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  provider: Scalars['GraphQLString']['input'];
  validFrom: Scalars['GraphQLISODateTime']['input'];
};

export type GapFinderCreateAiTaskConfigInput = {
  fallback?: InputMaybe<Scalars['JSON']['input']>;
  id: Scalars['ID']['input'];
  model: Scalars['GraphQLString']['input'];
  params?: InputMaybe<Scalars['JSON']['input']>;
  provider: Scalars['GraphQLString']['input'];
  task: Scalars['GraphQLString']['input'];
};

export type GapFinderCreateAiUsageInput = {
  cachedTokens?: InputMaybe<Scalars['GraphQLInt']['input']>;
  calledAt: Scalars['GraphQLISODateTime']['input'];
  costUsd?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id: Scalars['ID']['input'];
  inputTokens?: InputMaybe<Scalars['GraphQLInt']['input']>;
  model: Scalars['GraphQLString']['input'];
  outputTokens?: InputMaybe<Scalars['GraphQLInt']['input']>;
  promptVersion?: InputMaybe<Scalars['GraphQLString']['input']>;
  provider: Scalars['GraphQLString']['input'];
  studyRunId?: InputMaybe<Scalars['ID']['input']>;
  task: Scalars['GraphQLString']['input'];
};

export type GapFinderCreateAnalystEstimateInput = {
  analystCount?: InputMaybe<Scalars['GraphQLInt']['input']>;
  companyId: Scalars['ID']['input'];
  epsEstimate?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  estimateDate: Scalars['GraphQLISODateTime']['input'];
  id: Scalars['ID']['input'];
  revenueEstimate?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  revenueEstimateHigh?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  revenueEstimateLow?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  source?: InputMaybe<Scalars['GraphQLString']['input']>;
  targetFiscalYear: Scalars['GraphQLInt']['input'];
};

export type GapFinderCreateAnnualFinancialInput = {
  cash?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  companyId: Scalars['ID']['input'];
  ebit?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  ebitda?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  ebitdaMargin?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  equity?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fcf?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  filingDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  fiscalPeriodEnd?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  fiscalYear: Scalars['GraphQLInt']['input'];
  grossMargin?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id: Scalars['ID']['input'];
  ingestedAt: Scalars['GraphQLISODateTime']['input'];
  netDebt?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  netIncome?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  netMargin?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  reportedCurrency?: InputMaybe<Scalars['GraphQLString']['input']>;
  revenue?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  roe?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  roic?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  sharesOutstanding?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  source?: InputMaybe<Scalars['GraphQLString']['input']>;
  totalDebt?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type GapFinderCreateBacktestResultInput = {
  asOf: Scalars['GraphQLISODateTime']['input'];
  backtestRunId: Scalars['ID']['input'];
  companyId: Scalars['ID']['input'];
  compositeScore: Scalars['GraphQLFloat']['input'];
  fwdReturn6M?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fwdReturn12M?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fwdReturn24M?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id: Scalars['ID']['input'];
  marketReturn12M?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  sectorReturn12M?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  verdict: GapFinderBacktestResultVerdictEnum;
};

export type GapFinderCreateBacktestRunInput = {
  currentStep?: InputMaybe<Scalars['GraphQLString']['input']>;
  engineVersion: Scalars['GraphQLString']['input'];
  error?: InputMaybe<Scalars['GraphQLString']['input']>;
  finishedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  params?: InputMaybe<Scalars['JSON']['input']>;
  periodEnd: Scalars['GraphQLISODateTime']['input'];
  periodStart: Scalars['GraphQLISODateTime']['input'];
  rebalance: Scalars['GraphQLString']['input'];
  startedAt: Scalars['GraphQLISODateTime']['input'];
  status: GapFinderBacktestRunStatusEnum;
  universe: Scalars['GraphQLString']['input'];
};

export type GapFinderCreateCompanyInput = {
  cik?: InputMaybe<Scalars['GraphQLString']['input']>;
  country?: InputMaybe<Scalars['GraphQLString']['input']>;
  fiscalYearEnd?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  industry?: InputMaybe<Scalars['GraphQLString']['input']>;
  isin?: InputMaybe<Scalars['GraphQLString']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  reportingCurrency?: InputMaybe<Scalars['GraphQLString']['input']>;
  sector?: InputMaybe<Scalars['GraphQLString']['input']>;
  ticker: Scalars['GraphQLString']['input'];
};

export type GapFinderCreateDecisionInput = {
  benchmarkMarket?: InputMaybe<Scalars['GraphQLString']['input']>;
  benchmarkSector?: InputMaybe<Scalars['GraphQLString']['input']>;
  comment: Scalars['GraphQLString']['input'];
  companyId: Scalars['ID']['input'];
  discardCategory?: InputMaybe<GapFinderDecisionDiscardCategoryEnum>;
  id: Scalars['ID']['input'];
  interestPriceHigh?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  interestPriceLow?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  killCriteria?: InputMaybe<Scalars['JSON']['input']>;
  outcome: GapFinderDecisionOutcomeEnum;
  ownThesis?: InputMaybe<Scalars['GraphQLString']['input']>;
  priceAtDecision: Scalars['GraphQLFloat']['input'];
  studyId: Scalars['ID']['input'];
  waitKind?: InputMaybe<GapFinderDecisionWaitKindEnum>;
};

export type GapFinderCreateDecisionReviewInput = {
  alphaVsMarketPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  alphaVsSectorPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  assetReturnPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  computedAt: Scalars['GraphQLISODateTime']['input'];
  decisionId: Scalars['ID']['input'];
  horizonMonths: Scalars['GraphQLInt']['input'];
  id: Scalars['ID']['input'];
  marketReturnPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  rangeReached?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  sectorReturnPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type GapFinderCreateFxRateInput = {
  baseCurrency: Scalars['GraphQLString']['input'];
  id: Scalars['ID']['input'];
  ingestedAt: Scalars['GraphQLISODateTime']['input'];
  quoteCurrency: Scalars['GraphQLString']['input'];
  rate: Scalars['GraphQLFloat']['input'];
  rateDate: Scalars['GraphQLISODateTime']['input'];
  source?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type GapFinderCreateHistoricalPriceInput = {
  close: Scalars['GraphQLFloat']['input'];
  companyId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  ingestedAt: Scalars['GraphQLISODateTime']['input'];
  marketCap?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  priceDate: Scalars['GraphQLISODateTime']['input'];
  source?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type GapFinderCreateIngestionQuarantineInput = {
  id: Scalars['ID']['input'];
  isResolved: Scalars['GraphQLBoolean']['input'];
  payload: Scalars['JSON']['input'];
  ruleViolated: Scalars['GraphQLString']['input'];
  source: Scalars['GraphQLString']['input'];
};

export type GapFinderCreateInvestmentIdeaInput = {
  action: GapFinderInvestmentIdeaActionEnum;
  capturedAt: Scalars['GraphQLISODateTime']['input'];
  discardCategory?: InputMaybe<GapFinderInvestmentIdeaDiscardCategoryEnum>;
  discardComment?: InputMaybe<Scalars['GraphQLString']['input']>;
  discardedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  investor?: InputMaybe<Scalars['GraphQLString']['input']>;
  isStudied: Scalars['GraphQLBoolean']['input'];
  raw?: InputMaybe<Scalars['JSON']['input']>;
  source: Scalars['GraphQLString']['input'];
  ticker: Scalars['GraphQLString']['input'];
};

export type GapFinderCreateMarketShareInput = {
  companyId: Scalars['ID']['input'];
  engineVersion: Scalars['GraphQLString']['input'];
  fiscalYear: Scalars['GraphQLInt']['input'];
  id: Scalars['ID']['input'];
  peerGroupHash: Scalars['GraphQLString']['input'];
  revenueSharePct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type GapFinderCreatePeerGroupInput = {
  companyId: Scalars['ID']['input'];
  curationReason?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  peerCompanyId: Scalars['ID']['input'];
  source: GapFinderPeerGroupSourceEnum;
};

export type GapFinderCreatePositionEventInput = {
  eventDate: Scalars['GraphQLISODateTime']['input'];
  id: Scalars['ID']['input'];
  kind: GapFinderPositionEventKindEnum;
  positionId: Scalars['ID']['input'];
  price: Scalars['GraphQLFloat']['input'];
  quantity: Scalars['GraphQLFloat']['input'];
};

export type GapFinderCreatePositionInput = {
  alphaVsMarketPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  alphaVsSectorPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  benchmarkMarketReturnPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  benchmarkSectorReturnPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  closedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  companyId: Scalars['ID']['input'];
  decisionId: Scalars['ID']['input'];
  exitKillCriterion?: InputMaybe<Scalars['GraphQLString']['input']>;
  exitReason?: InputMaybe<GapFinderPositionExitReasonEnum>;
  id: Scalars['ID']['input'];
  openedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  realizedPnl?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  realizedPnlPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  status: GapFinderPositionStatusEnum;
};

export type GapFinderCreateSentimentSnapshotInput = {
  aaiiSpread?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  breadthPctAbove200Ma?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  compositeScore?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  daysToCover?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  etfFlows1M?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  hySpread?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id: Scalars['ID']['input'];
  insiderNetBuys?: InputMaybe<Scalars['GraphQLInt']['input']>;
  ivRank?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mentionVolume?: InputMaybe<Scalars['GraphQLInt']['input']>;
  newsSentiment?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  percentile1Y?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  putCall?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  raw?: InputMaybe<Scalars['JSON']['input']>;
  relStrength3M?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  revisionRatio?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  scope: GapFinderSentimentSnapshotScopeEnum;
  scopeKey: Scalars['GraphQLString']['input'];
  shortInterestPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  snapshotDate: Scalars['GraphQLISODateTime']['input'];
  socialBullRatio?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  vix?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  vixTermRatio?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type GapFinderCreateSourceRegistryInput = {
  capabilities: Scalars['JSON']['input'];
  code: Scalars['GraphQLString']['input'];
  health: GapFinderSourceRegistryHealthEnum;
  id: Scalars['ID']['input'];
  isActive: Scalars['GraphQLBoolean']['input'];
  lastHealthcheck?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  lastLatencyMs?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type GapFinderCreateSpecialSituationInput = {
  companyId: Scalars['ID']['input'];
  detectedDate: Scalars['GraphQLISODateTime']['input'];
  eventDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  sourceUrl?: InputMaybe<Scalars['GraphQLString']['input']>;
  status?: InputMaybe<Scalars['GraphQLString']['input']>;
  summary?: InputMaybe<Scalars['GraphQLString']['input']>;
  type: GapFinderSpecialSituationTypeEnum;
};

export type GapFinderCreateStudyInput = {
  assetSentimentPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  companyId: Scalars['ID']['input'];
  compositeScore: Scalars['GraphQLFloat']['input'];
  debtEquity?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  enterpriseValue?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  evEbitda?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  evSales?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fairValueBase?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fairValueHigh?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fairValueLow?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fcfYield?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fullReport?: InputMaybe<Scalars['JSON']['input']>;
  id: Scalars['ID']['input'];
  interestCoverage?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  marketAvgPe?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  marketCap?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  marketSentimentPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  netDebtEbitda?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  pFcf?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  peFwd?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  peTtm?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  peerMedianEvEbitda?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  peerMedianNetDebtEbitda?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  peerMedianPeFwd?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  peg?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  price: Scalars['GraphQLFloat']['input'];
  sectorAvgPe?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  sectorOutlook?: InputMaybe<Scalars['GraphQLString']['input']>;
  sectorSentimentPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  sentimentContext?: InputMaybe<Scalars['GraphQLString']['input']>;
  studyDate: Scalars['GraphQLISODateTime']['input'];
  thesisSummary?: InputMaybe<Scalars['GraphQLString']['input']>;
  upsideBasePct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  verdict: GapFinderStudyVerdictEnum;
};

export type GapFinderCreateStudyRunInput = {
  currentStep?: InputMaybe<GapFinderStudyRunCurrentStepEnum>;
  error?: InputMaybe<Scalars['GraphQLString']['input']>;
  finishedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  note?: InputMaybe<Scalars['GraphQLString']['input']>;
  origin: GapFinderStudyRunOriginEnum;
  startedAt: Scalars['GraphQLISODateTime']['input'];
  status: GapFinderStudyRunStatusEnum;
  studyId?: InputMaybe<Scalars['ID']['input']>;
  ticker: Scalars['GraphQLString']['input'];
};

export type GapFinderCreateTickerHistoryInput = {
  companyId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  ticker: Scalars['GraphQLString']['input'];
  validFrom: Scalars['GraphQLISODateTime']['input'];
  validTo?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
};

export type GapFinderCreateWatchlistItemInput = {
  companyId: Scalars['ID']['input'];
  decisionId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  nextEarnings?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  status: GapFinderWatchlistItemStatusEnum;
};

/**
 * One backend-native cron (design D5): joined from the in-code catalogue + its key-value stamp. A
 * cron that never ran still appears here (`lastStatus: "unknown"`, `lastRunAt: null`) — never an
 * absent row.
 */
export type GapFinderCronHealth = {
  __typename?: 'GapFinderCronHealth';
  cronExpression: Scalars['GraphQLString']['output'];
  enabled: Scalars['GraphQLBoolean']['output'];
  job: Scalars['GraphQLString']['output'];
  lastResult?: Maybe<Scalars['GraphQLString']['output']>;
  lastRunAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Derived from the `lastResult` prefix: "ok" | "error" | "unknown" (never ran). */
  lastStatus: Scalars['GraphQLString']['output'];
};

export type GapFinderDecision = {
  __typename?: 'GapFinderDecision';
  /** Ticker del índice de mercado fijado como benchmark al decidir (par de benchmarkSector, ADR-012), p.ej. "SPY". Completa el alfa dual del post-mortem: vs sector y vs mercado, mismo período. NULL si no se fijó. */
  benchmarkMarket?: Maybe<Scalars['GraphQLString']['output']>;
  /** Ticker del ETF sectorial fijado como benchmark AL DECIDIR (ADR-012), p.ej. "XLK". Fijarlo en el momento de la decisión (y no al evaluar) evita el sesgo de elegir a posteriori el benchmark que más favorezca al alfa. NULL si no se fijó (el seguimiento sombra solo podrá medir retorno absoluto y vs mercado). */
  benchmarkSector?: Maybe<Scalars['GraphQLString']['output']>;
  /** Motivo escrito de la decisión. SIEMPRE obligatorio (regla de negocio declarada, FR-20): el post-mortem solo funciona si cada decisión dejó registrado su porqué en el momento, con las palabras de entonces. La validación generada rechaza mutaciones sin comment antes de persistir. */
  comment: Scalars['GraphQLString']['output'];
  company?: Maybe<GapFinderCompany>;
  /** FK a la empresa sobre la que se decide. Denormalización deliberada respecto a study.companyId: permite listar el historial de decisiones de una empresa sin pasar por study. Indexada por ese acceso. Sin navegación inversa en company (D5). */
  companyId: Scalars['ID']['output'];
  /** Timestamp de creación de la decisión — el instante desde el que corren los horizontes del seguimiento sombra. Gestionado automáticamente por la auditoría del módulo. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Navegación inversa hacia las revisiones de seguimiento sombra (D5: composición real — la pantalla de detalle de la decisión muestra sus 6/12/24 meses). Cada review registra retorno del activo y alfa dual contra los benchmarks fijados aquí. */
  decisionReviews?: Maybe<Array<Maybe<GapFinderDecisionReview>>>;
  /** Timestamp de borrado lógico. NULL indica decisión activa. Las decisiones no se borran en el flujo normal: son la materia prima del post-mortem. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Categoría estructurada del motivo de descarte; solo aplica cuando outcome es DISCARD (NULL en el resto — la coherencia outcome↔categoría es convención de datos en Fase 1, el enforcement llega con el motor). DEBT: apalancamiento inasumible. MOAT: sin ventaja competitiva defendible. VALUATION: buena empresa, precio sin margen. COMPLEXITY: fuera del círculo de competencia. SECTOR: tesis sectorial adversa. OTHER: motivo no tipificado (detallado en comment). Permite al post-mortem medir el coste de omisión POR CATEGORÍA (FR-25): ¿qué tipo de descarte sale más caro? Valores UPPERCASE (D3), mapeo lowercase en la frontera n8n. */
  discardCategory?: Maybe<GapFinderDecisionDiscardCategoryEnum>;
  /** Identificador interno único de la decisión. UUID v4 generado automáticamente. Referenciado por watchlist-item, position y decision-review — el hilo que une el juicio con su seguimiento. */
  id: Scalars['ID']['output'];
  /** Extremo alto del rango de precio de interés (par de interestPriceLow). El post-mortem de esperas evalúa además si un rango demasiado avaro dejó escapar la oportunidad (FR-25). NULL si no aplica. */
  interestPriceHigh?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Extremo bajo del rango de precio de interés para esperas de valoración (waitKind VALUATION). Cuando el precio entre en [low, high], la watchlist dispara alerta y la decisión se REABRE — nunca se auto-ejecuta (FR-22, fase posterior). NULL si la decisión no es un wait de valoración. Familia precios (D4): decimal[12,4]. */
  interestPriceLow?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Criterios de invalidación de la tesis (FR-23), como array JSON de objetos {criterion, metric?, threshold?, direction?, auto: boolean, triggeredAt?}. Los criterios medibles (metric + threshold + direction, auto true) se vigilan automáticamente contra los datos del sistema en fases posteriores; los no medibles quedan como texto en criterion con auto false (vigilancia manual). triggeredAt se rellena si el criterio llegó a activarse. NULL si no se definieron. Ejemplo: [{"criterion": "ND/EBITDA supera 4x", "metric": "netDebtEbitda", "threshold": 4, "direction": "above", "auto": true}]. */
  killCriteria?: Maybe<Scalars['JSON']['output']>;
  /** Desenlace de la decisión (FR-20). DISCARD: no encaja la tesis — motivo estructurado en discardCategory + comment; entra en seguimiento sombra (¿cuánto costó descartarla?). WAIT: encaja pero se espera — subtipo en waitKind; pasa a watchlist. ENTER: encaja y es el momento — abre una position. Valores UPPERCASE por convención (D3); los literales lowercase del PRD ('discard' | 'wait' | 'enter') son contrato del webhook n8n y se mapean en esa frontera (Fase 5). */
  outcome: GapFinderDecisionOutcomeEnum;
  /** Tesis propia del analista sobre la empresa, en sus términos: qué tiene que pasar para que la inversión funcione. Distinta de comment (el motivo puntual del desenlace) y de study.thesisSummary (la narrativa del motor): esta es la convicción personal contra la que se contrastará el resultado. NULL si no se redactó. */
  ownThesis?: Maybe<Scalars['GraphQLString']['output']>;
  /** Precio de la acción en el momento exacto de decidir. Obligatorio (regla de negocio declarada): es la base del seguimiento sombra (FR-24) — los retornos a 6/12/24 meses de decision-review se miden desde este precio, para TODA decisión, incluidos los descartes. Familia precios (D4): decimal[12,4]. */
  priceAtDecision: Scalars['GraphQLFloat']['output'];
  /** Identificador secuencial autoincremental para ordenación cronológica interna y referencias legibles. */
  rowId: Scalars['GraphQLInt']['output'];
  study?: Maybe<GapFinderStudy>;
  /** FK obligatoria al estudio que motivó la decisión — el ancla point-in-time del juicio (FR-20). NOT NULL a propósito: no existe decisión sin estudio previo; esta restricción es la que permite el post-mortem honesto ("¿qué decía el análisis cuando decidí?") sin sesgo retrospectivo. Sin navegación inversa en study (D5): la relación se consulta desde la decisión. */
  studyId: Scalars['ID']['output'];
  /** Timestamp de la última modificación (p.ej. reapertura por alerta de watchlist, FR-22, o activación de un kill criterion en triggeredAt). */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Subtipo de la espera; solo aplica cuando outcome es WAIT (NULL en el resto). VALUATION: la empresa gusta pero está cara — se registra el rango de interés (interestPriceLow/High) que disparará alerta al alcanzarse (FR-22, fase posterior). TIMING: no es su momento (catalizador pendiente, ciclo adverso) — el qué se espera va en comment. Valores UPPERCASE (D3), mapeo lowercase en la frontera n8n. */
  waitKind?: Maybe<GapFinderDecisionWaitKindEnum>;
};

export enum GapFinderDecisionDiscardCategoryEnum {
  COMPLEXITY = 'COMPLEXITY',
  DEBT = 'DEBT',
  MOAT = 'MOAT',
  OTHER = 'OTHER',
  SECTOR = 'SECTOR',
  VALUATION = 'VALUATION'
}

export enum GapFinderDecisionOutcomeEnum {
  DISCARD = 'DISCARD',
  ENTER = 'ENTER',
  WAIT = 'WAIT'
}

export type GapFinderDecisionReview = {
  __typename?: 'GapFinderDecisionReview';
  /** Alfa contra el mercado: assetReturnPct − marketReturnPct. Completa el alfa dual: batir al sector pero no al mercado cuenta una historia distinta que batir a ambos. NULL si falta algún componente. */
  alphaVsMarketPct?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Alfa contra el sector: assetReturnPct − sectorReturnPct. Aísla si el acierto/error fue selección de valor o simplemente exposición al sector. NULL si falta alguno de los dos componentes. */
  alphaVsSectorPct?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Retorno del activo desde priceAtDecision hasta el horizonte, como porcentaje. Para un descarte, mide el coste de omisión; para una entrada, la calidad del timing. NULL si aún no se pudo computar (activo deslistado, datos no disponibles). Familia porcentajes/retornos (D4): decimal[8,4]. */
  assetReturnPct?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Timestamp en que el cron computó esta revisión. Obligatorio: la review nace computada (no hay filas "pendientes" — la fila se inserta con sus resultados); distingue además recomputaciones administrativas del cómputo original. */
  computedAt: Scalars['GraphQLISODateTime']['output'];
  /** Timestamp de creación del registro. Gestionado automáticamente por la auditoría del módulo; en la práctica coincide con computedAt. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  decision?: Maybe<GapFinderDecision>;
  /** FK a la decisión evaluada. Forma parte del índice único compuesto (decisionId, horizonMonths) declarado en horizonMonths; no lleva índice propio adicional porque el compuesto ya cubre las búsquedas por decisión (prefijo izquierdo). Expuesta en el detalle de decision vía la navegación inversa decisionReviews (D5). */
  decisionId: Scalars['ID']['output'];
  /** Timestamp de borrado lógico. NULL indica review activa. El borrado se reserva a la corrección administrativa (recomputar un horizonte con datos corregidos), no al flujo normal (D6). */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Horizonte de la evaluación en meses: 6, 12 o 24 (ventana máxima de 24 meses, ADR-012). Deliberadamente int y no enum (D3): es un valor cuantitativo, no una categoría — el motor calcula con él (fechas objetivo) y podría ampliarse sin migración de enum. Junto con decisionId forma la clave natural: la base de datos rechaza una segunda review para el mismo (decisionId, horizonMonths). */
  horizonMonths: Scalars['GraphQLInt']['output'];
  /** Identificador interno único de la revisión. UUID v4 generado automáticamente (el PRD usa PK compuesta decisionId+horizonMonths; D2 la traduce a id uuid + índice único compuesto). */
  id: Scalars['ID']['output'];
  /** Retorno del benchmark de mercado (decision.benchmarkMarket) en el mismo período. La segunda vara del alfa dual (FR-25). NULL si no se fijó benchmark de mercado o falta el dato. */
  marketReturnPct?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Solo para decisiones WAIT de valoración: ¿el precio llegó a tocar el rango de interés [interestPriceLow, interestPriceHigh] dentro del horizonte? Mide la eficacia de las esperas y detecta rangos avaros que dejaron escapar la oportunidad (FR-25). NULL cuando la decisión no era un wait de valoración (no aplica). */
  rangeReached?: Maybe<Scalars['GraphQLBoolean']['output']>;
  /** Identificador secuencial autoincremental para ordenación cronológica interna y referencias legibles. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Retorno del benchmark sectorial (decision.benchmarkSector) en el mismo período exacto. NULL si la decisión no fijó benchmark sectorial o el dato no estaba disponible. */
  sectorReturnPct?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Timestamp de última modificación. En una serie append-only no debería cambiar tras la creación; se mantiene por consistencia con la arquitectura Aurora. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export enum GapFinderDecisionWaitKindEnum {
  TIMING = 'TIMING',
  VALUATION = 'VALUATION'
}

export type GapFinderExistingRecentStudy = {
  __typename?: 'GapFinderExistingRecentStudy';
  studyDate: Scalars['GraphQLISODateTime']['output'];
  studyId: Scalars['ID']['output'];
  verdict: GapFinderStudyVerdictEnum;
};

/**
 * The most recent `fx_rate` row for one currency pair: `rateDate` (freshness of the RATE) and
 * `ingestedAt` (freshness of the WRITE) are two distinct freshness signals, both shown.
 */
export type GapFinderFxFreshness = {
  __typename?: 'GapFinderFxFreshness';
  ingestedAt: Scalars['GraphQLISODateTime']['output'];
  pair: Scalars['GraphQLString']['output'];
  rateDate: Scalars['GraphQLISODateTime']['output'];
};

export type GapFinderFxRate = {
  __typename?: 'GapFinderFxRate';
  /** Divisa de origen en formato ISO 4217 (p.ej. "EUR"), la divisa en la que la empresa reporta el ingreso que se va a convertir. Forma parte del índice único compuesto (baseCurrency, quoteCurrency, rateDate) declarado en el campo rateDate; no lleva índice propio porque el compuesto ya cubre las búsquedas por prefijo izquierdo. */
  baseCurrency: Scalars['GraphQLString']['output'];
  /** Timestamp de creación del registro. Gestionado automáticamente por la auditoría del módulo. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp de borrado lógico. NULL indica fila activa en el store de tipos de cambio. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Identificador interno único de la tasa de cambio. UUID v4 generado automáticamente. */
  id: Scalars['ID']['output'];
  /** Timestamp en que esta fila fue escrita por el proceso de ingesta. Obligatorio: toda tasa persistida debe declarar cuándo se resolvió, para poder auditar su frescura frente a la fecha de publicación de FRED (rateDate). */
  ingestedAt: Scalars['GraphQLISODateTime']['output'];
  /** Divisa de comparación en formato ISO 4217 (p.ej. "USD", normalmente igual a COMPARISON_CURRENCY). La tasa expresa cuántas unidades de quoteCurrency equivalen a 1 unidad de baseCurrency. */
  quoteCurrency: Scalars['GraphQLString']['output'];
  /** Tipo de cambio baseCurrency → quoteCurrency vigente en rateDate. 8 decimales porque un par de divisas es un factor de conversión, no una cifra monetaria, y exige más precisión que un decimal[X,2] de importes. */
  rate: Scalars['GraphQLFloat']['output'];
  /** Día hábil (según el calendario de publicación de FRED) al que corresponde la tasa. Junto con baseCurrency y quoteCurrency forma la clave natural que hace la persistencia idempotente (D6 del design) y sirve el lookup point-in-time: la tasa aplicable a una fecha d es la fila con rateDate ≤ d MÁS RECIENTE para el par pedido, nunca una fecha posterior a d. Fines de semana y festivos degradan hacia atrás porque FRED no publica esos días. */
  rateDate: Scalars['GraphQLISODateTime']['output'];
  /** Identificador secuencial autoincremental para ordenación interna y referencias legibles. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Identificador del adaptador o proveedor que ingirió esta tasa (p.ej. "fred"). Referencia informativa a gap-finder/source-registry.code; deliberadamente NO es FK, mismo criterio que annual-financial.source: la fila debe sobrevivir aunque la fuente se dé de baja del registro. */
  source?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp de la última modificación del registro (p.ej. al refrescar rate/ingestedAt en un re-ingest idempotente del mismo par y día). */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type GapFinderHistoricalPrice = {
  __typename?: 'GapFinderHistoricalPrice';
  /** Precio de cierre de la acción en priceDate (FMP, endpoint historical-price-eod). FamiliaPRECIO (D4 del BC), misma escala que study.price: decimal[12,4] cubre penny stocks con 4decimales. Es el dato irrenunciable de la fila — sin cierre no hay observación que persistir. */
  close: Scalars['GraphQLFloat']['output'];
  company?: Maybe<GapFinderCompany>;
  /** FK a la empresa dueña de esta fila de precio. Identidad POR EMPRESA, no por ticker(consistente con annual-financial: el ticker puede cambiar — ver ticker-history — la empresano), así que la serie sobrevive a un rename de ticker. Forma parte del índice único compuesto(companyId, priceDate) declarado en el campo priceDate; no lleva índice propio adicionalporque el compuesto ya cubre las búsquedas por sola empresa (prefijo izquierdo del índice). */
  companyId: Scalars['ID']['output'];
  /** Timestamp de creación del registro. Gestionado automáticamente por la auditoría del módulo. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp de borrado lógico. NULL indica fila activa en la serie de precios históricos. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Identificador interno único de la fila de precio histórico. UUID v4 generado automáticamente. */
  id: Scalars['ID']['output'];
  /** Timestamp en que esta fila fue escrita por el proceso de ingesta (distinto de priceDate: aquíes cuándo gap-finder se enteró del dato, no el día de cotización). Obligatorio: toda filapersistida debe declarar cuándo se resolvió, para poder auditar su frescura frente a laventana de backfill. */
  ingestedAt: Scalars['GraphQLISODateTime']['output'];
  /** Capitalización bursátil de la empresa en priceDate (FMP, endpoint dedicadohistorical-market-capitalization; ver design D7). Familia MAGNITUD absoluta (D4), comorevenue: decimal[18,2]. NULL cuando FMP no cubre market cap histórico para esaempresa/fecha — degrada honestamente las cifras EV de ese punto (FR-18) sin afectar alprecio, que es real. */
  marketCap?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Día hábil de cotización al que corresponde el cierre (según el calendario de publicación deFMP). Junto con companyId forma la clave natural que hace la persistencia idempotente (unasola fila por empresa y día) y sirve el lookup point-in-time del ensamblador: el snapshotaplicable a una fecha asOf es la fila con priceDate ≤ asOf MÁS RECIENTE para esa empresa,nunca una fecha posterior (un asOf en sábado usa el cierre del viernes, no el del lunes —misma disciplina que rateDate en fx-rate y filingDate en annual-financial). OJO: la columna estimestamptz bajo el capó (el CLI mapea date→timestamptz): las comparaciones point-in-time(priceDate ≤ asOf) exigen que el escritor normalice a un instante canónico (medianoche UTC),mismo gotcha ya documentado en filingDate/fiscalPeriodEnd. Briefing CLI pendiente para emitirpg date nativo (compartido con esos campos). */
  priceDate: Scalars['GraphQLISODateTime']['output'];
  /** Identificador secuencial autoincremental para ordenación interna y referencias legibles. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Identificador del adaptador o proveedor que ingirió esta fila (p.ej. "fmp"). Referenciainformativa a gap-finder/source-registry.code; deliberadamente NO es FK, mismo criterio queannual-financial.source y fx-rate.source: la fila debe sobrevivir aunque la fuente se dé debaja del registro. */
  source?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp de la última modificación del registro (p.ej. al refrescar close/marketCap en unre-ingest idempotente del mismo día). */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

/**
 * Hit-rate por cubo del baremo (V6, design D5) — exactly the metric V9's engine-version table
 * declares deferred. ALWAYS all 5 verdict cubes; `n: 0` / `rate: null` (sin-dato) when a cube has no
 * matured 12m review.
 */
export type GapFinderHitRateBucket = {
  __typename?: 'GapFinderHitRateBucket';
  n: Scalars['GraphQLInt']['output'];
  rate?: Maybe<Scalars['GraphQLFloat']['output']>;
  verdict: GapFinderStudyVerdictEnum;
};

export type GapFinderIngestionQuarantine = {
  __typename?: 'GapFinderIngestionQuarantine';
  /** Timestamp de entrada en cuarentena (momento del rechazo en la ingesta). Gestionado automáticamente por la auditoría del módulo. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp de borrado lógico. NULL indica registro activo. Preferir isResolved true al borrado; la limpieza física se reserva a políticas de retención. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Identificador interno único del registro de cuarentena. UUID v4 generado automáticamente. */
  id: Scalars['ID']['output'];
  /** Marca de resolución del registro. false: pendiente de revisión humana — el estado con el que nace toda cuarentena y el filtro de la bandeja (por eso está indexado). true: diagnosticado y cerrado (dato corregido y re-ingerido, o descarte confirmado como correcto). No se borra al resolver: el histórico de cuarentenas es la evidencia de la calidad de cada fuente. */
  isResolved: Scalars['GraphQLBoolean']['output'];
  /** El dato rechazado ÍNTEGRO, tal y como llegó de la fuente antes de la validación. Obligatorio: sin el payload original no hay diagnóstico posible ni re-ingesta tras corregir — la cuarentena existe precisamente para no perder el dato problemático. */
  payload: Scalars['JSON']['output'];
  /** Identificador secuencial autoincremental para ordenación cronológica interna y referencias legibles. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Identificador o descripción de la regla de validación que rechazó el dato (p.ej. "revenue must be >= 0", "fiscalYear out of range"). Obligatoria: el revisor necesita saber POR QUÉ se rechazó sin re-ejecutar la validación, y la agregación por regla revela qué validaciones saltan más. */
  ruleViolated: Scalars['GraphQLString']['output'];
  /** Código de la fuente cuya ingesta produjo el rechazo (referencia informativa a source-registry.code, no FK: la cuarentena debe registrar el rechazo aunque la fuente se dé de baja después). Indexada: la agregación por fuente es la que revela errores sistemáticos de un proveedor concreto. */
  source: Scalars['GraphQLString']['output'];
  /** Timestamp de última modificación — en la práctica, el marcado de isResolved al cerrar la revisión. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type GapFinderInvestmentIdea = {
  __typename?: 'GapFinderInvestmentIdea';
  /** Movimiento observado del inversor. NEW_BUY: posición nueva en su cartera (la señal más fuerte). ADD: amplía una posición existente. TRIM: reduce parcialmente. EXIT: liquida la posición (señal bajista o de rotación). Valores UPPERCASE por convención (D3); los literales lowercase del PRD ('new_buy' | 'add' | 'trim' | 'exit') son contrato del webhook n8n y se mapean en esa frontera (Fase 5). */
  action: GapFinderInvestmentIdeaActionEnum;
  /** Timestamp de captura de la idea desde la fuente externa. Obligatorio: los filings 13F llegan con hasta 45 días de retraso, así que saber CUÁNDO se capturó (vs cuándo se movió el inversor) es esencial para valorar la frescura de la señal. */
  capturedAt: Scalars['GraphQLISODateTime']['output'];
  /** Timestamp de creación del registro. Gestionado automáticamente por la auditoría del módulo; normalmente coincide con capturedAt salvo cargas retroactivas. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp de borrado lógico. NULL indica idea activa. Las ideas procesadas se conservan (isStudied = true), no se borran: alimentan el análisis retrospectivo del triaje. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Motivo del descarte de la idea durante el triaje, de una taxonomía cerrada.TOO_EXPENSIVE: valoración demasiado exigente para el retorno esperado.DONT_UNDERSTAND_BUSINESS: fuera del círculo de competencia del analista.WEAK_MOAT: ventaja competitiva insuficiente o erosionándose.EXCESSIVE_DEBT: apalancamiento que descarta la idea sin más análisis.MACRO_TIMING: tesis válida pero el momento macro/sectorial no acompaña.NULL mientras la idea no se ha descartado. Valores UPPERCASE por convencióndel BC (D3); un descarte NO es una decision (BR-GAPFINDER-001 intacta): esuna anotación a nivel de idea que alimenta el post-mortem del coste de omisión. */
  discardCategory?: Maybe<GapFinderInvestmentIdeaDiscardCategoryEnum>;
  /** Justificación libre del descarte, obligatoria en la UI al descartar (regla deaplicación). Da contexto al post-mortem: por qué se soltó la idea y qué habríaque ver para reconsiderarla. NULL mientras la idea no se ha descartado. */
  discardComment?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp del descarte. NULL = idea NO descartada; NOT NULL = idea descartada.Es el discriminador del estado de descarte (no se usa un boolean redundante).La idea descartada se conserva (borrado lógico reservado a deletedAt): elhistórico de descartes es insumo del post-mortem (¿qué descartes acabaronfuncionando?). Restaurar = volver los tres campos a NULL. */
  discardedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Identificador interno único de la idea. UUID v4 generado automáticamente. */
  id: Scalars['ID']['output'];
  /** Nombre del inversor o fondo cuyo movimiento originó la idea (p.ej. "Seth Klarman", "Baupost Group"). El track record del inversor es parte del criterio de triaje. NULL si la fuente no lo identifica (p.ej. una mención agregada). */
  investor?: Maybe<Scalars['GraphQLString']['output']>;
  /** Marca si la idea ya fue procesada por el triaje lanzando su estudio (o descartada conscientemente). El inbox de ideas pendientes filtra por isStudied = false — por eso está indexado. false por defecto: toda idea nace pendiente. No se borra la idea al procesarla: el histórico de ideas revisadas es insumo del post-mortem. */
  isStudied: Scalars['GraphQLBoolean']['output'];
  /** Payload crudo de la captura tal y como llegó de la fuente (fila del 13F, extracto de la carta, respuesta del scraper). Se conserva para diagnóstico y para re-procesar la idea si el triaje evoluciona. NULL si no se preservó. */
  raw?: Maybe<Scalars['JSON']['output']>;
  /** Identificador secuencial autoincremental para ordenación cronológica interna y referencias legibles. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Fuente de la que se capturó la idea (p.ej. "dataroma", "whalewisdom", "carta-fondo"). Obligatoria: el triaje pondera distinto según la fuente. Indexado para filtrar el inbox por origen. */
  source: Scalars['GraphQLString']['output'];
  /** Símbolo bursátil de la idea capturada. Texto plano, NO FK a company: la idea llega de una fuente externa antes de que exista ficha de empresa (la crea el pipeline si la idea se convierte en estudio). Indexado para agrupar ideas repetidas del mismo valor — varios inversores comprando el mismo ticker es en sí una señal. */
  ticker: Scalars['GraphQLString']['output'];
  /** Timestamp de la última modificación (en la práctica, el marcado de isStudied durante el triaje). */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export enum GapFinderInvestmentIdeaActionEnum {
  ADD = 'ADD',
  EXIT = 'EXIT',
  NEW_BUY = 'NEW_BUY',
  TRIM = 'TRIM'
}

export enum GapFinderInvestmentIdeaDiscardCategoryEnum {
  DONT_UNDERSTAND_BUSINESS = 'DONT_UNDERSTAND_BUSINESS',
  EXCESSIVE_DEBT = 'EXCESSIVE_DEBT',
  MACRO_TIMING = 'MACRO_TIMING',
  TOO_EXPENSIVE = 'TOO_EXPENSIVE',
  WEAK_MOAT = 'WEAK_MOAT'
}

/** Evaluation of one killCriteria entry (design D3): OK | TRIGGERED | UNMEASURABLE | MANUAL. */
export type GapFinderKillCriterionEvaluation = {
  __typename?: 'GapFinderKillCriterionEvaluation';
  auto: Scalars['Boolean']['output'];
  criterion: Scalars['GraphQLString']['output'];
  direction?: Maybe<Scalars['GraphQLString']['output']>;
  metric?: Maybe<Scalars['GraphQLString']['output']>;
  status: Scalars['GraphQLString']['output'];
  threshold?: Maybe<Scalars['GraphQLFloat']['output']>;
  triggeredAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type GapFinderKillCriterionInput = {
  auto: Scalars['Boolean']['input'];
  criterion: Scalars['GraphQLString']['input'];
  direction?: InputMaybe<Scalars['GraphQLString']['input']>;
  metric?: InputMaybe<Scalars['GraphQLString']['input']>;
  threshold?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  triggeredAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
};

export type GapFinderLaunchStudyInput = {
  force?: InputMaybe<Scalars['Boolean']['input']>;
  /**
   * Accepted for forward-compatibility with the n8n contract (Fase 5) — NOT persisted or
   * enforced in v1 (design D6). Same-ticker double-submits are absorbed by the FR-15 dedupe gate.
   */
  idempotencyKey?: InputMaybe<Scalars['GraphQLString']['input']>;
  note?: InputMaybe<Scalars['GraphQLString']['input']>;
  origin: GapFinderStudyRunOriginEnum;
  peerOverrides?: InputMaybe<GapFinderLaunchStudyPeerOverridesInput>;
  ticker: Scalars['GraphQLString']['input'];
};

export type GapFinderLaunchStudyPeerOverridesInput = {
  add?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  remove?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

export type GapFinderLaunchStudyResponse = {
  __typename?: 'GapFinderLaunchStudyResponse';
  /** Present when the ticker has a prior study, whether or not the dedupe gate blocked this launch. */
  existingRecentStudy?: Maybe<GapFinderExistingRecentStudy>;
  /** NULL when the FR-15 dedupe gate blocked the launch (status SKIPPED) — no `study_run` was created. */
  runId?: Maybe<Scalars['ID']['output']>;
  status: GapFinderLaunchStudyStatusEnum;
};

export enum GapFinderLaunchStudyStatusEnum {
  QUEUED = 'QUEUED',
  SKIPPED = 'SKIPPED'
}

export type GapFinderMarketShare = {
  __typename?: 'GapFinderMarketShare';
  company?: Maybe<GapFinderCompany>;
  /** FK a la empresa cuya cuota de mercado se calcula. Forma parte del índice único compuesto declarado en el campo fiscalYear; no lleva índice propio adicional porque el compuesto ya cubre las búsquedas que empiezan por empresa (prefijo izquierdo del índice). */
  companyId: Scalars['ID']['output'];
  /** Timestamp de creación del registro. Gestionado automáticamente por la auditoría del módulo. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp de borrado lógico. NULL indica fila activa. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** La versión del motor (ENGINE_VERSION) que produjo esta fila — parte de la clave de comparabilidad junto a peerGroupHash, de modo que un cambio de metodología/versión escribe filas nuevas y no pisa el histórico (BR-GAPFINDER-010/011). El índice único compuesto pasa de (companyId, peerGroupHash, fiscalYear) a (companyId, peerGroupHash, fiscalYear, engineVersion): tras un bump de ENGINE_VERSION, un recompute siempre crea fila nueva y las filas de versiones anteriores sobreviven como histórico versionado (nunca se sobrescriben ni se borran). */
  engineVersion: Scalars['GraphQLString']['output'];
  /** Año fiscal al que corresponde esta medición de cuota de mercado. Junto con companyId, peerGroupHash y engineVersion forma la clave natural de la fila: la base de datos rechaza una segunda fila para la misma cuaterna, pero permite conservar mediciones del mismo año bajo distintas composiciones de peer group o distintas versiones del motor. */
  fiscalYear: Scalars['GraphQLInt']['output'];
  /** Identificador interno único de la fila de cuota de mercado. UUID v4 generado automáticamente (la tabla original del PRD usa PK compuesta companyId+peerGroupHash+fiscalYear; D2 traduce esto a id uuid + índice único compuesto). */
  id: Scalars['ID']['output'];
  /** Hash que identifica de forma estable la composición concreta de peers (conjunto de peerCompanyId activos en peer-group) usada para calcular revenueSharePct. Permite detectar si dos filas son comparables (mismo hash = mismo conjunto de competidores) sin tener que serializar la lista completa de peers en cada fila. */
  peerGroupHash: Scalars['GraphQLString']['output'];
  /** Cuota de ingresos de la empresa respecto al total de ingresos del peer group (companyId.revenue / suma de revenue de los peers activos), expresada como porcentaje. Familia porcentajes/retornos (D4): decimal[8,4]. NULL si no se ha podido calcular (falta annual-financial de algún peer para ese fiscalYear). */
  revenueSharePct?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Identificador secuencial autoincremental para ordenación cronológica interna y referencias legibles. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp de la última modificación del registro (p.ej. al recalcular la cuota tras una revisión de fundamentales). */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

/**
 * Coste de omisión por categoría de descarte (V6, design D5): mean 12m `assetReturnPct` and sample
 * size per `discardCategory`. ALWAYS all 6 categories; `n: 0` / `meanReturnPct: null` (sin-dato) when
 * a category has no matured 12m review — never a fabricated 0.
 */
export type GapFinderOmissionCostBucket = {
  __typename?: 'GapFinderOmissionCostBucket';
  discardCategory: GapFinderDecisionDiscardCategoryEnum;
  meanReturnPct?: Maybe<Scalars['GraphQLFloat']['output']>;
  n: Scalars['GraphQLInt']['output'];
};

export type GapFinderPeerGroup = {
  __typename?: 'GapFinderPeerGroup';
  company?: Maybe<GapFinderCompany>;
  /** FK a la empresa objetivo del análisis (de quién se está construyendo el peer group). Indexado: es el filtro habitual para listar "los peers de esta empresa". */
  companyId: Scalars['ID']['output'];
  /** Timestamp de creación de la relación de peer. Gestionado automáticamente por la auditoría del módulo. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Motivo textual de la curación por IA (Fase 4, piloto de curación de peers): por qué el LLM descartó (isActive=false) o comentó (isActive sin cambio) este candidato ya resuelto. NULL indica que la curación no ha corrido sobre esta fila (o el LLM no comentó) — es el marcador observable e implícito de que el paso PEERS no curó este peer, sin añadir un flag dedicado (YAGNI hasta V7). NO se reutiliza source (que es proveniencia, no resultado de curación) ni ai_usage (que es contabilidad de tokens/coste, no contenido de dominio) — la razón vive con el peer que explica. */
  curationReason?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp de borrado lógico. NULL indica relación activa o inactiva pero preservada; el borrado físico se reserva para correcciones de datos erróneos. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Identificador interno único de la relación de peer group. UUID v4 generado automáticamente. */
  id: Scalars['ID']['output'];
  /** Indica si esta relación de peer sigue vigente para el cálculo de comparativas. false conserva el histórico de composiciones de peer group pasadas (relevante para entender por qué market-share usa peerGroupHash: la composición del grupo puede cambiar en el tiempo) sin borrar la fila. */
  isActive: Scalars['GraphQLBoolean']['output'];
  peerCompany?: Maybe<GapFinderCompany>;
  /** FK al competidor directo (peer) de companyId. Distinta de companyId aunque apunte al mismo agregado GapFinderCompany (dos FKs con field distinto — company/peerCompany — sobre la misma tabla, D5): market-share y el motor de cálculo usan esta fila para saber contra quién comparar cuota de mercado y múltiplos. */
  peerCompanyId: Scalars['ID']['output'];
  /** Identificador secuencial autoincremental para ordenación cronológica interna y referencias legibles. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Origen de la relación de peer. FMP_STOCK_PEERS: sugerida automáticamente por el adaptador de Financial Modeling Prep (stock-peers endpoint). MANUAL: añadida a mano por el usuario tras revisar el sector. AI_RESEARCH: propuesta por el research asistido de IA (Fase 4). Valores UPPERCASE por convención del proyecto (D3); el contrato lowercase original del PRD ('fmp_stock_peers' | 'manual' | 'claude_research') se mapea en la frontera del webhook n8n (Fase 5), no aquí. NOTA: 'claude_research' del SQL original se generaliza a AI_RESEARCH para no acoplar el esquema a un proveedor de IA concreto. */
  source: GapFinderPeerGroupSourceEnum;
  /** Timestamp de la última modificación (p.ej. al desactivar la relación). */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export enum GapFinderPeerGroupSourceEnum {
  AI_RESEARCH = 'AI_RESEARCH',
  FMP_STOCK_PEERS = 'FMP_STOCK_PEERS',
  MANUAL = 'MANUAL'
}

export type GapFinderPeersPreviewPeer = {
  __typename?: 'GapFinderPeersPreviewPeer';
  ticker: Scalars['GraphQLString']['output'];
};

export type GapFinderPeersPreviewResult = {
  __typename?: 'GapFinderPeersPreviewResult';
  peers: Array<GapFinderPeersPreviewPeer>;
};

/**
 * Pipeline-health row (design D5, extension approved beyond the §V8 mockup): read-only, over
 * today's REAL data. `fxFreshness: []` on an empty `fx_rate` table — never a fabricated pair.
 */
export type GapFinderPipelineHealth = {
  __typename?: 'GapFinderPipelineHealth';
  fxFreshness: Array<GapFinderFxFreshness>;
  quarantine: GapFinderQuarantineHealth;
  recentFailures: GapFinderRecentFailures;
  stuckRuns: Array<GapFinderStuckStudyRun>;
};

export type GapFinderPosition = {
  __typename?: 'GapFinderPosition';
  /** Alfa realizada contra el mercado: realizedPnlPct − benchmarkMarketReturnPct (FR-25). La segunda vara del alfa dual. NULL hasta el cierre. */
  alphaVsMarketPct?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Alfa realizada contra el sector: realizedPnlPct − benchmarkSectorReturnPct (FR-25). La primera vara del alfa dual: ¿la posición ganó por selección o porque todo el sector subió? NULL hasta el cierre. */
  alphaVsSectorPct?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Retorno del benchmark de mercado (decision.benchmarkMarket) en el mismo período. Rellenado al cierre. NULL mientras OPEN o sin benchmark fijado. */
  benchmarkMarketReturnPct?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Retorno del benchmark sectorial (decision.benchmarkSector) durante el período exacto de la posición (openedAt→closedAt). Rellenado al cierre. NULL mientras OPEN o si la decisión no fijó benchmark sectorial. */
  benchmarkSectorReturnPct?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Fecha de cierre de la posición (fecha del evento EXIT). NULL mientras la posición está OPEN. El período closedAt − openedAt es el mismo que se aplica a los retornos de los benchmarks para el alfa dual (FR-25). */
  closedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  company?: Maybe<GapFinderCompany>;
  /** FK a la empresa de la posición. Denormalización deliberada respecto a decision.companyId: la cartera se lista por empresa sin pasar por la decisión. Indexada por ese acceso. Sin navegación inversa en company (D5). */
  companyId: Scalars['ID']['output'];
  /** Timestamp de creación del registro de posición. Gestionado automáticamente por la auditoría del módulo. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  decision?: Maybe<GapFinderDecision>;
  /** FK a la decisión ENTER que abrió la posición. Cierra el ciclo juicio→ejecución (D5): desde la posición se llega al estudio que la motivó (position→decision→study) y a los benchmarks fijados al decidir, que son los que alimentan el alfa dual del cierre. Sin navegación inversa en decision. */
  decisionId: Scalars['ID']['output'];
  /** Timestamp de borrado lógico. NULL indica posición activa en el histórico. Las posiciones cerradas NO se borran: son el corazón del post-mortem de FR-25. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Cuál de los kill criteria de la decisión se activó, cuando exitReason es KILL_CRITERION. Texto libre que referencia el criterio (copiado o citado de decision.killCriteria) para que el post-mortem no tenga que reconstruirlo. NULL si la salida no fue por kill criterion. */
  exitKillCriterion?: Maybe<Scalars['GraphQLString']['output']>;
  /** Taxonomía del motivo de salida (FR-20.3); NULL mientras la posición está OPEN. THESIS_FULFILLED: el precio alcanzó el valor razonable — la tesis se cumplió. KILL_CRITERION: se activó un criterio de invalidación (ver exitKillCriterion). STOP: salida por gestión de riesgo/pérdida máxima. BETTER_OPPORTUNITY: rotación hacia una oportunidad superior. MISTAKE_ADMITTED: reconocimiento de error de análisis. LIQUIDITY_NEED: necesidad de liquidez ajena a la tesis. El post-mortem agrega P/L y alfa POR MOTIVO: la calidad de las salidas por disciplina vs las forzadas. Valores UPPERCASE (D3), mapeo lowercase en la frontera n8n. */
  exitReason?: Maybe<GapFinderPositionExitReasonEnum>;
  /** Identificador interno único de la posición. UUID v4 generado automáticamente. Referenciado por position-event (positionId). */
  id: Scalars['ID']['output'];
  /** Fecha de apertura de la posición (fecha del evento ENTRY). NULL solo en el intervalo administrativo entre crear la ficha y registrar la entrada; el período del alfa dual se mide desde aquí. */
  openedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Navegación inversa hacia los eventos de la posición (D5: composición real — el detalle de la posición muestra su historial de operaciones). Serie append-only (ADR-011): la posición se reconstruye de sus eventos; v1 opera con ENTRY y EXIT únicos, pero el modelo ya soporta parciales (ADD/TRIM) sin migración. */
  positionEvents?: Maybe<Array<Maybe<GapFinderPositionEvent>>>;
  /** Pérdida o ganancia realizada al cierre, en valor absoluto (divisa de la cuenta). NULL mientras la posición está OPEN. Magnitud absoluta (D4): decimal[18,2]. */
  realizedPnl?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Pérdida o ganancia realizada al cierre, como porcentaje sobre el capital invertido. NULL mientras OPEN. Familia porcentajes/retornos (D4): decimal[8,4]. */
  realizedPnlPct?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Identificador secuencial autoincremental para ordenación cronológica interna y referencias legibles. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Estado de la posición. OPEN: en cartera, con vigilancia operativa activa (kill criteria, earnings). CLOSED: cerrada — los campos de salida (exitReason, realizedPnl, benchmarks y alfas) deben estar rellenados. Valores UPPERCASE (D3); literales lowercase del PRD en la frontera n8n (Fase 5). Indexado: el panel de cartera filtra por posiciones vivas. */
  status: GapFinderPositionStatusEnum;
  /** Timestamp de la última modificación (transición OPEN→CLOSED y relleno de los campos de cierre). */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type GapFinderPositionEvent = {
  __typename?: 'GapFinderPositionEvent';
  /** Timestamp de registro del evento en el sistema (distinto de eventDate: se puede registrar hoy una operación de ayer). Gestionado automáticamente por la auditoría del módulo. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp de borrado lógico. NULL indica evento activo. El borrado se reserva a la corrección administrativa de un evento mal registrado (borrar y re-registrar), no al flujo normal (D6). */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Fecha de ejecución de la operación. Obligatoria: el período de la posición (y por tanto el alfa dual del cierre) se deriva de las fechas de sus eventos ENTRY y EXIT. */
  eventDate: Scalars['GraphQLISODateTime']['output'];
  /** Identificador interno único del evento. UUID v4 generado automáticamente. */
  id: Scalars['ID']['output'];
  /** Tipo de operación. ENTRY: apertura de la posición (primera compra). ADD: ampliación de una posición existente. TRIM: reducción parcial. EXIT: cierre total. v1 usa solo ENTRY y EXIT; ADD y TRIM están listos para operaciones parciales futuras sin migración (ADR-011). Valores UPPERCASE (D3); los literales lowercase del PRD ('entry' | 'add' | 'trim' | 'exit') son contrato del webhook n8n y se mapean en esa frontera (Fase 5). */
  kind: GapFinderPositionEventKindEnum;
  position?: Maybe<GapFinderPosition>;
  /** FK a la posición a la que pertenece el evento. Indexada: la reconstrucción de una posición lee todos sus eventos en orden cronológico. Expuesta en el detalle de position vía la navegación inversa positionEvents (D5). */
  positionId: Scalars['ID']['output'];
  /** Precio por acción al que se ejecutó la operación. Obligatorio: sin precio no hay P/L reconstruible. Familia precios (D4): decimal[12,4] cubre penny stocks con 4 decimales. */
  price: Scalars['GraphQLFloat']['output'];
  /** Número de acciones de la operación. Decimal con 4 decimales (no int) a propósito: los brokers modernos permiten acciones fraccionables, y un TRIM parcial puede dejar restos fraccionarios. Obligatorio: junto a price permite reconstruir el capital invertido y el P/L de la posición evento a evento. */
  quantity: Scalars['GraphQLFloat']['output'];
  /** Identificador secuencial autoincremental. En una serie de eventos da además el orden total de registro cuando dos eventos comparten eventDate. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp de última modificación. En una serie append-only no debería cambiar tras la creación; se mantiene por consistencia con la arquitectura Aurora. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export enum GapFinderPositionEventKindEnum {
  ADD = 'ADD',
  ENTRY = 'ENTRY',
  EXIT = 'EXIT',
  TRIM = 'TRIM'
}

export enum GapFinderPositionExitReasonEnum {
  BETTER_OPPORTUNITY = 'BETTER_OPPORTUNITY',
  KILL_CRITERION = 'KILL_CRITERION',
  LIQUIDITY_NEED = 'LIQUIDITY_NEED',
  MISTAKE_ADMITTED = 'MISTAKE_ADMITTED',
  STOP = 'STOP',
  THESIS_FULFILLED = 'THESIS_FULFILLED'
}

export enum GapFinderPositionStatusEnum {
  CLOSED = 'CLOSED',
  OPEN = 'OPEN'
}

export type GapFinderPositionsPnl = {
  __typename?: 'GapFinderPositionsPnl';
  byExitReason: Array<GapFinderPositionsPnlBucket>;
  overall: GapFinderPositionsPnlOverall;
};

export type GapFinderPositionsPnlBucket = {
  __typename?: 'GapFinderPositionsPnlBucket';
  exitReason: GapFinderPositionExitReasonEnum;
  meanRealizedPnlPct?: Maybe<Scalars['GraphQLFloat']['output']>;
  n: Scalars['GraphQLInt']['output'];
};

export type GapFinderPositionsPnlOverall = {
  __typename?: 'GapFinderPositionsPnlOverall';
  alphaVsMarketPct?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** ALWAYS null — no TR-index benchmark source exists yet (design D3/D5, out of scope this V6). */
  alphaVsSectorPct?: Maybe<Scalars['GraphQLFloat']['output']>;
  meanRealizedPnlPct?: Maybe<Scalars['GraphQLFloat']['output']>;
  n: Scalars['GraphQLInt']['output'];
};

/**
 * V6 «Post-mortem» — the analyst's mirror (design D5): honest, server-side aggregation of the
 * shadow-tracked outcomes. Reuses `gapFinder.judgment.access` (design D8, no new permission). NEVER
 * calls the live source — reads `decision-review` rows the shadow cron already computed.
 */
export type GapFinderPostMortem = {
  __typename?: 'GapFinderPostMortem';
  hitRateByVerdict: Array<GapFinderHitRateBucket>;
  omissionCostByCategory: Array<GapFinderOmissionCostBucket>;
  positionsPnl: GapFinderPositionsPnl;
  postSaleReturn: GapFinderPostSaleReturn;
  waitEfficacy: GapFinderWaitEfficacy;
};

/**
 * Retorno post-venta (V6, FR-25): "¿vendiste pronto?" — mean of (shadow return at horizon minus
 * realized return) across CLOSED positions with a matured post-sale `decision-review`. `n: 0` /
 * `meanDeltaPct: null` (sin-dato) when none is matured yet.
 */
export type GapFinderPostSaleReturn = {
  __typename?: 'GapFinderPostSaleReturn';
  meanDeltaPct?: Maybe<Scalars['GraphQLFloat']['output']>;
  n: Scalars['GraphQLInt']['output'];
};

/** One `(ruleViolated, source)` group of UNRESOLVED ingestion-quarantine rows (BR-005). */
export type GapFinderQuarantineGroup = {
  __typename?: 'GapFinderQuarantineGroup';
  count: Scalars['GraphQLInt']['output'];
  ruleViolated: Scalars['GraphQLString']['output'];
  source: Scalars['GraphQLString']['output'];
};

/**
 * Unresolved ingestion-quarantine summary (design D5): `total: 0` on an empty tray is a REAL
 * positive zero, never sin-dato — the tray exists and is empty.
 */
export type GapFinderQuarantineHealth = {
  __typename?: 'GapFinderQuarantineHealth';
  groups: Array<GapFinderQuarantineGroup>;
  total: Scalars['GraphQLInt']['output'];
};

/**
 * Count of `FAILED` study_run rows within `RECENT_FAILURES_DAYS` (7) + the most recent `error`.
 * Honesty scope (BR-016/017/018): gate failures (dedupe, unknown ticker, source down at launch)
 * never create a run and therefore never appear here.
 */
export type GapFinderRecentFailures = {
  __typename?: 'GapFinderRecentFailures';
  count: Scalars['GraphQLInt']['output'];
  lastError?: Maybe<Scalars['GraphQLString']['output']>;
};

/**
 * Polymorphic input for `gapFinderRecordDecision`, discriminated by `outcome` (design D2). Fields
 * below the DISCARD/WAIT/ENTER comments only apply to their respective outcome; the composite
 * handler pre-validates the per-outcome invariants (HR-FLOWS-001 — no dispatch/validation in the
 * resolver).
 */
export type GapFinderRecordDecisionInput = {
  benchmarkMarket?: InputMaybe<Scalars['GraphQLString']['input']>;
  benchmarkSector?: InputMaybe<Scalars['GraphQLString']['input']>;
  comment: Scalars['GraphQLString']['input'];
  companyId: Scalars['ID']['input'];
  discardCategory?: InputMaybe<GapFinderDecisionDiscardCategoryEnum>;
  entryPrice?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  eventDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  interestPriceHigh?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  interestPriceLow?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  killCriteria?: InputMaybe<Array<GapFinderKillCriterionInput>>;
  nextEarnings?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  outcome: GapFinderDecisionOutcomeEnum;
  ownThesis?: InputMaybe<Scalars['GraphQLString']['input']>;
  quantity?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  studyId: Scalars['ID']['input'];
  waitKind?: InputMaybe<GapFinderDecisionWaitKindEnum>;
};

export type GapFinderRecordDecisionResponse = {
  __typename?: 'GapFinderRecordDecisionResponse';
  decisionId: Scalars['ID']['output'];
  outcome: GapFinderDecisionOutcomeEnum;
  positionEventId?: Maybe<Scalars['ID']['output']>;
  positionId?: Maybe<Scalars['ID']['output']>;
  watchlistItemId?: Maybe<Scalars['ID']['output']>;
};

export type GapFinderSentimentSnapshot = {
  __typename?: 'GapFinderSentimentSnapshot';
  /** Spread alcistas menos bajistas de la encuesta semanal AAII Sentiment Survey. Indicador contrarian de sentimiento minorista: extremos suelen preceder giros de mercado. Solo aplica a scope MARKET; NULL en otros scopes o semanas sin encuesta. */
  aaiiSpread?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Porcentaje de valores del universo (mercado o sector) cotizando por encima de su media móvil de 200 sesiones. Mide amplitud de la tendencia, no solo su nivel. NULL si no aplica al scope (ASSET) o no se capturó. */
  breadthPctAbove200Ma?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Score compuesto de sentimiento del nivel (combinación ponderada de los indicadores crudos anteriores aplicables a este scope). Es la salida normalizada que consume study para calcular market/sector/assetSentimentPct. NULL hasta que el motor de cálculo (fase posterior) lo compute. */
  compositeScore?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Timestamp de creación del registro. Gestionado automáticamente por la auditoría del módulo; en una serie append-only equivale de facto al momento de captura del snapshot. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Días necesarios para cubrir todas las posiciones cortas al volumen medio de negociación (short interest / volumen medio diario). Complementa shortInterestPct: mide cuánto tardaría un short squeeze en agotar la cobertura. Solo aplica a scope ASSET; NULL en otros scopes. */
  daysToCover?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Timestamp de borrado lógico. NULL indica snapshot activo. El borrado (delete/deleteById) se mantiene disponible como corrección administrativa ante una captura errónea (D6); no forma parte del flujo normal de la serie. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Flujos netos de entrada/salida del ETF sectorial en el último mes (normalizado). Solo aplica a scope SECTOR; NULL en otros scopes o si la fuente no reporta flujos para ese sector. */
  etfFlows1M?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Spread de crédito high yield (FRED BAMLH0A0HYM2) del día. Sentimiento del dinero institucional: spreads amplios señalan aversión al riesgo. Solo aplica a scope MARKET; NULL en otros scopes o si la fuente no respondió. */
  hySpread?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Identificador interno único del snapshot de sentimiento. UUID v4 generado automáticamente (la tabla original del PRD usa PK autoincremental con UNIQUE compuesto scope+scopeKey+snapshotDate; D2 traduce esto a id uuid + índice único compuesto). */
  id: Scalars['ID']['output'];
  /** Compras netas de insiders (compras menos ventas, en número de transacciones) según SEC Form 4 / openinsider.com. Puede ser negativo (predominan ventas); no se marca unsigned porque el signo es información relevante (compras en pánico del mercado = señal contraria potente). Solo aplica a scope ASSET; NULL en otros scopes o sin actividad reportada. */
  insiderNetBuys?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Rango percentil de la volatilidad implícita del activo respecto a su propio histórico (0-100). Indica si las opciones están "caras" o "baratas" en términos relativos, no absolutos. Solo aplica a scope ASSET; NULL en otros scopes. */
  ivRank?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Volumen de menciones del ticker en redes sociales (Reddit, StockTwits) durante el día. Contextualiza socialBullRatio: un ratio extremo con pocas menciones es menos fiable que uno con volumen alto. Solo aplica a scope ASSET; NULL en otros scopes. */
  mentionVolume?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Score de sentimiento de noticias (Marketaux u otro proveedor agregable por sector o ticker), normalizado. Aplica a SECTOR y ASSET; NULL en MARKET o si no hay cobertura de noticias suficiente ese día. */
  newsSentiment?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Percentil de compositeScore respecto a su propio histórico de 1 año (0-100). Contextualiza si el sentimiento actual es extremo o normal para ese scope/scopeKey concreto, no en términos absolutos. NULL hasta que el motor de cálculo lo compute. */
  percentile1Y?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Ratio put/call (CBOE) del día, de mercado o del ticker según el scope. Ratios altos indican mayor cobertura bajista/miedo. NULL si no aplica al scope o no se capturó. */
  putCall?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Payload crudo de los indicadores tal y como se recibieron de las fuentes externas antes de normalizar, conservado para diagnóstico y recálculo del baremo sin volver a llamar a las APIs de origen. NULL si no se preservó el payload. */
  raw?: Maybe<Scalars['JSON']['output']>;
  /** Fuerza relativa a 3 meses del ETF sectorial frente al S&P 500 (o del activo frente a su sector/mercado, según scope). Mide si el elemento está ganando o perdiendo momentum relativo. NULL si no se capturó. */
  relStrength3M?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Ratio de revisiones de estimaciones al alza sobre el total (alza / (alza + baja)), derivado de FMP analyst-estimates/price-target. Momentum de revisiones: mide si el consenso de analistas está mejorando o empeorando sus proyecciones. Solo aplica a scope ASSET; NULL en otros scopes. */
  revisionRatio?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Identificador secuencial autoincremental para ordenación cronológica interna y referencias legibles. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Nivel de análisis del snapshot. MARKET: sentimiento agregado del mercado general (VIX, AAII, put/call de índice...). SECTOR: sentimiento de un sector o ETF sectorial concreto. ASSET: sentimiento específico de una empresa (ticker). Valores UPPERCASE por convención del proyecto (D3); el contrato lowercase original del PRD ('market' | 'sector' | 'asset') se mapea en la frontera del webhook n8n (Fase 5), no aquí. */
  scope: GapFinderSentimentSnapshotScopeEnum;
  /** Clave del elemento concreto dentro del scope. Para MARKET suele ser un índice de referencia ("SP500"); para SECTOR, el ticker del ETF sectorial; para ASSET, el ticker de la empresa. Es texto libre, no una FK a company (ver descripción del módulo): un mismo ticker puede aparecer aquí como scopeKey de ASSET sin que exista garantía de que ya haya una fila en company para él. */
  scopeKey: Scalars['GraphQLString']['output'];
  /** Porcentaje del float en corto (short interest), publicación quincenal de FINRA. Solo aplica a scope ASSET; NULL en otros scopes o entre publicaciones. */
  shortInterestPct?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Fecha del snapshot. Junto con scope y scopeKey forma la clave natural de la serie: la base de datos rechaza un segundo snapshot para la misma terna (scope, scopeKey, snapshotDate). OJO: la columna es timestamptz bajo el capó (el CLI mapea date→timestamptz), así que la unicidad "por día" solo se cumple si el escritor normaliza el valor a un instante canónico (medianoche UTC) — dos timestamps distintos del mismo día serían filas distintas para la BD. Briefing CLI pendiente para emitir pg date nativo. */
  snapshotDate: Scalars['GraphQLISODateTime']['output'];
  /** Ratio bull/bear nativo de redes sociales orientadas a mercados (StockTwits) para el ticker. Solo aplica a scope ASSET; NULL en otros scopes o si el ticker no tiene volumen suficiente de menciones. */
  socialBullRatio?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Timestamp de última modificación del registro. En la práctica no debería cambiar tras la creación (append-only), pero se mantiene por consistencia con la arquitectura Aurora. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Índice VIX (volatilidad implícita del S&P 500, CBOE) del día. Solo aplica a scope MARKET; NULL en SECTOR/ASSET o si la fuente no respondió ese día. */
  vix?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Ratio de estructura temporal del VIX (VIX spot / VIX3M). Valores por debajo de 1 (backwardation) suelen señalar estrés de mercado a corto plazo. Solo aplica a scope MARKET; NULL si no aplica o no se capturó. */
  vixTermRatio?: Maybe<Scalars['GraphQLFloat']['output']>;
};

export enum GapFinderSentimentSnapshotScopeEnum {
  ASSET = 'ASSET',
  MARKET = 'MARKET',
  SECTOR = 'SECTOR'
}

/**
 * One `source_registry` row, as-is (design D5): a source with no adapter, inactive, or never
 * checked stays UNKNOWN with null latency — rendered «— sin dato», never fabricated green.
 */
export type GapFinderSourceHealth = {
  __typename?: 'GapFinderSourceHealth';
  capabilities: Array<Scalars['GraphQLString']['output']>;
  code: Scalars['GraphQLString']['output'];
  health: GapFinderSourceRegistryHealthEnum;
  isActive: Scalars['GraphQLBoolean']['output'];
  lastHealthcheck?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  lastLatencyMs?: Maybe<Scalars['GraphQLInt']['output']>;
};

export type GapFinderSourceRegistry = {
  __typename?: 'GapFinderSourceRegistry';
  /** Lista JSON de capacidades que ofrece la fuente, según el catálogo de §4.3 del PRD (p.ej. ["fundamentals", "estimates", "quotes", "peers"]). Obligatoria: es el criterio con el que el pipeline selecciona qué adaptador puede servir cada necesidad de datos — una fuente sin capacidades declaradas es inservible para el ruteo. Array JSON y no enum porque el catálogo de capacidades evoluciona con los adaptadores (fase posterior). */
  capabilities: Scalars['JSON']['output'];
  /** Código único legible de la fuente (p.ej. "fmp", "fred", "marketaux", "stocktwits"). Es la clave natural que usan los campos `source` informativos del resto del BC (annual-financial.source, ai-usage sin FK...) y el nombre con el que el pipeline resuelve el adaptador. Único a nivel de base de datos (adaptación del id TEXT PRIMARY KEY del PRD). */
  code: Scalars['GraphQLString']['output'];
  /** Timestamp de alta de la fuente en el registro. Gestionado automáticamente por la auditoría del módulo. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp de borrado lógico. NULL indica fuente activa en el registro. Preferir isActive false al borrado: los campos `source` históricos del BC referencian el code. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Resultado del último healthcheck. HEALTHY: la fuente responde con normalidad. DEGRADED: responde con errores parciales o latencias anómalas — usable con cautela. DOWN: no responde; el pipeline debe degradar a otra fuente con la misma capacidad. UNKNOWN: sin healthcheck aún (default al registrar la fuente — el escenario del spec: la fuente nace UNKNOWN hasta que un healthcheck la mida). Valores UPPERCASE (D3); literales lowercase del PRD en la frontera n8n (Fase 5). Indexado para el panel de estado de fuentes. */
  health: GapFinderSourceRegistryHealthEnum;
  /** Identificador interno único del registro de fuente. UUID v4 generado automáticamente (sustituye al TEXT PRIMARY KEY del PRD; el código legible vive en code, ver descripción del módulo). */
  id: Scalars['ID']['output'];
  /** Interruptor administrativo de la fuente. false la excluye del ruteo del pipeline aunque su salud sea HEALTHY (p.ej. al agotar la cuota mensual del plan o al deprecarla). Distinto de health: isActive es una decisión humana, health es una medición. */
  isActive: Scalars['GraphQLBoolean']['output'];
  /** Timestamp del último healthcheck ejecutado contra la fuente. NULL si aún no se ha comprobado nunca (estado esperable en Fase 1, donde no hay ejecutor de healthchecks). La antigüedad de este timestamp matiza la fiabilidad de health. */
  lastHealthcheck?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Latencia en milisegundos del último healthcheck con respuesta real (HEALTHY/DEGRADED). NULL cuando la fuente está DOWN (no hubo round-trip sano que medir) o nunca se comprobó (UNKNOWN) — se renderiza «— sin dato», nunca 0. Medida de pared por el ejecutor alrededor del sondeo del adaptador (FR-36). */
  lastLatencyMs?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Identificador secuencial autoincremental para ordenación interna y referencias legibles. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp de última modificación (healthchecks, cambios de isActive o de capacidades). */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export enum GapFinderSourceRegistryHealthEnum {
  DEGRADED = 'DEGRADED',
  DOWN = 'DOWN',
  HEALTHY = 'HEALTHY',
  UNKNOWN = 'UNKNOWN'
}

export type GapFinderSpecialSituation = {
  __typename?: 'GapFinderSpecialSituation';
  company?: Maybe<GapFinderCompany>;
  /** FK a la empresa afectada por el evento corporativo. Indexado para listar las situaciones de una empresa. Sin navegación inversa en company (D5). */
  companyId: Scalars['ID']['output'];
  /** Timestamp de creación del registro. Gestionado automáticamente por la auditoría del módulo. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp de borrado lógico. NULL indica situación activa. Las situaciones pasadas se conservan: son parte del histórico que explica por qué se estudió una empresa. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Fecha en que el sistema (o el usuario, en Fase 1) detectó la situación. Marca el inicio de la ventana de análisis disponible antes del evento; también mide la latencia del futuro detector automático. */
  detectedDate: Scalars['GraphQLISODateTime']['output'];
  /** Fecha efectiva (real o prevista) del evento corporativo — p.ej. el día en que el spin-off empieza a cotizar. NULL si aún no se conoce (habitual en detecciones tempranas: se sabe QUE ocurrirá antes de saber CUÁNDO). */
  eventDate?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Identificador interno único de la situación especial. UUID v4 generado automáticamente. */
  id: Scalars['ID']['output'];
  /** Identificador secuencial autoincremental para ordenación cronológica interna y referencias legibles. */
  rowId: Scalars['GraphQLInt']['output'];
  /** URL de la fuente que reveló la situación (filing SEC, nota de prensa, artículo). Longitud 2046 por el estándar de URLs del proyecto. NULL si la captura fue manual sin enlace. */
  sourceUrl?: Maybe<Scalars['GraphQLString']['output']>;
  /** Estado de seguimiento de la situación (p.ej. "detected", "under-review", "studied", "expired"). Deliberadamente varchar y no enum: el PRD no cierra su dominio de valores — se convertirá en enum cuando la fase del detector automático defina el ciclo de vida definitivo (mismo criterio que ai-task-config.task en las Open Questions del design). NULL si no se gestiona el seguimiento. */
  status?: Maybe<Scalars['GraphQLString']['output']>;
  /** Resumen libre de la situación: qué se segrega, quién es el activista, qué se reestructura. Contexto para decidir si merece estudio. NULL si no se ha redactado. */
  summary?: Maybe<Scalars['GraphQLString']['output']>;
  /** Tipo de evento corporativo. SPINOFF: segregación de una filial que sale a cotizar por separado. DIVESTITURE: venta de una división o activo material. RESTRUCTURING: reestructuración operativa o financiera. ACTIVIST_13D: presentación de un formulario 13D ante la SEC (inversor activista supera el 5% con intención de influir). Valores UPPERCASE por convención (D3); los literales lowercase del PRD ('spinoff' | 'divestiture' | 'restructuring' | 'activist_13d') son contrato del webhook n8n y se mapean en esa frontera (Fase 5). */
  type: GapFinderSpecialSituationTypeEnum;
  /** Timestamp de la última modificación (p.ej. al conocerse eventDate o avanzar el status de seguimiento). */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export enum GapFinderSpecialSituationTypeEnum {
  ACTIVIST_13D = 'ACTIVIST_13D',
  DIVESTITURE = 'DIVESTITURE',
  RESTRUCTURING = 'RESTRUCTURING',
  SPINOFF = 'SPINOFF'
}

/**
 * A `study_run` non-terminal (QUEUED/RUNNING) with `updatedAt` older than the janitor's
 * `STALE_RUN_MINUTES` (design D6, single source of truth) — the frontend labels this "colgado — el
 * janitor lo pasará a FAILED" (the view anticipates, it does not act).
 */
export type GapFinderStuckStudyRun = {
  __typename?: 'GapFinderStuckStudyRun';
  currentStep?: Maybe<GapFinderStudyRunCurrentStepEnum>;
  id: Scalars['ID']['output'];
  status: GapFinderStudyRunStatusEnum;
  ticker: Scalars['GraphQLString']['output'];
  updatedAt: Scalars['GraphQLISODateTime']['output'];
};

export type GapFinderStudy = {
  __typename?: 'GapFinderStudy';
  /** Percentil 1 año del composite de sentimiento del ACTIVO (sentiment-snapshot scope ASSET del ticker) el día del estudio. La resta assetSentimentPct − sectorSentimentPct aísla el componente idiosincrático del sentimiento. NULL si no había snapshot del activo (FR-18). */
  assetSentimentPct?: Maybe<Scalars['GraphQLFloat']['output']>;
  company?: Maybe<GapFinderCompany>;
  /** FK a la empresa analizada. Indexado: la consulta de evolución (todos los estudios de una empresa ordenados por studyDate) es el acceso principal a esta tabla. Sin navegación inversa en company (D5): company es referenciada por ~10 módulos y solo declara la navegación composicional de tickerHistory. */
  companyId: Scalars['ID']['output'];
  /** Score compuesto del baremo de valoración: gap ajustado por crecimiento y deuda, ponderado por múltiplo (EV/EBITDA 35%, PER fwd 30%, P/FCF 25%, EV/Sales 10%). Es el número del que se deriva el verdict; obligatorio — un estudio sin score no es un estudio, por degradado que llegue el resto. */
  compositeScore: Scalars['GraphQLFloat']['output'];
  /** Timestamp de creación del snapshot (momento en que el pipeline lo persistió). Gestionado automáticamente por la auditoría del módulo. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Ratio deuda total / patrimonio neto. Segunda métrica del bloque de deuda: mide apalancamiento estructural con independencia del ciclo de beneficios. NULL si falta el dato (FR-18). */
  debtEquity?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Timestamp de borrado lógico. NULL indica estudio activo. Se reserva para correcciones administrativas (estudio generado con datos corruptos); borrar estudios rompe la serie de evolución, así que no forma parte del flujo normal. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Enterprise value (marketCap + deuda neta) en el momento del estudio. Numerador de los múltiplos EV/EBITDA y EV/Sales. NULL si falta marketCap o la deuda neta del último ejercicio (degradación FR-18). Magnitud absoluta (D4): decimal[18,2]. */
  enterpriseValue?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Múltiplo EV/EBITDA en el momento del estudio. El múltiplo de mayor peso en el baremo (35%): menos sensible a estructura de capital y política contable que el PER. NULL si EBITDA es negativo o falta el dato (FR-18). */
  evEbitda?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Múltiplo EV/Ventas en el momento del estudio. Peso 10% en el baremo; el recurso para empresas sin beneficios donde PER y EV/EBITDA no aplican. NULL si falta el dato (FR-18). */
  evSales?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Escenario base del rango de valor razonable por acción. Es la referencia contra la que se calcula upsideBasePct y el precio objetivo implícito del estudio. NULL si el rango no pudo calcularse (degradación FR-18, misma condición que fairValueLow). */
  fairValueBase?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Extremo alto (escenario bull) del rango de valor razonable por acción. Cierra el rango bear/base/bull de la cabecera del informe. NULL si el rango no pudo calcularse (degradación FR-18). */
  fairValueHigh?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Extremo bajo (escenario bear) del rango de valor razonable por acción calculado por el baremo. Junto con base y high forma el rango de la cabecera del informe. NULL si el rango no pudo calcularse (depende de estimaciones de consenso; un estudio degradado por falta de consenso se persiste igualmente, FR-18). Familia precios (D4): decimal[12,4]. */
  fairValueLow?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Rentabilidad del flujo de caja libre (FCF / marketCap), el inverso de pFcf. Comparable directamente con la rentabilidad de la renta fija para evaluar el atractivo relativo. NULL si falta el dato (FR-18). */
  fcfYield?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Informe completo estructurado del estudio. Su contrato lo define plantilla-informe-estudio.md (secciones 0-12: cabecera de veredicto, gap descompuesto múltiplo a múltiplo, fundamentales 10 años, comparativa de peers con justificación de composición, deuda en detalle, crecimiento y cuota, track record de proyecciones, contexto de sentimiento, tesis sectorial, evaluación de tesis externa, evolución vs estudio anterior y apéndice de datos con versiones y coste). Es el INPUT del motor de reportes de Catalyst y del dashboard: cualquier número de la cabecera debe poder rastrearse hasta este JSON. NULL en estudios de Fase 1 (aún no hay motor que lo genere). */
  fullReport?: Maybe<Scalars['JSON']['output']>;
  /** Identificador interno único del estudio. UUID v4 generado automáticamente. Referenciado por study-run (studyId, al completarse el pipeline) y, en fases posteriores, por decision (ancla point-in-time del juicio, FR-20). */
  id: Scalars['ID']['output'];
  /** Cobertura de intereses (EBIT / gasto financiero). Mide cuántas veces el beneficio operativo cubre el coste de la deuda; el indicador de estrés financiero más inmediato. NULL si no hay gasto financiero o falta el dato (FR-18). */
  interestCoverage?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** PER medio del índice de mercado de referencia (S&P 500 / Stoxx) en el momento del estudio. La segunda referencia absoluta del informe, el telón de fondo de todas las comparativas. NULL si la fuente no estaba disponible (FR-18). */
  marketAvgPe?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Capitalización bursátil de la empresa en el momento del estudio, en la divisa de cotización. Foto de mercado de la cabecera del informe. NULL si la fuente no la sirvió en el momento del estudio (degradación FR-18: se persiste con lo disponible). Magnitud absoluta (D4): decimal[18,2]. */
  marketCap?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Percentil 1 año del composite de sentimiento de MERCADO (sentiment-snapshot scope MARKET) el día del estudio. Contexto y timing, nunca ajusta el rango de valoración (ADR-005): fuera de extremos (P10-P90) no hay señal. NULL si no había snapshot de mercado ese día (FR-18). */
  marketSentimentPct?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Ratio deuda neta / EBITDA en el momento del estudio. Alimenta el semáforo de deuda del informe con doble vara: absoluta (umbrales) y relativa (vs peers). NULL si EBITDA es negativo o falta el dato (FR-18). */
  netDebtEbitda?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Múltiplo precio / flujo de caja libre en el momento del estudio. Peso 25% en el baremo: el FCF es la métrica menos manipulable contablemente. NULL si el FCF es negativo o falta (FR-18). */
  pFcf?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** PER forward (precio / BPA estimado del próximo ejercicio, según consenso vigente). Múltiplo con peso 30% en el score del baremo. NULL si no hay estimaciones o el BPA estimado es negativo (estudio degradado, FR-18). */
  peFwd?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** PER trailing twelve months (precio / beneficio por acción de los últimos 12 meses) en el momento del estudio. NULL si el dato no pudo calcularse (beneficio negativo o fuente caída — estudio degradado, FR-18). Familia múltiplos/ratios (D4): decimal[10,4]. */
  peTtm?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Mediana del EV/EBITDA del peer group activo en el momento del estudio. Referencia del gap del múltiplo de mayor peso en el baremo. NULL si el peer group no tenía datos suficientes (FR-18). */
  peerMedianEvEbitda?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Mediana del ratio deuda neta / EBITDA del peer group. La vara relativa del semáforo de deuda: 3x puede ser normal en utilities y alarmante en software. NULL si el peer group no tenía datos suficientes (FR-18). */
  peerMedianNetDebtEbitda?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Mediana del PER forward del peer group activo en el momento del estudio. Referencia contra la que se mide el gap del peFwd propio (la mediana resiste outliers mejor que la media). NULL si el peer group no tenía datos suficientes (FR-18). */
  peerMedianPeFwd?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Ratio PEG (PER / crecimiento esperado del BPA). Contextualiza si un PER alto está justificado por crecimiento. NULL si falta el PER o la tasa de crecimiento estimada (FR-18). */
  peg?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Precio de cotización de la acción en el momento del estudio (FMP). Base del seguimiento posterior: el upside y las decisiones se miden contra este precio. Deliberadamente NOT NULL — el único dato de mercado irrenunciable: sin cotización no hay estudio, por degradado que llegue el resto (FR-18 no aplica aquí). Familia precios (D4): decimal[12,4] cubre penny stocks con 4 decimales. */
  price: Scalars['GraphQLFloat']['output'];
  /** Identificador secuencial autoincremental. Uso interno para ordenación cronológica y referencias legibles. No se expone como clave de negocio. */
  rowId: Scalars['GraphQLInt']['output'];
  /** PER medio del sector (referencia absoluta, p.ej. datasets de Damodaran) en el momento del estudio. Permite avisar cuando el peer group entero cotiza caro respecto a su historia — un gap contra peers puede ser espejismo si todo el grupo está inflado. NULL si la fuente no estaba disponible (FR-18). */
  sectorAvgPe?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Tesis sectorial a 5 años (generada por la capa de IA): CAGR estimado del sector con fuentes, drivers, riesgos y el posicionamiento del activo (¿gana o pierde cuota contra ese telón de fondo?). Contrastada con la serie de market-share — si se contradicen, el informe lo señala. NULL si la capa de IA no corrió. */
  sectorOutlook?: Maybe<Scalars['GraphQLString']['output']>;
  /** Percentil 1 año del composite de sentimiento de SECTOR (sentiment-snapshot scope SECTOR del ETF sectorial) el día del estudio. Mismo carácter contextual que marketSentimentPct (ADR-005). NULL si no había snapshot sectorial (FR-18). */
  sectorSentimentPct?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Interpretación textual de la celda de la matriz valoración × sentimiento que aplica al estudio (p.ej. "infravalorada con sentimiento deprimido: contrarian, vigilar catalizadores"). Lectura cualitativa, no entra en el score. NULL si el bloque de sentimiento se degradó (FR-18). */
  sentimentContext?: Maybe<Scalars['GraphQLString']['output']>;
  /** Fecha del estudio — el eje temporal del histórico de evolución. Dos estudios de la misma empresa se comparan por esta fecha para ver cómo se movió el gap. Es la fecha de análisis, no la de ningún dato contable subyacente (esas viven en annual-financial con su filingDate). */
  studyDate: Scalars['GraphQLISODateTime']['output'];
  /** Resumen ejecutivo narrativo del estudio (6-10 líneas, generado por la capa de IA en fases posteriores): qué explica el gap, riesgo dominante y qué tendría que pasar para que se cierre. Prohibido que introduzca cifras que no estén en fullReport — los números los produce el motor, la IA solo los interpreta. NULL si la capa de IA no corrió (Fase 1 o degradación FR-18). */
  thesisSummary?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp de última modificación. En un snapshot inmutable no debería cambiar tras la creación (convención de datos en Fase 1; enforcement con el motor); se mantiene por consistencia con la arquitectura Aurora. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Potencial de revalorización del escenario base: (fairValueBase − price) / price, expresado como porcentaje. El número que se sigue en la serie de evolución junto a verdict y compositeScore. NULL cuando fairValueBase es NULL (degradación FR-18). Familia porcentajes/retornos (D4): decimal[8,4]. */
  upsideBasePct?: Maybe<Scalars['GraphQLFloat']['output']>;
  /** Veredicto del baremo en 5 niveles, derivado de compositeScore (prima/descuento ajustado vs peers y referencias, spec §4: positivo = caro, negativo = barato). HIGHLY_OVERVALUED: prima extrema (gap ajustado > +30%). OVERVALUED: prima positiva — cotiza por encima de su valor razonable. FAIRLY_VALUED: dentro del rango justo. UNDERVALUED: descuento — gap negativo vs peers/referencias. HIGHLY_UNDERVALUED: descuento extremo (candidata a revisión prioritaria). Valores UPPERCASE por convención (D3); los literales españoles del SQL original ('altamente_sobrevalorada'...'altamente_infravalorada') son contrato del webhook n8n y se mapean en esa frontera (Fase 5). Obligatorio: es la conclusión del estudio. */
  verdict: GapFinderStudyVerdictEnum;
};

export type GapFinderStudyRun = {
  __typename?: 'GapFinderStudyRun';
  /** Timestamp de creación del registro. Gestionado automáticamente por la auditoría del módulo. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Paso del pipeline en curso cuando status es RUNNING. INGESTION: descarga de fundamentales y datos de mercado. PEERS: construcción/curación del peer group. CALCULATION: baremo y rango de valoración. SENTIMENT: captura de los tres niveles de sentimiento. AI_ANALYSIS: narrativa y tesis sectorial. PERSISTENCE: escritura del snapshot study. NULL cuando el run no está en ejecución (QUEUED, DONE, FAILED). Valores UPPERCASE por D3; los literales españoles del SQL original ('ingesta' | 'peers' | 'calculo' | 'sentimiento' | 'analisis_ia' | 'persistencia') son contrato del webhook n8n y se mapean en esa frontera (Fase 5). */
  currentStep?: Maybe<GapFinderStudyRunCurrentStepEnum>;
  /** Timestamp de borrado lógico. NULL indica registro activo. Los runs son historial operativo; se conservan para trazabilidad y solo se borran en limpiezas de retención. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Mensaje o traza del error que abortó la ejecución. NULL salvo en status FAILED. Insumo del diagnóstico manual y del reintento; no se estructura (texto libre) porque las causas posibles abarcan desde APIs caídas hasta validaciones de datos. */
  error?: Maybe<Scalars['GraphQLString']['output']>;
  /** Timestamp de finalización (transición a DONE o FAILED). NULL mientras el run sigue en QUEUED o RUNNING. La diferencia finishedAt − startedAt mide la duración total del pipeline. */
  finishedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Identificador interno único de la ejecución. UUID v4 generado automáticamente. Es el id que la UI usa para hacer polling del estado del pipeline. */
  id: Scalars['ID']['output'];
  /** Nota libre con el porqué del estudio ("compra nueva en dataroma", "el sector ha corregido un 20%"). Contexto para el histórico: la cabecera del informe la muestra junto al origen para que, meses después, se recuerde qué motivó el análisis. NULL si no se aportó. */
  note?: Maybe<Scalars['GraphQLString']['output']>;
  /** Qué disparó el estudio. MANUAL: lanzado a mano por el usuario. IDEA: derivado del triaje de una investment-idea. SPECIAL_SITUATION: disparado por la detección de una situación especial (spin-off, 13D...). REQUARTERLY: re-estudio periódico programado tras resultados trimestrales. Valores UPPERCASE por convención (D3); los literales lowercase del PRD ('manual' | 'idea' | 'special_situation' | 'requarterly') son contrato del webhook n8n y se mapean en esa frontera (Fase 5). Obligatorio: todo run declara su motivo. */
  origin: GapFinderStudyRunOriginEnum;
  /** Identificador secuencial autoincremental. Ordena cronológicamente la cola de ejecuciones y da una referencia legible en depuración. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp de arranque del run (encolado). Obligatorio: toda ejecución nace con su marca temporal, base para ordenar la cola y medir duraciones. */
  startedAt: Scalars['GraphQLISODateTime']['output'];
  /** Estado de la ejecución en el pipeline. QUEUED: encolada, pendiente de arrancar. RUNNING: en ejecución (ver currentStep). DONE: completada con éxito (studyId rellenado). FAILED: abortada (ver error). Valores UPPERCASE por convención (D3); mapeo lowercase↔UPPERCASE en la frontera n8n (Fase 5). Indexado para los filtros del panel de monitorización (runs en curso, fallos pendientes). */
  status: GapFinderStudyRunStatusEnum;
  study?: Maybe<GapFinderStudy>;
  /** FK al snapshot study resultante. NULL mientras el pipeline no ha terminado (QUEUED, RUNNING) o si falló (FAILED); se rellena en la transición a DONE, en el paso PERSISTENCE. Sin navegación inversa en study (D5): la relación run→study se consulta desde el run. */
  studyId?: Maybe<Scalars['ID']['output']>;
  /** Símbolo bursátil objetivo del estudio. Texto plano, NO FK a company: el run puede arrancar antes de que la empresa exista en base de datos (la crea el pipeline en la fase de ingesta). La resolución ticker→companyId ocurre dentro del pipeline, no en este esquema. Indexado para listar el histórico de ejecuciones de un ticker. */
  ticker: Scalars['GraphQLString']['output'];
  /** Timestamp de la última modificación (transiciones de status y currentStep durante la ejecución). */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export enum GapFinderStudyRunCurrentStepEnum {
  AI_ANALYSIS = 'AI_ANALYSIS',
  CALCULATION = 'CALCULATION',
  INGESTION = 'INGESTION',
  PEERS = 'PEERS',
  PERSISTENCE = 'PERSISTENCE',
  SENTIMENT = 'SENTIMENT'
}

export enum GapFinderStudyRunOriginEnum {
  IDEA = 'IDEA',
  MANUAL = 'MANUAL',
  REQUARTERLY = 'REQUARTERLY',
  SPECIAL_SITUATION = 'SPECIAL_SITUATION'
}

export enum GapFinderStudyRunStatusEnum {
  DONE = 'DONE',
  FAILED = 'FAILED',
  QUEUED = 'QUEUED',
  RUNNING = 'RUNNING'
}

export enum GapFinderStudyVerdictEnum {
  FAIRLY_VALUED = 'FAIRLY_VALUED',
  HIGHLY_OVERVALUED = 'HIGHLY_OVERVALUED',
  HIGHLY_UNDERVALUED = 'HIGHLY_UNDERVALUED',
  OVERVALUED = 'OVERVALUED',
  UNDERVALUED = 'UNDERVALUED'
}

export type GapFinderSurveillanceCompanySummary = {
  __typename?: 'GapFinderSurveillanceCompanySummary';
  id: Scalars['ID']['output'];
  name?: Maybe<Scalars['GraphQLString']['output']>;
  ticker: Scalars['GraphQLString']['output'];
};

export type GapFinderSurveillanceDecisionSummary = {
  __typename?: 'GapFinderSurveillanceDecisionSummary';
  comment: Scalars['GraphQLString']['output'];
  id: Scalars['ID']['output'];
  interestPriceHigh?: Maybe<Scalars['GraphQLFloat']['output']>;
  interestPriceLow?: Maybe<Scalars['GraphQLFloat']['output']>;
  killCriteria?: Maybe<Scalars['JSON']['output']>;
  outcome: GapFinderDecisionOutcomeEnum;
  ownThesis?: Maybe<Scalars['GraphQLString']['output']>;
  priceAtDecision: Scalars['GraphQLFloat']['output'];
  waitKind?: Maybe<GapFinderDecisionWaitKindEnum>;
};

export type GapFinderSurveillanceLatentPnl = {
  __typename?: 'GapFinderSurveillanceLatentPnl';
  latentPnl: Scalars['GraphQLFloat']['output'];
  latentPnlPct: Scalars['GraphQLFloat']['output'];
};

/** One OPEN position row, enriched with latent P/L against the live quote (design D3). */
export type GapFinderSurveillancePositionRow = {
  __typename?: 'GapFinderSurveillancePositionRow';
  company: GapFinderSurveillanceCompanySummary;
  decision: GapFinderSurveillanceDecisionSummary;
  degraded: Scalars['Boolean']['output'];
  entryPrice: Scalars['GraphQLFloat']['output'];
  killCriteria: Array<GapFinderKillCriterionEvaluation>;
  latentPnl?: Maybe<GapFinderSurveillanceLatentPnl>;
  positionId: Scalars['ID']['output'];
  quantity: Scalars['GraphQLFloat']['output'];
  quote?: Maybe<Scalars['GraphQLFloat']['output']>;
};

export type GapFinderSurveillancePriceRange = {
  __typename?: 'GapFinderSurveillancePriceRange';
  distancePct: Scalars['GraphQLFloat']['output'];
  inRange: Scalars['Boolean']['output'];
};

export type GapFinderSurveillanceSnapshot = {
  __typename?: 'GapFinderSurveillanceSnapshot';
  positions: Array<GapFinderSurveillancePositionRow>;
  watchlist: Array<GapFinderSurveillanceWatchlistRow>;
};

/**
 * One active watchlist row (WAITING|ALERTED), enriched with the live evaluation (design D3). A
 * `degraded: true` row means the live source failed for its ticker — `quote` is null and
 * `killCriteria`/`range` reflect the honest UNMEASURABLE/null degradation, never a fabricated value.
 */
export type GapFinderSurveillanceWatchlistRow = {
  __typename?: 'GapFinderSurveillanceWatchlistRow';
  company: GapFinderSurveillanceCompanySummary;
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  decision: GapFinderSurveillanceDecisionSummary;
  degraded: Scalars['Boolean']['output'];
  earningsNear: Scalars['Boolean']['output'];
  killCriteria: Array<GapFinderKillCriterionEvaluation>;
  nextEarnings?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  notes?: Maybe<Scalars['GraphQLString']['output']>;
  quote?: Maybe<Scalars['GraphQLFloat']['output']>;
  range?: Maybe<GapFinderSurveillancePriceRange>;
  status: GapFinderWatchlistItemStatusEnum;
  watchlistItemId: Scalars['ID']['output'];
};

/**
 * V8 «Salud del sistema» — the full system-health aggregation (design D5): sources + crons +
 * pipeline, server-side, over data already persisted (NEVER calls a live source itself).
 */
export type GapFinderSystemHealth = {
  __typename?: 'GapFinderSystemHealth';
  crons: Array<GapFinderCronHealth>;
  pipeline: GapFinderPipelineHealth;
  sources: Array<GapFinderSourceHealth>;
};

export type GapFinderTickerHistory = {
  __typename?: 'GapFinderTickerHistory';
  company?: Maybe<GapFinderCompany>;
  /** FK a la empresa cuyo ticker cambió. Cada fila cuelga de exactamente una empresa (D5); company ya existe en el momento de generar este módulo (orden de dependencia del lote), por lo que se mantiene la restricción de integridad referencial real (avoidConstraint: false). */
  companyId: Scalars['ID']['output'];
  /** Timestamp de creación del registro de historial. Gestionado automáticamente por la auditoría del módulo. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Timestamp de borrado lógico. NULL indica registro activo. Se conserva por defecto: es historial, no debería borrarse salvo corrección de un error de captura. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Identificador interno único de la fila de historial. UUID v4 generado automáticamente. */
  id: Scalars['ID']['output'];
  /** Identificador secuencial autoincremental para ordenación cronológica interna y referencias legibles. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Símbolo bursátil que tuvo la empresa durante el periodo [validFrom, validTo). No es único a nivel de tabla: distintas empresas pueden haber usado el mismo símbolo en épocas distintas (reciclado de tickers tras un delisting). */
  ticker: Scalars['GraphQLString']['output'];
  /** Timestamp de la última modificación del registro (p.ej. al cerrar validTo). */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Fecha desde la que este ticker estuvo (o está) vigente para la empresa. Obligatoria: toda fila de historial representa un periodo con inicio conocido. */
  validFrom: Scalars['GraphQLISODateTime']['output'];
  /** Fecha hasta la que este ticker estuvo vigente. NULL indica que el ticker sigue vigente (fila abierta, coincide normalmente con el valor actual de company.ticker). Se rellena en el momento en que se registra el siguiente cambio. */
  validTo?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type GapFinderUpdateAiPriceByIdInput = {
  cachedPerMtok?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id: Scalars['ID']['input'];
  inputPerMtok?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  model?: InputMaybe<Scalars['GraphQLString']['input']>;
  outputPerMtok?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  provider?: InputMaybe<Scalars['GraphQLString']['input']>;
  validFrom?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
};

export type GapFinderUpdateAiPricesInput = {
  cachedPerMtok?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  inputPerMtok?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  model?: InputMaybe<Scalars['GraphQLString']['input']>;
  outputPerMtok?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  provider?: InputMaybe<Scalars['GraphQLString']['input']>;
  validFrom?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
};

export type GapFinderUpdateAiTaskConfigByIdInput = {
  fallback?: InputMaybe<Scalars['JSON']['input']>;
  id: Scalars['ID']['input'];
  model?: InputMaybe<Scalars['GraphQLString']['input']>;
  params?: InputMaybe<Scalars['JSON']['input']>;
  provider?: InputMaybe<Scalars['GraphQLString']['input']>;
  task?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type GapFinderUpdateAiTaskConfigsInput = {
  fallback?: InputMaybe<Scalars['JSON']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  model?: InputMaybe<Scalars['GraphQLString']['input']>;
  params?: InputMaybe<Scalars['JSON']['input']>;
  provider?: InputMaybe<Scalars['GraphQLString']['input']>;
  task?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type GapFinderUpdateAiUsageByIdInput = {
  cachedTokens?: InputMaybe<Scalars['GraphQLInt']['input']>;
  calledAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  costUsd?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id: Scalars['ID']['input'];
  inputTokens?: InputMaybe<Scalars['GraphQLInt']['input']>;
  model?: InputMaybe<Scalars['GraphQLString']['input']>;
  outputTokens?: InputMaybe<Scalars['GraphQLInt']['input']>;
  promptVersion?: InputMaybe<Scalars['GraphQLString']['input']>;
  provider?: InputMaybe<Scalars['GraphQLString']['input']>;
  studyRunId?: InputMaybe<Scalars['ID']['input']>;
  task?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type GapFinderUpdateAiUsagesInput = {
  cachedTokens?: InputMaybe<Scalars['GraphQLInt']['input']>;
  calledAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  costUsd?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  inputTokens?: InputMaybe<Scalars['GraphQLInt']['input']>;
  model?: InputMaybe<Scalars['GraphQLString']['input']>;
  outputTokens?: InputMaybe<Scalars['GraphQLInt']['input']>;
  promptVersion?: InputMaybe<Scalars['GraphQLString']['input']>;
  provider?: InputMaybe<Scalars['GraphQLString']['input']>;
  studyRunId?: InputMaybe<Scalars['ID']['input']>;
  task?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type GapFinderUpdateAnalystEstimateByIdInput = {
  analystCount?: InputMaybe<Scalars['GraphQLInt']['input']>;
  companyId?: InputMaybe<Scalars['ID']['input']>;
  epsEstimate?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  estimateDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  revenueEstimate?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  revenueEstimateHigh?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  revenueEstimateLow?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  source?: InputMaybe<Scalars['GraphQLString']['input']>;
  targetFiscalYear?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type GapFinderUpdateAnalystEstimatesInput = {
  analystCount?: InputMaybe<Scalars['GraphQLInt']['input']>;
  companyId?: InputMaybe<Scalars['ID']['input']>;
  epsEstimate?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  estimateDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  revenueEstimate?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  revenueEstimateHigh?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  revenueEstimateLow?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  source?: InputMaybe<Scalars['GraphQLString']['input']>;
  targetFiscalYear?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type GapFinderUpdateAnnualFinancialByIdInput = {
  cash?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  companyId?: InputMaybe<Scalars['ID']['input']>;
  ebit?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  ebitda?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  ebitdaMargin?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  equity?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fcf?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  filingDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  fiscalPeriodEnd?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  fiscalYear?: InputMaybe<Scalars['GraphQLInt']['input']>;
  grossMargin?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id: Scalars['ID']['input'];
  ingestedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  netDebt?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  netIncome?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  netMargin?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  reportedCurrency?: InputMaybe<Scalars['GraphQLString']['input']>;
  revenue?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  roe?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  roic?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  sharesOutstanding?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  source?: InputMaybe<Scalars['GraphQLString']['input']>;
  totalDebt?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type GapFinderUpdateAnnualFinancialsInput = {
  cash?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  companyId?: InputMaybe<Scalars['ID']['input']>;
  ebit?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  ebitda?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  ebitdaMargin?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  equity?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fcf?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  filingDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  fiscalPeriodEnd?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  fiscalYear?: InputMaybe<Scalars['GraphQLInt']['input']>;
  grossMargin?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  ingestedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  netDebt?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  netIncome?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  netMargin?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  reportedCurrency?: InputMaybe<Scalars['GraphQLString']['input']>;
  revenue?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  roe?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  roic?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  sharesOutstanding?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  source?: InputMaybe<Scalars['GraphQLString']['input']>;
  totalDebt?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type GapFinderUpdateBacktestResultByIdInput = {
  asOf?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  backtestRunId?: InputMaybe<Scalars['ID']['input']>;
  companyId?: InputMaybe<Scalars['ID']['input']>;
  compositeScore?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fwdReturn6M?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fwdReturn12M?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fwdReturn24M?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id: Scalars['ID']['input'];
  marketReturn12M?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  sectorReturn12M?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  verdict?: InputMaybe<GapFinderBacktestResultVerdictEnum>;
};

export type GapFinderUpdateBacktestResultsInput = {
  asOf?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  backtestRunId?: InputMaybe<Scalars['ID']['input']>;
  companyId?: InputMaybe<Scalars['ID']['input']>;
  compositeScore?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fwdReturn6M?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fwdReturn12M?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fwdReturn24M?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  marketReturn12M?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  sectorReturn12M?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  verdict?: InputMaybe<GapFinderBacktestResultVerdictEnum>;
};

export type GapFinderUpdateBacktestRunByIdInput = {
  currentStep?: InputMaybe<Scalars['GraphQLString']['input']>;
  engineVersion?: InputMaybe<Scalars['GraphQLString']['input']>;
  error?: InputMaybe<Scalars['GraphQLString']['input']>;
  finishedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  params?: InputMaybe<Scalars['JSON']['input']>;
  periodEnd?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  periodStart?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  rebalance?: InputMaybe<Scalars['GraphQLString']['input']>;
  startedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  status?: InputMaybe<GapFinderBacktestRunStatusEnum>;
  universe?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type GapFinderUpdateBacktestRunsInput = {
  currentStep?: InputMaybe<Scalars['GraphQLString']['input']>;
  engineVersion?: InputMaybe<Scalars['GraphQLString']['input']>;
  error?: InputMaybe<Scalars['GraphQLString']['input']>;
  finishedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  params?: InputMaybe<Scalars['JSON']['input']>;
  periodEnd?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  periodStart?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  rebalance?: InputMaybe<Scalars['GraphQLString']['input']>;
  startedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  status?: InputMaybe<GapFinderBacktestRunStatusEnum>;
  universe?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type GapFinderUpdateCompaniesInput = {
  cik?: InputMaybe<Scalars['GraphQLString']['input']>;
  country?: InputMaybe<Scalars['GraphQLString']['input']>;
  fiscalYearEnd?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  industry?: InputMaybe<Scalars['GraphQLString']['input']>;
  isin?: InputMaybe<Scalars['GraphQLString']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  reportingCurrency?: InputMaybe<Scalars['GraphQLString']['input']>;
  sector?: InputMaybe<Scalars['GraphQLString']['input']>;
  ticker?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type GapFinderUpdateCompanyByIdInput = {
  cik?: InputMaybe<Scalars['GraphQLString']['input']>;
  country?: InputMaybe<Scalars['GraphQLString']['input']>;
  fiscalYearEnd?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  industry?: InputMaybe<Scalars['GraphQLString']['input']>;
  isin?: InputMaybe<Scalars['GraphQLString']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
  reportingCurrency?: InputMaybe<Scalars['GraphQLString']['input']>;
  sector?: InputMaybe<Scalars['GraphQLString']['input']>;
  ticker?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type GapFinderUpdateDecisionByIdInput = {
  benchmarkMarket?: InputMaybe<Scalars['GraphQLString']['input']>;
  benchmarkSector?: InputMaybe<Scalars['GraphQLString']['input']>;
  comment?: InputMaybe<Scalars['GraphQLString']['input']>;
  companyId?: InputMaybe<Scalars['ID']['input']>;
  discardCategory?: InputMaybe<GapFinderDecisionDiscardCategoryEnum>;
  id: Scalars['ID']['input'];
  interestPriceHigh?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  interestPriceLow?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  killCriteria?: InputMaybe<Scalars['JSON']['input']>;
  outcome?: InputMaybe<GapFinderDecisionOutcomeEnum>;
  ownThesis?: InputMaybe<Scalars['GraphQLString']['input']>;
  priceAtDecision?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  studyId?: InputMaybe<Scalars['ID']['input']>;
  waitKind?: InputMaybe<GapFinderDecisionWaitKindEnum>;
};

export type GapFinderUpdateDecisionReviewByIdInput = {
  alphaVsMarketPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  alphaVsSectorPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  assetReturnPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  computedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  decisionId?: InputMaybe<Scalars['ID']['input']>;
  horizonMonths?: InputMaybe<Scalars['GraphQLInt']['input']>;
  id: Scalars['ID']['input'];
  marketReturnPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  rangeReached?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  sectorReturnPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type GapFinderUpdateDecisionReviewsInput = {
  alphaVsMarketPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  alphaVsSectorPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  assetReturnPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  computedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  decisionId?: InputMaybe<Scalars['ID']['input']>;
  horizonMonths?: InputMaybe<Scalars['GraphQLInt']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  marketReturnPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  rangeReached?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  sectorReturnPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type GapFinderUpdateDecisionsInput = {
  benchmarkMarket?: InputMaybe<Scalars['GraphQLString']['input']>;
  benchmarkSector?: InputMaybe<Scalars['GraphQLString']['input']>;
  comment?: InputMaybe<Scalars['GraphQLString']['input']>;
  companyId?: InputMaybe<Scalars['ID']['input']>;
  discardCategory?: InputMaybe<GapFinderDecisionDiscardCategoryEnum>;
  id?: InputMaybe<Scalars['ID']['input']>;
  interestPriceHigh?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  interestPriceLow?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  killCriteria?: InputMaybe<Scalars['JSON']['input']>;
  outcome?: InputMaybe<GapFinderDecisionOutcomeEnum>;
  ownThesis?: InputMaybe<Scalars['GraphQLString']['input']>;
  priceAtDecision?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  studyId?: InputMaybe<Scalars['ID']['input']>;
  waitKind?: InputMaybe<GapFinderDecisionWaitKindEnum>;
};

export type GapFinderUpdateFxRateByIdInput = {
  baseCurrency?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  ingestedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  quoteCurrency?: InputMaybe<Scalars['GraphQLString']['input']>;
  rate?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  rateDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  source?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type GapFinderUpdateFxRatesInput = {
  baseCurrency?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  ingestedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  quoteCurrency?: InputMaybe<Scalars['GraphQLString']['input']>;
  rate?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  rateDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  source?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type GapFinderUpdateHistoricalPriceByIdInput = {
  close?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  companyId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  ingestedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  marketCap?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  priceDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  source?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type GapFinderUpdateHistoricalPricesInput = {
  close?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  companyId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  ingestedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  marketCap?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  priceDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  source?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type GapFinderUpdateIngestionQuarantineByIdInput = {
  id: Scalars['ID']['input'];
  isResolved?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  payload?: InputMaybe<Scalars['JSON']['input']>;
  ruleViolated?: InputMaybe<Scalars['GraphQLString']['input']>;
  source?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type GapFinderUpdateIngestionQuarantinesInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  isResolved?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  payload?: InputMaybe<Scalars['JSON']['input']>;
  ruleViolated?: InputMaybe<Scalars['GraphQLString']['input']>;
  source?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type GapFinderUpdateInvestmentIdeaByIdInput = {
  action?: InputMaybe<GapFinderInvestmentIdeaActionEnum>;
  capturedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  discardCategory?: InputMaybe<GapFinderInvestmentIdeaDiscardCategoryEnum>;
  discardComment?: InputMaybe<Scalars['GraphQLString']['input']>;
  discardedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  investor?: InputMaybe<Scalars['GraphQLString']['input']>;
  isStudied?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  raw?: InputMaybe<Scalars['JSON']['input']>;
  source?: InputMaybe<Scalars['GraphQLString']['input']>;
  ticker?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type GapFinderUpdateInvestmentIdeasInput = {
  action?: InputMaybe<GapFinderInvestmentIdeaActionEnum>;
  capturedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  discardCategory?: InputMaybe<GapFinderInvestmentIdeaDiscardCategoryEnum>;
  discardComment?: InputMaybe<Scalars['GraphQLString']['input']>;
  discardedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  investor?: InputMaybe<Scalars['GraphQLString']['input']>;
  isStudied?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  raw?: InputMaybe<Scalars['JSON']['input']>;
  source?: InputMaybe<Scalars['GraphQLString']['input']>;
  ticker?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type GapFinderUpdateMarketShareByIdInput = {
  companyId?: InputMaybe<Scalars['ID']['input']>;
  engineVersion?: InputMaybe<Scalars['GraphQLString']['input']>;
  fiscalYear?: InputMaybe<Scalars['GraphQLInt']['input']>;
  id: Scalars['ID']['input'];
  peerGroupHash?: InputMaybe<Scalars['GraphQLString']['input']>;
  revenueSharePct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type GapFinderUpdateMarketSharesInput = {
  companyId?: InputMaybe<Scalars['ID']['input']>;
  engineVersion?: InputMaybe<Scalars['GraphQLString']['input']>;
  fiscalYear?: InputMaybe<Scalars['GraphQLInt']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  peerGroupHash?: InputMaybe<Scalars['GraphQLString']['input']>;
  revenueSharePct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type GapFinderUpdatePeerGroupByIdInput = {
  companyId?: InputMaybe<Scalars['ID']['input']>;
  curationReason?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  peerCompanyId?: InputMaybe<Scalars['ID']['input']>;
  source?: InputMaybe<GapFinderPeerGroupSourceEnum>;
};

export type GapFinderUpdatePeerGroupsInput = {
  companyId?: InputMaybe<Scalars['ID']['input']>;
  curationReason?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  peerCompanyId?: InputMaybe<Scalars['ID']['input']>;
  source?: InputMaybe<GapFinderPeerGroupSourceEnum>;
};

export type GapFinderUpdatePositionByIdInput = {
  alphaVsMarketPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  alphaVsSectorPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  benchmarkMarketReturnPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  benchmarkSectorReturnPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  closedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  companyId?: InputMaybe<Scalars['ID']['input']>;
  decisionId?: InputMaybe<Scalars['ID']['input']>;
  exitKillCriterion?: InputMaybe<Scalars['GraphQLString']['input']>;
  exitReason?: InputMaybe<GapFinderPositionExitReasonEnum>;
  id: Scalars['ID']['input'];
  openedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  realizedPnl?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  realizedPnlPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  status?: InputMaybe<GapFinderPositionStatusEnum>;
};

export type GapFinderUpdatePositionEventByIdInput = {
  eventDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  kind?: InputMaybe<GapFinderPositionEventKindEnum>;
  positionId?: InputMaybe<Scalars['ID']['input']>;
  price?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  quantity?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type GapFinderUpdatePositionEventsInput = {
  eventDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  kind?: InputMaybe<GapFinderPositionEventKindEnum>;
  positionId?: InputMaybe<Scalars['ID']['input']>;
  price?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  quantity?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type GapFinderUpdatePositionsInput = {
  alphaVsMarketPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  alphaVsSectorPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  benchmarkMarketReturnPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  benchmarkSectorReturnPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  closedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  companyId?: InputMaybe<Scalars['ID']['input']>;
  decisionId?: InputMaybe<Scalars['ID']['input']>;
  exitKillCriterion?: InputMaybe<Scalars['GraphQLString']['input']>;
  exitReason?: InputMaybe<GapFinderPositionExitReasonEnum>;
  id?: InputMaybe<Scalars['ID']['input']>;
  openedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  realizedPnl?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  realizedPnlPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  status?: InputMaybe<GapFinderPositionStatusEnum>;
};

export type GapFinderUpdateSentimentSnapshotByIdInput = {
  aaiiSpread?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  breadthPctAbove200Ma?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  compositeScore?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  daysToCover?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  etfFlows1M?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  hySpread?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id: Scalars['ID']['input'];
  insiderNetBuys?: InputMaybe<Scalars['GraphQLInt']['input']>;
  ivRank?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mentionVolume?: InputMaybe<Scalars['GraphQLInt']['input']>;
  newsSentiment?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  percentile1Y?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  putCall?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  raw?: InputMaybe<Scalars['JSON']['input']>;
  relStrength3M?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  revisionRatio?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  scope?: InputMaybe<GapFinderSentimentSnapshotScopeEnum>;
  scopeKey?: InputMaybe<Scalars['GraphQLString']['input']>;
  shortInterestPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  snapshotDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  socialBullRatio?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  vix?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  vixTermRatio?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type GapFinderUpdateSentimentSnapshotsInput = {
  aaiiSpread?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  breadthPctAbove200Ma?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  compositeScore?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  daysToCover?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  etfFlows1M?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  hySpread?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  insiderNetBuys?: InputMaybe<Scalars['GraphQLInt']['input']>;
  ivRank?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  mentionVolume?: InputMaybe<Scalars['GraphQLInt']['input']>;
  newsSentiment?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  percentile1Y?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  putCall?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  raw?: InputMaybe<Scalars['JSON']['input']>;
  relStrength3M?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  revisionRatio?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  scope?: InputMaybe<GapFinderSentimentSnapshotScopeEnum>;
  scopeKey?: InputMaybe<Scalars['GraphQLString']['input']>;
  shortInterestPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  snapshotDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  socialBullRatio?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  vix?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  vixTermRatio?: InputMaybe<Scalars['GraphQLFloat']['input']>;
};

export type GapFinderUpdateSourceRegistriesInput = {
  capabilities?: InputMaybe<Scalars['JSON']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  health?: InputMaybe<GapFinderSourceRegistryHealthEnum>;
  id?: InputMaybe<Scalars['ID']['input']>;
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  lastHealthcheck?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  lastLatencyMs?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type GapFinderUpdateSourceRegistryByIdInput = {
  capabilities?: InputMaybe<Scalars['JSON']['input']>;
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  health?: InputMaybe<GapFinderSourceRegistryHealthEnum>;
  id: Scalars['ID']['input'];
  isActive?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  lastHealthcheck?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  lastLatencyMs?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type GapFinderUpdateSpecialSituationByIdInput = {
  companyId?: InputMaybe<Scalars['ID']['input']>;
  detectedDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  eventDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  sourceUrl?: InputMaybe<Scalars['GraphQLString']['input']>;
  status?: InputMaybe<Scalars['GraphQLString']['input']>;
  summary?: InputMaybe<Scalars['GraphQLString']['input']>;
  type?: InputMaybe<GapFinderSpecialSituationTypeEnum>;
};

export type GapFinderUpdateSpecialSituationsInput = {
  companyId?: InputMaybe<Scalars['ID']['input']>;
  detectedDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  eventDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  sourceUrl?: InputMaybe<Scalars['GraphQLString']['input']>;
  status?: InputMaybe<Scalars['GraphQLString']['input']>;
  summary?: InputMaybe<Scalars['GraphQLString']['input']>;
  type?: InputMaybe<GapFinderSpecialSituationTypeEnum>;
};

export type GapFinderUpdateStudiesInput = {
  assetSentimentPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  companyId?: InputMaybe<Scalars['ID']['input']>;
  compositeScore?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  debtEquity?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  enterpriseValue?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  evEbitda?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  evSales?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fairValueBase?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fairValueHigh?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fairValueLow?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fcfYield?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fullReport?: InputMaybe<Scalars['JSON']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  interestCoverage?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  marketAvgPe?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  marketCap?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  marketSentimentPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  netDebtEbitda?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  pFcf?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  peFwd?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  peTtm?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  peerMedianEvEbitda?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  peerMedianNetDebtEbitda?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  peerMedianPeFwd?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  peg?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  price?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  sectorAvgPe?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  sectorOutlook?: InputMaybe<Scalars['GraphQLString']['input']>;
  sectorSentimentPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  sentimentContext?: InputMaybe<Scalars['GraphQLString']['input']>;
  studyDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  thesisSummary?: InputMaybe<Scalars['GraphQLString']['input']>;
  upsideBasePct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  verdict?: InputMaybe<GapFinderStudyVerdictEnum>;
};

export type GapFinderUpdateStudyByIdInput = {
  assetSentimentPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  companyId?: InputMaybe<Scalars['ID']['input']>;
  compositeScore?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  debtEquity?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  enterpriseValue?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  evEbitda?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  evSales?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fairValueBase?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fairValueHigh?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fairValueLow?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fcfYield?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  fullReport?: InputMaybe<Scalars['JSON']['input']>;
  id: Scalars['ID']['input'];
  interestCoverage?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  marketAvgPe?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  marketCap?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  marketSentimentPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  netDebtEbitda?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  pFcf?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  peFwd?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  peTtm?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  peerMedianEvEbitda?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  peerMedianNetDebtEbitda?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  peerMedianPeFwd?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  peg?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  price?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  sectorAvgPe?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  sectorOutlook?: InputMaybe<Scalars['GraphQLString']['input']>;
  sectorSentimentPct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  sentimentContext?: InputMaybe<Scalars['GraphQLString']['input']>;
  studyDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  thesisSummary?: InputMaybe<Scalars['GraphQLString']['input']>;
  upsideBasePct?: InputMaybe<Scalars['GraphQLFloat']['input']>;
  verdict?: InputMaybe<GapFinderStudyVerdictEnum>;
};

export type GapFinderUpdateStudyRunByIdInput = {
  currentStep?: InputMaybe<GapFinderStudyRunCurrentStepEnum>;
  error?: InputMaybe<Scalars['GraphQLString']['input']>;
  finishedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id: Scalars['ID']['input'];
  note?: InputMaybe<Scalars['GraphQLString']['input']>;
  origin?: InputMaybe<GapFinderStudyRunOriginEnum>;
  startedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  status?: InputMaybe<GapFinderStudyRunStatusEnum>;
  studyId?: InputMaybe<Scalars['ID']['input']>;
  ticker?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type GapFinderUpdateStudyRunsInput = {
  currentStep?: InputMaybe<GapFinderStudyRunCurrentStepEnum>;
  error?: InputMaybe<Scalars['GraphQLString']['input']>;
  finishedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  note?: InputMaybe<Scalars['GraphQLString']['input']>;
  origin?: InputMaybe<GapFinderStudyRunOriginEnum>;
  startedAt?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  status?: InputMaybe<GapFinderStudyRunStatusEnum>;
  studyId?: InputMaybe<Scalars['ID']['input']>;
  ticker?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type GapFinderUpdateTickerHistoriesInput = {
  companyId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  ticker?: InputMaybe<Scalars['GraphQLString']['input']>;
  validFrom?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  validTo?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
};

export type GapFinderUpdateTickerHistoryByIdInput = {
  companyId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  ticker?: InputMaybe<Scalars['GraphQLString']['input']>;
  validFrom?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  validTo?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
};

export type GapFinderUpdateWatchlistItemByIdInput = {
  companyId?: InputMaybe<Scalars['ID']['input']>;
  decisionId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  nextEarnings?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  status?: InputMaybe<GapFinderWatchlistItemStatusEnum>;
};

export type GapFinderUpdateWatchlistItemsInput = {
  companyId?: InputMaybe<Scalars['ID']['input']>;
  decisionId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  nextEarnings?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  notes?: InputMaybe<Scalars['GraphQLString']['input']>;
  status?: InputMaybe<GapFinderWatchlistItemStatusEnum>;
};

export type GapFinderValidateTickerResult = {
  __typename?: 'GapFinderValidateTickerResult';
  currency?: Maybe<Scalars['GraphQLString']['output']>;
  exchange?: Maybe<Scalars['GraphQLString']['output']>;
  name?: Maybe<Scalars['GraphQLString']['output']>;
  valid: Scalars['Boolean']['output'];
};

/**
 * Eficacia de esperas (V6, design D3/D5), derived from the watchlist-item lifecycle (no persisted
 * `rangeReached` sample in v1).
 */
export type GapFinderWaitEfficacy = {
  __typename?: 'GapFinderWaitEfficacy';
  notReached: Scalars['GraphQLInt']['output'];
  reachedExecuted: Scalars['GraphQLInt']['output'];
  reachedNotExecuted: Scalars['GraphQLInt']['output'];
};

export type GapFinderWatchlistItem = {
  __typename?: 'GapFinderWatchlistItem';
  company?: Maybe<GapFinderCompany>;
  /** FK a la empresa vigilada. Denormalización deliberada respecto a decision.companyId: la watchlist se lista por empresa sin pasar por la decisión. Indexada por ese acceso. Sin navegación inversa en company (D5). */
  companyId: Scalars['ID']['output'];
  /** Timestamp de alta en la watchlist. Gestionado automáticamente por la auditoría del módulo. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  decision?: Maybe<GapFinderDecision>;
  /** FK a la decisión que originó la vigilancia — normalmente un WAIT (el rango de interés y los kill criteria que la alerta vigila viven en la decisión, no aquí). Cierra el ciclo decisión→seguimiento (D5). Sin navegación inversa en decision: el detalle de la decisión ya muestra sus reviews; la watchlist se consulta como listado propio. */
  decisionId: Scalars['ID']['output'];
  /** Timestamp de borrado lógico. NULL indica elemento activo. Preferir status ARCHIVED al borrado: el histórico de vigilancias alimenta el post-mortem de esperas. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Identificador interno único del elemento de vigilancia. UUID v4 generado automáticamente. */
  id: Scalars['ID']['output'];
  /** Fecha de la próxima presentación de resultados de la empresa. Uno de los tres disparadores de alerta de FR-22 (junto al rango de precio y los kill criteria): unos earnings pueden invalidar el estudio que sustenta la espera, así que la alerta sugiere re-estudio. NULL si no se conoce la fecha. */
  nextEarnings?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Notas libres de vigilancia: matices que no caben en la decisión (p.ej. "esperar al analyst day de marzo antes de reconsiderar"). NULL si no hay notas. */
  notes?: Maybe<Scalars['GraphQLString']['output']>;
  /** Identificador secuencial autoincremental para ordenación cronológica interna y referencias legibles. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Estado de la vigilancia. WAITING: en espera activa, sin disparadores activados. ALERTED: algún disparador se activó (precio en rango, kill criterion, earnings) — la decisión se reabre para juicio humano, nunca se auto-ejecuta (FR-22). CONVERTED: la espera terminó en entrada (la decisión reabierta acabó en ENTER). ARCHIVED: vigilancia abandonada conscientemente. Valores UPPERCASE (D3); los literales lowercase del PRD ('waiting' | 'alerted' | 'converted' | 'archived') son contrato del webhook n8n y se mapean en esa frontera (Fase 5). Indexado: el panel de vigilancia filtra por estado. */
  status: GapFinderWatchlistItemStatusEnum;
  /** Timestamp de la última modificación (transiciones de status, actualización de nextEarnings tras cada ciclo de resultados). */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export enum GapFinderWatchlistItemStatusEnum {
  ALERTED = 'ALERTED',
  ARCHIVED = 'ARCHIVED',
  CONVERTED = 'CONVERTED',
  WAITING = 'WAITING'
}

export type HubApp = {
  __typename?: 'HubApp';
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
  dApplicationCodes: Array<Scalars['GraphQLString']['input']>;
  dPermissions: Scalars['JSON']['input'];
  dTenants: Array<Scalars['ID']['input']>;
  email?: InputMaybe<Scalars['GraphQLString']['input']>;
  hasAddChildTenants?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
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

export type IamCustomFieldValueSubmissionInput = {
  /** The custom_field_definition id this value is for. */
  definitionId: Scalars['ID']['input'];
  /**
   * The raw value, typed per the definition (string/number/boolean/date/option id(s)). null clears
   * an existing value.
   */
  value?: InputMaybe<Scalars['JSON']['input']>;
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

export type IamSubmitCustomFieldValuesTagInput = {
  /** The IamTag id these values belong to. */
  tagId: Scalars['ID']['input'];
  values: Array<IamCustomFieldValueSubmissionInput>;
};

export type IamTag = {
  __typename?: 'IamTag';
  /** Timestamp when the tag was created. Automatically set on record insertion. Part of the audit trail for tracking tag lifecycle and usage patterns. Used for reporting on tag creation and organizational metadata evolution. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  customFieldValues: Array<IamTagCustomFieldValue>;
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

export type IamTagCustomFieldValue = {
  __typename?: 'IamTagCustomFieldValue';
  createdAt?: Maybe<Scalars['GraphQLTimestamp']['output']>;
  definitionId: Scalars['ID']['output'];
  id: Scalars['ID']['output'];
  rowId: Scalars['GraphQLInt']['output'];
  tagId: Scalars['ID']['output'];
  updatedAt?: Maybe<Scalars['GraphQLTimestamp']['output']>;
  valueBoolean?: Maybe<Scalars['GraphQLBoolean']['output']>;
  valueDate?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  valueNumber?: Maybe<Scalars['GraphQLFloat']['output']>;
  valueOptionId?: Maybe<Scalars['ID']['output']>;
  valueOptionIds?: Maybe<Array<Scalars['ID']['output']>>;
  valueText?: Maybe<Scalars['GraphQLString']['output']>;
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
  dApplicationCodes?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  dPermissions?: InputMaybe<Scalars['JSON']['input']>;
  dTenants?: InputMaybe<Array<Scalars['ID']['input']>>;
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
  dApplicationCodes?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  dPermissions?: InputMaybe<Scalars['JSON']['input']>;
  dTenants?: InputMaybe<Array<Scalars['ID']['input']>>;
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
  /** Hashed password for user authentication. NEVER stored in plain text. Aurora automatically applies bcrypt hashing with salt (work factor 10-12). Maximum 255 characters to accommodate hashed output (bcrypt produces 60 chars, but allows room for future algorithm changes). Required field - users must set password on creation. Updated through secure password change flows with current password verification. Used in authentication middleware for login validation. Password reset flows bypass this through token-based validation (see rememberToken). Minimum requirements enforced at application layer: 8+ characters, complexity rules. Always masked to undefined by @Format on read — declared nullable here to tolerate that. */
  password?: Maybe<Scalars['GraphQLString']['output']>;
  /** Secure token for "remember me" functionality and password reset workflows. NULL when not in use. Generated as cryptographically secure random string (recommended: 64+ characters, URL-safe). Used for two purposes: 1) Password reset: Temporary token sent via email, single-use, expires after 15-60 minutes. Invalidated after use or password change.2) Remember me: Long-lived token stored in browser cookie for auto-login, expires after 30-90 days of inactivity.Should be hashed before storage for security. Regenerated on each use or invalidated on security events (password change, logout from all devices). NEVER expose in logs or error messages. */
  rememberToken?: Maybe<Scalars['GraphQLString']['output']>;
  /** Auto-incrementing sequential identifier for the user. Used for internal ordering, optimized queries, and legacy system compatibility. Unlike the UUID 'id', this provides a human-readable sequential number. */
  rowId: Scalars['GraphQLInt']['output'];
  /** User's last name or family name. Optional field (NULL allowed) as some cultures may not use surnames. Maximum 255 characters to accommodate compound or hyphenated surnames. Used together with 'name' for full name display and formal communications. NULL indicates no surname provided or applicable. */
  surname?: Maybe<Scalars['GraphQLString']['output']>;
  /** Base32-encoded secret key for TOTP (Time-based One-Time Password) generation. Up to 32 characters in Base32 alphabet (A-Z, 2-7) per RFC 4648 and RFC 6238. Longer secrets (160+ bits) provide stronger security against brute-force attacks. NULL when 2FA is disabled. Generated during 2FA setup and shared with user via QR code for authenticator app (Google Authenticator, Authy, etc.). MUST be stored encrypted at rest for security. Used by authentication service to validate TOTP codes during login. Should NEVER be exposed in APIs or logs. If compromised, must be regenerated through 2FA reset flow. Paired with isTwoFactorAuthenticationEnabled. */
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
  commonCreateCountries: Scalars['Boolean']['output'];
  commonCreateCountry?: Maybe<CommonCountry>;
  commonCreateLang?: Maybe<CommonLang>;
  commonCreateLangs: Scalars['Boolean']['output'];
  commonDeleteCountries: Array<Maybe<CommonCountry>>;
  commonDeleteCountryById?: Maybe<CommonCountry>;
  commonDeleteLangById?: Maybe<CommonLang>;
  commonUpdateCountries: Array<Maybe<CommonCountry>>;
  commonUpdateCountryById?: Maybe<CommonCountry>;
  commonUpdateLangById?: Maybe<CommonLang>;
  dashboardSaveMyLayoutLayout: Scalars['Boolean']['output'];
  /**
   * Closes an OPEN position: appends an EXIT event (append-only, BR-GAPFINDER-002) and computes
   * realized P/L (design D6). Benchmark/alpha fields remain NULL until the shadow cron (cambio 7).
   */
  gapFinderClosePosition: GapFinderClosePositionResponse;
  gapFinderCreateAiPrice?: Maybe<GapFinderAiPrice>;
  gapFinderCreateAiPrices: Scalars['Boolean']['output'];
  gapFinderCreateAiTaskConfig?: Maybe<GapFinderAiTaskConfig>;
  gapFinderCreateAiTaskConfigs: Scalars['Boolean']['output'];
  gapFinderCreateAiUsage?: Maybe<GapFinderAiUsage>;
  gapFinderCreateAnalystEstimate?: Maybe<GapFinderAnalystEstimate>;
  gapFinderCreateAnnualFinancial?: Maybe<GapFinderAnnualFinancial>;
  gapFinderCreateAnnualFinancials: Scalars['Boolean']['output'];
  gapFinderCreateBacktestResult?: Maybe<GapFinderBacktestResult>;
  gapFinderCreateBacktestRun?: Maybe<GapFinderBacktestRun>;
  gapFinderCreateBacktestRuns: Scalars['Boolean']['output'];
  gapFinderCreateCompanies: Scalars['Boolean']['output'];
  gapFinderCreateCompany?: Maybe<GapFinderCompany>;
  gapFinderCreateDecision?: Maybe<GapFinderDecision>;
  gapFinderCreateDecisionReview?: Maybe<GapFinderDecisionReview>;
  gapFinderCreateDecisions: Scalars['Boolean']['output'];
  gapFinderCreateFxRate?: Maybe<GapFinderFxRate>;
  gapFinderCreateFxRates: Scalars['Boolean']['output'];
  gapFinderCreateHistoricalPrice?: Maybe<GapFinderHistoricalPrice>;
  gapFinderCreateHistoricalPrices: Scalars['Boolean']['output'];
  gapFinderCreateIngestionQuarantine?: Maybe<GapFinderIngestionQuarantine>;
  gapFinderCreateIngestionQuarantines: Scalars['Boolean']['output'];
  gapFinderCreateInvestmentIdea?: Maybe<GapFinderInvestmentIdea>;
  gapFinderCreateInvestmentIdeas: Scalars['Boolean']['output'];
  gapFinderCreateMarketShare?: Maybe<GapFinderMarketShare>;
  gapFinderCreateMarketShares: Scalars['Boolean']['output'];
  gapFinderCreatePeerGroup?: Maybe<GapFinderPeerGroup>;
  gapFinderCreatePeerGroups: Scalars['Boolean']['output'];
  gapFinderCreatePosition?: Maybe<GapFinderPosition>;
  gapFinderCreatePositionEvent?: Maybe<GapFinderPositionEvent>;
  gapFinderCreatePositions: Scalars['Boolean']['output'];
  gapFinderCreateSentimentSnapshot?: Maybe<GapFinderSentimentSnapshot>;
  gapFinderCreateSourceRegistries: Scalars['Boolean']['output'];
  gapFinderCreateSourceRegistry?: Maybe<GapFinderSourceRegistry>;
  gapFinderCreateSpecialSituation?: Maybe<GapFinderSpecialSituation>;
  gapFinderCreateSpecialSituations: Scalars['Boolean']['output'];
  gapFinderCreateStudies: Scalars['Boolean']['output'];
  gapFinderCreateStudy?: Maybe<GapFinderStudy>;
  gapFinderCreateStudyRun?: Maybe<GapFinderStudyRun>;
  gapFinderCreateStudyRuns: Scalars['Boolean']['output'];
  gapFinderCreateTickerHistories: Scalars['Boolean']['output'];
  gapFinderCreateTickerHistory?: Maybe<GapFinderTickerHistory>;
  gapFinderCreateWatchlistItem?: Maybe<GapFinderWatchlistItem>;
  gapFinderCreateWatchlistItems: Scalars['Boolean']['output'];
  gapFinderDeleteAiPriceById?: Maybe<GapFinderAiPrice>;
  gapFinderDeleteAiPrices: Array<Maybe<GapFinderAiPrice>>;
  gapFinderDeleteAiTaskConfigById?: Maybe<GapFinderAiTaskConfig>;
  gapFinderDeleteAiTaskConfigs: Array<Maybe<GapFinderAiTaskConfig>>;
  gapFinderDeleteAiUsageById?: Maybe<GapFinderAiUsage>;
  gapFinderDeleteAiUsages: Array<Maybe<GapFinderAiUsage>>;
  gapFinderDeleteAnalystEstimateById?: Maybe<GapFinderAnalystEstimate>;
  gapFinderDeleteAnalystEstimates: Array<Maybe<GapFinderAnalystEstimate>>;
  gapFinderDeleteAnnualFinancialById?: Maybe<GapFinderAnnualFinancial>;
  gapFinderDeleteAnnualFinancials: Array<Maybe<GapFinderAnnualFinancial>>;
  gapFinderDeleteBacktestResultById?: Maybe<GapFinderBacktestResult>;
  gapFinderDeleteBacktestResults: Array<Maybe<GapFinderBacktestResult>>;
  gapFinderDeleteBacktestRunById?: Maybe<GapFinderBacktestRun>;
  gapFinderDeleteBacktestRuns: Array<Maybe<GapFinderBacktestRun>>;
  gapFinderDeleteCompanies: Array<Maybe<GapFinderCompany>>;
  gapFinderDeleteCompanyById?: Maybe<GapFinderCompany>;
  gapFinderDeleteDecisionById?: Maybe<GapFinderDecision>;
  gapFinderDeleteDecisionReviewById?: Maybe<GapFinderDecisionReview>;
  gapFinderDeleteDecisionReviews: Array<Maybe<GapFinderDecisionReview>>;
  gapFinderDeleteDecisions: Array<Maybe<GapFinderDecision>>;
  gapFinderDeleteFxRateById?: Maybe<GapFinderFxRate>;
  gapFinderDeleteFxRates: Array<Maybe<GapFinderFxRate>>;
  gapFinderDeleteHistoricalPriceById?: Maybe<GapFinderHistoricalPrice>;
  gapFinderDeleteHistoricalPrices: Array<Maybe<GapFinderHistoricalPrice>>;
  gapFinderDeleteIngestionQuarantineById?: Maybe<GapFinderIngestionQuarantine>;
  gapFinderDeleteIngestionQuarantines: Array<Maybe<GapFinderIngestionQuarantine>>;
  gapFinderDeleteInvestmentIdeaById?: Maybe<GapFinderInvestmentIdea>;
  gapFinderDeleteInvestmentIdeas: Array<Maybe<GapFinderInvestmentIdea>>;
  gapFinderDeleteMarketShareById?: Maybe<GapFinderMarketShare>;
  gapFinderDeleteMarketShares: Array<Maybe<GapFinderMarketShare>>;
  gapFinderDeletePeerGroupById?: Maybe<GapFinderPeerGroup>;
  gapFinderDeletePeerGroups: Array<Maybe<GapFinderPeerGroup>>;
  gapFinderDeletePositionById?: Maybe<GapFinderPosition>;
  gapFinderDeletePositionEventById?: Maybe<GapFinderPositionEvent>;
  gapFinderDeletePositionEvents: Array<Maybe<GapFinderPositionEvent>>;
  gapFinderDeletePositions: Array<Maybe<GapFinderPosition>>;
  gapFinderDeleteSentimentSnapshotById?: Maybe<GapFinderSentimentSnapshot>;
  gapFinderDeleteSentimentSnapshots: Array<Maybe<GapFinderSentimentSnapshot>>;
  gapFinderDeleteSourceRegistries: Array<Maybe<GapFinderSourceRegistry>>;
  gapFinderDeleteSourceRegistryById?: Maybe<GapFinderSourceRegistry>;
  gapFinderDeleteSpecialSituationById?: Maybe<GapFinderSpecialSituation>;
  gapFinderDeleteSpecialSituations: Array<Maybe<GapFinderSpecialSituation>>;
  gapFinderDeleteStudies: Array<Maybe<GapFinderStudy>>;
  gapFinderDeleteStudyById?: Maybe<GapFinderStudy>;
  gapFinderDeleteStudyRunById?: Maybe<GapFinderStudyRun>;
  gapFinderDeleteStudyRuns: Array<Maybe<GapFinderStudyRun>>;
  gapFinderDeleteTickerHistories: Array<Maybe<GapFinderTickerHistory>>;
  gapFinderDeleteTickerHistoryById?: Maybe<GapFinderTickerHistory>;
  gapFinderDeleteWatchlistItemById?: Maybe<GapFinderWatchlistItem>;
  gapFinderDeleteWatchlistItems: Array<Maybe<GapFinderWatchlistItem>>;
  /**
   * Orchestrates the study-pipeline launch gate (design D1-D3): live ticker validation against
   * FMP, the FR-15 recent-study dedupe, `study_run` creation, and a fire-and-forget background
   * pipeline (ingestion → calculation → persistence). Returns immediately — never awaits the
   * pipeline. Poll progress via the existing `gapFinderFindStudyRunById` query.
   */
  gapFinderLaunchStudy: GapFinderLaunchStudyResponse;
  /**
   * Records a decision, dispatching by outcome (design D2): DISCARD writes 1 aggregate, WAIT writes
   * 2, ENTER writes 3-4 — all atomically in one transaction. `priceAtDecision` is resolved
   * server-side (design D5), never accepted from the client.
   */
  gapFinderRecordDecision: GapFinderRecordDecisionResponse;
  /**
   * Triggers the healthcheck executor on-demand (design D2) and returns the updated sources[].
   * `@Auth('gapFinder.health.run')` — separate, lower-privilege-scoped permission: this consumes
   * external source budget (FMP/FRED probes), unlike the read-only query.
   */
  gapFinderRefreshSourceHealth: Array<GapFinderSourceHealth>;
  gapFinderUpdateAiPriceById?: Maybe<GapFinderAiPrice>;
  gapFinderUpdateAiPrices: Array<Maybe<GapFinderAiPrice>>;
  gapFinderUpdateAiTaskConfigById?: Maybe<GapFinderAiTaskConfig>;
  gapFinderUpdateAiTaskConfigs: Array<Maybe<GapFinderAiTaskConfig>>;
  gapFinderUpdateAiUsageById?: Maybe<GapFinderAiUsage>;
  gapFinderUpdateAnalystEstimateById?: Maybe<GapFinderAnalystEstimate>;
  gapFinderUpdateAnnualFinancialById?: Maybe<GapFinderAnnualFinancial>;
  gapFinderUpdateAnnualFinancials: Array<Maybe<GapFinderAnnualFinancial>>;
  gapFinderUpdateBacktestResultById?: Maybe<GapFinderBacktestResult>;
  gapFinderUpdateBacktestRunById?: Maybe<GapFinderBacktestRun>;
  gapFinderUpdateBacktestRuns: Array<Maybe<GapFinderBacktestRun>>;
  gapFinderUpdateCompanies: Array<Maybe<GapFinderCompany>>;
  gapFinderUpdateCompanyById?: Maybe<GapFinderCompany>;
  gapFinderUpdateDecisionById?: Maybe<GapFinderDecision>;
  gapFinderUpdateDecisionReviewById?: Maybe<GapFinderDecisionReview>;
  gapFinderUpdateDecisions: Array<Maybe<GapFinderDecision>>;
  gapFinderUpdateFxRateById?: Maybe<GapFinderFxRate>;
  gapFinderUpdateFxRates: Array<Maybe<GapFinderFxRate>>;
  gapFinderUpdateHistoricalPriceById?: Maybe<GapFinderHistoricalPrice>;
  gapFinderUpdateHistoricalPrices: Array<Maybe<GapFinderHistoricalPrice>>;
  gapFinderUpdateIngestionQuarantineById?: Maybe<GapFinderIngestionQuarantine>;
  gapFinderUpdateIngestionQuarantines: Array<Maybe<GapFinderIngestionQuarantine>>;
  gapFinderUpdateInvestmentIdeaById?: Maybe<GapFinderInvestmentIdea>;
  gapFinderUpdateInvestmentIdeas: Array<Maybe<GapFinderInvestmentIdea>>;
  gapFinderUpdateMarketShareById?: Maybe<GapFinderMarketShare>;
  gapFinderUpdateMarketShares: Array<Maybe<GapFinderMarketShare>>;
  gapFinderUpdatePeerGroupById?: Maybe<GapFinderPeerGroup>;
  gapFinderUpdatePeerGroups: Array<Maybe<GapFinderPeerGroup>>;
  gapFinderUpdatePositionById?: Maybe<GapFinderPosition>;
  gapFinderUpdatePositionEventById?: Maybe<GapFinderPositionEvent>;
  gapFinderUpdatePositions: Array<Maybe<GapFinderPosition>>;
  gapFinderUpdateSentimentSnapshotById?: Maybe<GapFinderSentimentSnapshot>;
  gapFinderUpdateSourceRegistries: Array<Maybe<GapFinderSourceRegistry>>;
  gapFinderUpdateSourceRegistryById?: Maybe<GapFinderSourceRegistry>;
  gapFinderUpdateSpecialSituationById?: Maybe<GapFinderSpecialSituation>;
  gapFinderUpdateSpecialSituations: Array<Maybe<GapFinderSpecialSituation>>;
  gapFinderUpdateStudies: Array<Maybe<GapFinderStudy>>;
  gapFinderUpdateStudyById?: Maybe<GapFinderStudy>;
  gapFinderUpdateStudyRunById?: Maybe<GapFinderStudyRun>;
  gapFinderUpdateStudyRuns: Array<Maybe<GapFinderStudyRun>>;
  gapFinderUpdateTickerHistories: Array<Maybe<GapFinderTickerHistory>>;
  gapFinderUpdateTickerHistoryById?: Maybe<GapFinderTickerHistory>;
  gapFinderUpdateWatchlistItemById?: Maybe<GapFinderWatchlistItem>;
  gapFinderUpdateWatchlistItems: Array<Maybe<GapFinderWatchlistItem>>;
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
  iamSubmitCustomFieldValuesTag: Scalars['Boolean']['output'];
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
  toolsCreateCustomFieldGroup?: Maybe<ToolsCustomFieldGroup>;
  toolsCreateCustomFieldGroupEntities: Scalars['Boolean']['output'];
  toolsCreateCustomFieldGroupEntity?: Maybe<ToolsCustomFieldGroupEntity>;
  toolsCreateCustomFieldGroups: Scalars['Boolean']['output'];
  toolsCreateCustomFieldOption?: Maybe<ToolsCustomFieldOption>;
  toolsCreateCustomFieldOptions: Scalars['Boolean']['output'];
  toolsCreateKeyValue?: Maybe<ToolsKeyValue>;
  toolsCreateKeyValues: Scalars['Boolean']['output'];
  toolsDeleteCustomFieldDefinitionById?: Maybe<ToolsCustomFieldDefinition>;
  toolsDeleteCustomFieldDefinitions: Array<Maybe<ToolsCustomFieldDefinition>>;
  toolsDeleteCustomFieldGroupById?: Maybe<ToolsCustomFieldGroup>;
  toolsDeleteCustomFieldGroupEntities: Array<Maybe<ToolsCustomFieldGroupEntity>>;
  toolsDeleteCustomFieldGroupEntityById?: Maybe<ToolsCustomFieldGroupEntity>;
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
  toolsUpdateCustomFieldGroupById?: Maybe<ToolsCustomFieldGroup>;
  toolsUpdateCustomFieldGroupEntityById?: Maybe<ToolsCustomFieldGroupEntity>;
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


export type MutationGapFinderClosePositionArgs = {
  payload: GapFinderClosePositionInput;
};


export type MutationGapFinderCreateAiPriceArgs = {
  payload: GapFinderCreateAiPriceInput;
};


export type MutationGapFinderCreateAiPricesArgs = {
  payload: Array<InputMaybe<GapFinderCreateAiPriceInput>>;
};


export type MutationGapFinderCreateAiTaskConfigArgs = {
  payload: GapFinderCreateAiTaskConfigInput;
};


export type MutationGapFinderCreateAiTaskConfigsArgs = {
  payload: Array<InputMaybe<GapFinderCreateAiTaskConfigInput>>;
};


export type MutationGapFinderCreateAiUsageArgs = {
  payload: GapFinderCreateAiUsageInput;
};


export type MutationGapFinderCreateAnalystEstimateArgs = {
  payload: GapFinderCreateAnalystEstimateInput;
};


export type MutationGapFinderCreateAnnualFinancialArgs = {
  payload: GapFinderCreateAnnualFinancialInput;
};


export type MutationGapFinderCreateAnnualFinancialsArgs = {
  payload: Array<InputMaybe<GapFinderCreateAnnualFinancialInput>>;
};


export type MutationGapFinderCreateBacktestResultArgs = {
  payload: GapFinderCreateBacktestResultInput;
};


export type MutationGapFinderCreateBacktestRunArgs = {
  payload: GapFinderCreateBacktestRunInput;
};


export type MutationGapFinderCreateBacktestRunsArgs = {
  payload: Array<InputMaybe<GapFinderCreateBacktestRunInput>>;
};


export type MutationGapFinderCreateCompaniesArgs = {
  payload: Array<InputMaybe<GapFinderCreateCompanyInput>>;
};


export type MutationGapFinderCreateCompanyArgs = {
  payload: GapFinderCreateCompanyInput;
};


export type MutationGapFinderCreateDecisionArgs = {
  payload: GapFinderCreateDecisionInput;
};


export type MutationGapFinderCreateDecisionReviewArgs = {
  payload: GapFinderCreateDecisionReviewInput;
};


export type MutationGapFinderCreateDecisionsArgs = {
  payload: Array<InputMaybe<GapFinderCreateDecisionInput>>;
};


export type MutationGapFinderCreateFxRateArgs = {
  payload: GapFinderCreateFxRateInput;
};


export type MutationGapFinderCreateFxRatesArgs = {
  payload: Array<InputMaybe<GapFinderCreateFxRateInput>>;
};


export type MutationGapFinderCreateHistoricalPriceArgs = {
  payload: GapFinderCreateHistoricalPriceInput;
};


export type MutationGapFinderCreateHistoricalPricesArgs = {
  payload: Array<InputMaybe<GapFinderCreateHistoricalPriceInput>>;
};


export type MutationGapFinderCreateIngestionQuarantineArgs = {
  payload: GapFinderCreateIngestionQuarantineInput;
};


export type MutationGapFinderCreateIngestionQuarantinesArgs = {
  payload: Array<InputMaybe<GapFinderCreateIngestionQuarantineInput>>;
};


export type MutationGapFinderCreateInvestmentIdeaArgs = {
  payload: GapFinderCreateInvestmentIdeaInput;
};


export type MutationGapFinderCreateInvestmentIdeasArgs = {
  payload: Array<InputMaybe<GapFinderCreateInvestmentIdeaInput>>;
};


export type MutationGapFinderCreateMarketShareArgs = {
  payload: GapFinderCreateMarketShareInput;
};


export type MutationGapFinderCreateMarketSharesArgs = {
  payload: Array<InputMaybe<GapFinderCreateMarketShareInput>>;
};


export type MutationGapFinderCreatePeerGroupArgs = {
  payload: GapFinderCreatePeerGroupInput;
};


export type MutationGapFinderCreatePeerGroupsArgs = {
  payload: Array<InputMaybe<GapFinderCreatePeerGroupInput>>;
};


export type MutationGapFinderCreatePositionArgs = {
  payload: GapFinderCreatePositionInput;
};


export type MutationGapFinderCreatePositionEventArgs = {
  payload: GapFinderCreatePositionEventInput;
};


export type MutationGapFinderCreatePositionsArgs = {
  payload: Array<InputMaybe<GapFinderCreatePositionInput>>;
};


export type MutationGapFinderCreateSentimentSnapshotArgs = {
  payload: GapFinderCreateSentimentSnapshotInput;
};


export type MutationGapFinderCreateSourceRegistriesArgs = {
  payload: Array<InputMaybe<GapFinderCreateSourceRegistryInput>>;
};


export type MutationGapFinderCreateSourceRegistryArgs = {
  payload: GapFinderCreateSourceRegistryInput;
};


export type MutationGapFinderCreateSpecialSituationArgs = {
  payload: GapFinderCreateSpecialSituationInput;
};


export type MutationGapFinderCreateSpecialSituationsArgs = {
  payload: Array<InputMaybe<GapFinderCreateSpecialSituationInput>>;
};


export type MutationGapFinderCreateStudiesArgs = {
  payload: Array<InputMaybe<GapFinderCreateStudyInput>>;
};


export type MutationGapFinderCreateStudyArgs = {
  payload: GapFinderCreateStudyInput;
};


export type MutationGapFinderCreateStudyRunArgs = {
  payload: GapFinderCreateStudyRunInput;
};


export type MutationGapFinderCreateStudyRunsArgs = {
  payload: Array<InputMaybe<GapFinderCreateStudyRunInput>>;
};


export type MutationGapFinderCreateTickerHistoriesArgs = {
  payload: Array<InputMaybe<GapFinderCreateTickerHistoryInput>>;
};


export type MutationGapFinderCreateTickerHistoryArgs = {
  payload: GapFinderCreateTickerHistoryInput;
};


export type MutationGapFinderCreateWatchlistItemArgs = {
  payload: GapFinderCreateWatchlistItemInput;
};


export type MutationGapFinderCreateWatchlistItemsArgs = {
  payload: Array<InputMaybe<GapFinderCreateWatchlistItemInput>>;
};


export type MutationGapFinderDeleteAiPriceByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeleteAiPricesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeleteAiTaskConfigByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeleteAiTaskConfigsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeleteAiUsageByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeleteAiUsagesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeleteAnalystEstimateByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeleteAnalystEstimatesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeleteAnnualFinancialByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeleteAnnualFinancialsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeleteBacktestResultByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeleteBacktestResultsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeleteBacktestRunByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeleteBacktestRunsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeleteCompaniesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeleteCompanyByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeleteDecisionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeleteDecisionReviewByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeleteDecisionReviewsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeleteDecisionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeleteFxRateByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeleteFxRatesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeleteHistoricalPriceByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeleteHistoricalPricesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeleteIngestionQuarantineByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeleteIngestionQuarantinesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeleteInvestmentIdeaByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeleteInvestmentIdeasArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeleteMarketShareByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeleteMarketSharesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeletePeerGroupByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeletePeerGroupsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeletePositionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeletePositionEventByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeletePositionEventsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeletePositionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeleteSentimentSnapshotByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeleteSentimentSnapshotsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeleteSourceRegistriesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeleteSourceRegistryByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeleteSpecialSituationByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeleteSpecialSituationsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeleteStudiesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeleteStudyByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeleteStudyRunByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeleteStudyRunsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeleteTickerHistoriesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderDeleteTickerHistoryByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeleteWatchlistItemByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationGapFinderDeleteWatchlistItemsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderLaunchStudyArgs = {
  payload: GapFinderLaunchStudyInput;
};


export type MutationGapFinderRecordDecisionArgs = {
  payload: GapFinderRecordDecisionInput;
};


export type MutationGapFinderUpdateAiPriceByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateAiPriceByIdInput;
};


export type MutationGapFinderUpdateAiPricesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateAiPricesInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderUpdateAiTaskConfigByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateAiTaskConfigByIdInput;
};


export type MutationGapFinderUpdateAiTaskConfigsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateAiTaskConfigsInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderUpdateAiUsageByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateAiUsageByIdInput;
};


export type MutationGapFinderUpdateAnalystEstimateByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateAnalystEstimateByIdInput;
};


export type MutationGapFinderUpdateAnnualFinancialByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateAnnualFinancialByIdInput;
};


export type MutationGapFinderUpdateAnnualFinancialsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateAnnualFinancialsInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderUpdateBacktestResultByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateBacktestResultByIdInput;
};


export type MutationGapFinderUpdateBacktestRunByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateBacktestRunByIdInput;
};


export type MutationGapFinderUpdateBacktestRunsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateBacktestRunsInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderUpdateCompaniesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateCompaniesInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderUpdateCompanyByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateCompanyByIdInput;
};


export type MutationGapFinderUpdateDecisionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateDecisionByIdInput;
};


export type MutationGapFinderUpdateDecisionReviewByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateDecisionReviewByIdInput;
};


export type MutationGapFinderUpdateDecisionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateDecisionsInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderUpdateFxRateByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateFxRateByIdInput;
};


export type MutationGapFinderUpdateFxRatesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateFxRatesInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderUpdateHistoricalPriceByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateHistoricalPriceByIdInput;
};


export type MutationGapFinderUpdateHistoricalPricesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateHistoricalPricesInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderUpdateIngestionQuarantineByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateIngestionQuarantineByIdInput;
};


export type MutationGapFinderUpdateIngestionQuarantinesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateIngestionQuarantinesInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderUpdateInvestmentIdeaByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateInvestmentIdeaByIdInput;
};


export type MutationGapFinderUpdateInvestmentIdeasArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateInvestmentIdeasInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderUpdateMarketShareByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateMarketShareByIdInput;
};


export type MutationGapFinderUpdateMarketSharesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateMarketSharesInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderUpdatePeerGroupByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdatePeerGroupByIdInput;
};


export type MutationGapFinderUpdatePeerGroupsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdatePeerGroupsInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderUpdatePositionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdatePositionByIdInput;
};


export type MutationGapFinderUpdatePositionEventByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdatePositionEventByIdInput;
};


export type MutationGapFinderUpdatePositionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdatePositionsInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderUpdateSentimentSnapshotByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateSentimentSnapshotByIdInput;
};


export type MutationGapFinderUpdateSourceRegistriesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateSourceRegistriesInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderUpdateSourceRegistryByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateSourceRegistryByIdInput;
};


export type MutationGapFinderUpdateSpecialSituationByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateSpecialSituationByIdInput;
};


export type MutationGapFinderUpdateSpecialSituationsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateSpecialSituationsInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderUpdateStudiesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateStudiesInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderUpdateStudyByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateStudyByIdInput;
};


export type MutationGapFinderUpdateStudyRunByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateStudyRunByIdInput;
};


export type MutationGapFinderUpdateStudyRunsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateStudyRunsInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderUpdateTickerHistoriesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateTickerHistoriesInput;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationGapFinderUpdateTickerHistoryByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateTickerHistoryByIdInput;
};


export type MutationGapFinderUpdateWatchlistItemByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateWatchlistItemByIdInput;
};


export type MutationGapFinderUpdateWatchlistItemsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: GapFinderUpdateWatchlistItemsInput;
  query?: InputMaybe<QueryStatementInput>;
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


export type MutationIamSubmitCustomFieldValuesTagArgs = {
  payload: IamSubmitCustomFieldValuesTagInput;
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


export type MutationToolsCreateCustomFieldGroupArgs = {
  payload: ToolsCreateCustomFieldGroupInput;
};


export type MutationToolsCreateCustomFieldGroupEntitiesArgs = {
  payload: Array<InputMaybe<ToolsCreateCustomFieldGroupEntityInput>>;
};


export type MutationToolsCreateCustomFieldGroupEntityArgs = {
  payload: ToolsCreateCustomFieldGroupEntityInput;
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


export type MutationToolsDeleteCustomFieldGroupByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id: Scalars['ID']['input'];
};


export type MutationToolsDeleteCustomFieldGroupEntitiesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type MutationToolsDeleteCustomFieldGroupEntityByIdArgs = {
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


export type MutationToolsUpdateCustomFieldGroupByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ToolsUpdateCustomFieldGroupByIdInput;
};


export type MutationToolsUpdateCustomFieldGroupEntityByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  payload: ToolsUpdateCustomFieldGroupEntityByIdInput;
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
  /** The access token string. JWT or opaque token value. SECURITY: Transmitted in Authorization headers for API authentication. Should be short-lived to minimize security risk. */
  token: Scalars['GraphQLString']['output'];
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
  /** Reference to the IamAccount whose credentials produced this issuance. Indexed for "all logins for this account" forensic queries. Many-to-one because a single account can have many issuance events over time. */
  accountId: Scalars['ID']['output'];
  /** Timestamp when the credential row was created. Equivalent to the moment the token was issued. Indexed for time-range audit queries and for the retention purge job. */
  createdAt?: Maybe<Scalars['GraphQLTimestamp']['output']>;
  /** Soft-delete timestamp. NULL means active row. The retention job uses hard DELETE (not soft) for storage efficiency, but the column exists to allow ad-hoc soft-deletes by operators if needed before the retention window. */
  deletedAt?: Maybe<Scalars['GraphQLTimestamp']['output']>;
  /** OAuth2 grant type used in this issuance. PASSWORD = Resource Owner Password Credentials Grant (RFC 6749 §4.3). REFRESH_TOKEN = Refresh Token Grant (RFC 6749 §6). AUTHORIZATION_CODE is reserved for future Authorization Code Grant support; not used in the current MVP. Indexed for filtering audit queries by grant type. */
  grantType: OAuthCredentialGrantTypeEnum;
  /** Unique identifier for the credential log entry. UUID v4 format, generated automatically on creation. Primary key. */
  id: Scalars['ID']['output'];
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
  PASSWORD = 'PASSWORD',
  REFRESH_TOKEN = 'REFRESH_TOKEN'
}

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
  /** The refresh token string. JWT or opaque token value. SECURITY: Must be stored securely and treated as a sensitive credential. Used to request new access tokens. */
  token: Scalars['GraphQLString']['output'];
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
  status: ProductionPlanningProductionOrderHeaderStatusEnum;
  totalDuration?: InputMaybe<Scalars['GraphQLInt']['input']>;
  totalEstimatedWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
  totalProcessedWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
  totalWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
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
  status: ProductionPlanningProductionOrderPositionStatusEnum;
  totalDuration?: InputMaybe<Scalars['GraphQLInt']['input']>;
  totalEstimatedWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
  totalKilosProcessed?: InputMaybe<Scalars['GraphQLInt']['input']>;
  totalWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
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
  /** Current workflow status of the production order. PENDING: Initial state, awaiting approval or provisioning. PROVISIONED: Materials and resources allocated, ready to begin. CANCELLED: Order terminated, no production will occur. IN_PROGRESS: Currently being manufactured. ON_HOLD: Temporarily paused, awaiting resolution. DONE: Production finished and delivered. */
  status: ProductionPlanningProductionOrderHeaderStatusEnum;
  /** Total duration of the production process in seconds. NULL indicates not yet calculated or production not started. Calculated as difference between endDate and startDate, accumulated from position-level events. Used for performance analysis and future planning. */
  totalDuration?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Total estimated weight for this production order in the smallest unit (e.g., grams). NULL indicates weight has not been estimated yet. Used for material planning and logistics preparation. */
  totalEstimatedWeight?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Weight produced during the compacting/granulating processing stage, accumulated across all positions of this order, in the smallest unit (e.g., grams). NULL indicates this processing stage has not yet produced output. Accumulated from position-level events during finish-production, distinct from totalWeight (initial weighing stage). */
  totalProcessedWeight?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Actual total weight produced in the smallest unit (e.g., grams). NULL indicates production has not been completed or weighed. Updated upon completion or during production progress tracking. */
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
  /** Actual date when production completed for this specific position/batch. NULL indicates production is not yet finished. Must be after startDate when both are set. */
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
  /** Actual date when production started for this specific position/batch. NULL indicates production has not yet begun. Set when position transitions to in-progress status. */
  startDate?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Current workflow status of the production order position. PENDING: Initial state, awaiting resource allocation. IN_PROGRESS: Currently being manufactured. ON_HOLD: Temporarily paused due to issues or resource constraints. DONE: Production completed for this batch. Note: Position status is a subset of header status; provisioning and cancellation are managed at parent order level. */
  status: ProductionPlanningProductionOrderPositionStatusEnum;
  /** Total duration of the production process for this position in seconds. NULL indicates not yet calculated or production not started. Calculated as difference between endAt and startAt at finalize time, accumulated across events. Used for performance analysis and future batch planning. */
  totalDuration?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Total estimated weight for this position in the smallest unit (e.g., grams). NULL indicates weight has not been estimated yet. Used for material planning specific to this batch. */
  totalEstimatedWeight?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Total weight processed in kilograms for this position. NULL indicates processing has not been completed or measured. Used for calculating processing efficiency and yield rates. */
  totalKilosProcessed?: Maybe<Scalars['GraphQLInt']['output']>;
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
  status?: InputMaybe<ProductionPlanningProductionOrderHeaderStatusEnum>;
  totalDuration?: InputMaybe<Scalars['GraphQLInt']['input']>;
  totalEstimatedWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
  totalProcessedWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
  totalWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
};

export type ProductionPlanningUpdateProductionOrderHeadersInput = {
  endDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  estimatedEndDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  estimatedStartDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  productId?: InputMaybe<Scalars['ID']['input']>;
  productionCenterId?: InputMaybe<Scalars['ID']['input']>;
  startDate?: InputMaybe<Scalars['GraphQLISODateTime']['input']>;
  status?: InputMaybe<ProductionPlanningProductionOrderHeaderStatusEnum>;
  totalDuration?: InputMaybe<Scalars['GraphQLInt']['input']>;
  totalEstimatedWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
  totalProcessedWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
  totalWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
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
  status?: InputMaybe<ProductionPlanningProductionOrderPositionStatusEnum>;
  totalDuration?: InputMaybe<Scalars['GraphQLInt']['input']>;
  totalEstimatedWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
  totalKilosProcessed?: InputMaybe<Scalars['GraphQLInt']['input']>;
  totalWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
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
  status?: InputMaybe<ProductionPlanningProductionOrderPositionStatusEnum>;
  totalDuration?: InputMaybe<Scalars['GraphQLInt']['input']>;
  totalEstimatedWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
  totalKilosProcessed?: InputMaybe<Scalars['GraphQLInt']['input']>;
  totalWeight?: InputMaybe<Scalars['GraphQLInt']['input']>;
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
  businessPartnerPortalGetPartnerContacts: Array<Maybe<BusinessPartnerPortalPartnerContact>>;
  businessPartnerPortalGetPaymentCollectionModes: Array<Maybe<BusinessPartnerPortalPaymentCollectionMode>>;
  businessPartnerPortalGetPaymentModes: Array<Maybe<BusinessPartnerPortalPaymentMode>>;
  businessPartnerPortalGetPurchaseInvoiceHeaders: Array<Maybe<BusinessPartnerPortalPurchaseInvoiceHeader>>;
  businessPartnerPortalGetPurchaseInvoicePositions: Array<Maybe<BusinessPartnerPortalPurchaseInvoicePosition>>;
  businessPartnerPortalGetSalesInvoiceHeaders: Array<Maybe<BusinessPartnerPortalSalesInvoiceHeader>>;
  businessPartnerPortalGetSalesInvoicePositions: Array<Maybe<BusinessPartnerPortalSalesInvoicePosition>>;
  businessPartnerPortalGetSupplierDocuments: Array<Maybe<BusinessPartnerPortalSupplierDocument>>;
  businessPartnerPortalPaginateBusinessPartners: Pagination;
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
  commonFindCountry?: Maybe<CommonCountry>;
  commonFindCountryById?: Maybe<CommonCountry>;
  commonFindLang?: Maybe<CommonLang>;
  commonFindLangById?: Maybe<CommonLang>;
  commonGetCountries: Array<Maybe<CommonCountry>>;
  commonGetLangs: Array<Maybe<CommonLang>>;
  commonPaginateCountries: Pagination;
  commonPaginateLangs: Pagination;
  coreGetBase64FromFile?: Maybe<Scalars['GraphQLString']['output']>;
  coreGetFallbackLang?: Maybe<CoreLang>;
  coreGetLangs: Array<Maybe<CoreLang>>;
  coreGetSearchKeyLang?: Maybe<CoreSearchKeyLang>;
  dashboardMyLayoutLayout?: Maybe<DashboardLayout>;
  /**
   * Cost-observability aggregation (design D1, add-gap-finder-ai-costs-view).
   * `@Auth('gapFinder.aiCosts.access')`.
   */
  gapFinderAiCosts: GapFinderAiCosts;
  gapFinderFindAiPrice?: Maybe<GapFinderAiPrice>;
  gapFinderFindAiPriceById?: Maybe<GapFinderAiPrice>;
  gapFinderFindAiTaskConfig?: Maybe<GapFinderAiTaskConfig>;
  gapFinderFindAiTaskConfigById?: Maybe<GapFinderAiTaskConfig>;
  gapFinderFindAiUsage?: Maybe<GapFinderAiUsage>;
  gapFinderFindAiUsageById?: Maybe<GapFinderAiUsage>;
  gapFinderFindAnalystEstimate?: Maybe<GapFinderAnalystEstimate>;
  gapFinderFindAnalystEstimateById?: Maybe<GapFinderAnalystEstimate>;
  gapFinderFindAnnualFinancial?: Maybe<GapFinderAnnualFinancial>;
  gapFinderFindAnnualFinancialById?: Maybe<GapFinderAnnualFinancial>;
  gapFinderFindBacktestResult?: Maybe<GapFinderBacktestResult>;
  gapFinderFindBacktestResultById?: Maybe<GapFinderBacktestResult>;
  gapFinderFindBacktestRun?: Maybe<GapFinderBacktestRun>;
  gapFinderFindBacktestRunById?: Maybe<GapFinderBacktestRun>;
  gapFinderFindCompany?: Maybe<GapFinderCompany>;
  gapFinderFindCompanyById?: Maybe<GapFinderCompany>;
  gapFinderFindDecision?: Maybe<GapFinderDecision>;
  gapFinderFindDecisionById?: Maybe<GapFinderDecision>;
  gapFinderFindDecisionReview?: Maybe<GapFinderDecisionReview>;
  gapFinderFindDecisionReviewById?: Maybe<GapFinderDecisionReview>;
  gapFinderFindFxRate?: Maybe<GapFinderFxRate>;
  gapFinderFindFxRateById?: Maybe<GapFinderFxRate>;
  gapFinderFindHistoricalPrice?: Maybe<GapFinderHistoricalPrice>;
  gapFinderFindHistoricalPriceById?: Maybe<GapFinderHistoricalPrice>;
  gapFinderFindIngestionQuarantine?: Maybe<GapFinderIngestionQuarantine>;
  gapFinderFindIngestionQuarantineById?: Maybe<GapFinderIngestionQuarantine>;
  gapFinderFindInvestmentIdea?: Maybe<GapFinderInvestmentIdea>;
  gapFinderFindInvestmentIdeaById?: Maybe<GapFinderInvestmentIdea>;
  gapFinderFindMarketShare?: Maybe<GapFinderMarketShare>;
  gapFinderFindMarketShareById?: Maybe<GapFinderMarketShare>;
  gapFinderFindPeerGroup?: Maybe<GapFinderPeerGroup>;
  gapFinderFindPeerGroupById?: Maybe<GapFinderPeerGroup>;
  gapFinderFindPosition?: Maybe<GapFinderPosition>;
  gapFinderFindPositionById?: Maybe<GapFinderPosition>;
  gapFinderFindPositionEvent?: Maybe<GapFinderPositionEvent>;
  gapFinderFindPositionEventById?: Maybe<GapFinderPositionEvent>;
  gapFinderFindSentimentSnapshot?: Maybe<GapFinderSentimentSnapshot>;
  gapFinderFindSentimentSnapshotById?: Maybe<GapFinderSentimentSnapshot>;
  gapFinderFindSourceRegistry?: Maybe<GapFinderSourceRegistry>;
  gapFinderFindSourceRegistryById?: Maybe<GapFinderSourceRegistry>;
  gapFinderFindSpecialSituation?: Maybe<GapFinderSpecialSituation>;
  gapFinderFindSpecialSituationById?: Maybe<GapFinderSpecialSituation>;
  gapFinderFindStudy?: Maybe<GapFinderStudy>;
  gapFinderFindStudyById?: Maybe<GapFinderStudy>;
  gapFinderFindStudyRun?: Maybe<GapFinderStudyRun>;
  gapFinderFindStudyRunById?: Maybe<GapFinderStudyRun>;
  gapFinderFindTickerHistory?: Maybe<GapFinderTickerHistory>;
  gapFinderFindTickerHistoryById?: Maybe<GapFinderTickerHistory>;
  gapFinderFindWatchlistItem?: Maybe<GapFinderWatchlistItem>;
  gapFinderFindWatchlistItemById?: Maybe<GapFinderWatchlistItem>;
  gapFinderGetAiPrices: Array<Maybe<GapFinderAiPrice>>;
  gapFinderGetAiTaskConfigs: Array<Maybe<GapFinderAiTaskConfig>>;
  gapFinderGetAiUsages: Array<Maybe<GapFinderAiUsage>>;
  gapFinderGetAnalystEstimates: Array<Maybe<GapFinderAnalystEstimate>>;
  gapFinderGetAnnualFinancials: Array<Maybe<GapFinderAnnualFinancial>>;
  gapFinderGetBacktestResults: Array<Maybe<GapFinderBacktestResult>>;
  gapFinderGetBacktestRuns: Array<Maybe<GapFinderBacktestRun>>;
  gapFinderGetCompanies: Array<Maybe<GapFinderCompany>>;
  gapFinderGetDecisionReviews: Array<Maybe<GapFinderDecisionReview>>;
  gapFinderGetDecisions: Array<Maybe<GapFinderDecision>>;
  gapFinderGetFxRates: Array<Maybe<GapFinderFxRate>>;
  gapFinderGetHistoricalPrices: Array<Maybe<GapFinderHistoricalPrice>>;
  gapFinderGetIngestionQuarantines: Array<Maybe<GapFinderIngestionQuarantine>>;
  gapFinderGetInvestmentIdeas: Array<Maybe<GapFinderInvestmentIdea>>;
  gapFinderGetMarketShares: Array<Maybe<GapFinderMarketShare>>;
  gapFinderGetPeerGroups: Array<Maybe<GapFinderPeerGroup>>;
  gapFinderGetPositionEvents: Array<Maybe<GapFinderPositionEvent>>;
  gapFinderGetPositions: Array<Maybe<GapFinderPosition>>;
  gapFinderGetSentimentSnapshots: Array<Maybe<GapFinderSentimentSnapshot>>;
  gapFinderGetSourceRegistries: Array<Maybe<GapFinderSourceRegistry>>;
  gapFinderGetSpecialSituations: Array<Maybe<GapFinderSpecialSituation>>;
  gapFinderGetStudies: Array<Maybe<GapFinderStudy>>;
  gapFinderGetStudyRuns: Array<Maybe<GapFinderStudyRun>>;
  gapFinderGetTickerHistories: Array<Maybe<GapFinderTickerHistory>>;
  gapFinderGetWatchlistItems: Array<Maybe<GapFinderWatchlistItem>>;
  gapFinderPaginateAiPrices: Pagination;
  gapFinderPaginateAiTaskConfigs: Pagination;
  gapFinderPaginateAiUsages: Pagination;
  gapFinderPaginateAnalystEstimates: Pagination;
  gapFinderPaginateAnnualFinancials: Pagination;
  gapFinderPaginateBacktestResults: Pagination;
  gapFinderPaginateBacktestRuns: Pagination;
  gapFinderPaginateCompanies: Pagination;
  gapFinderPaginateDecisionReviews: Pagination;
  gapFinderPaginateDecisions: Pagination;
  gapFinderPaginateFxRates: Pagination;
  gapFinderPaginateHistoricalPrices: Pagination;
  gapFinderPaginateIngestionQuarantines: Pagination;
  gapFinderPaginateInvestmentIdeas: Pagination;
  gapFinderPaginateMarketShares: Pagination;
  gapFinderPaginatePeerGroups: Pagination;
  gapFinderPaginatePositionEvents: Pagination;
  gapFinderPaginatePositions: Pagination;
  gapFinderPaginateSentimentSnapshots: Pagination;
  gapFinderPaginateSourceRegistries: Pagination;
  gapFinderPaginateSpecialSituations: Pagination;
  gapFinderPaginateStudies: Pagination;
  gapFinderPaginateStudyRuns: Pagination;
  gapFinderPaginateTickerHistories: Pagination;
  gapFinderPaginateWatchlistItems: Pagination;
  /**
   * System-proposed peer set for the launch form's editable chips (design D7), sourced from
   * `stock-peers`. The caller's own ticker is excluded from the result.
   */
  gapFinderPeersPreview: GapFinderPeersPreviewResult;
  /** V6 «Post-mortem» aggregation (design D5, add-gap-finder-postmortem-review). */
  gapFinderPostMortem: GapFinderPostMortem;
  /**
   * Live evaluation snapshot for the V5 view (design D3): active watchlist + OPEN positions, each
   * enriched with the live quote and the SAME pure evaluators the daily cron uses.
   */
  gapFinderSurveillanceSnapshot: GapFinderSurveillanceSnapshot;
  /** System-health aggregation (design D5, add-gap-finder-system-health). `@Auth('gapFinder.health.access')`. */
  gapFinderSystemHealth: GapFinderSystemHealth;
  /** Live ticker validation against the FMP profile source (design D7) — a read, no run created. */
  gapFinderValidateTicker: GapFinderValidateTickerResult;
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
  toolsFindCustomFieldGroup?: Maybe<ToolsCustomFieldGroup>;
  toolsFindCustomFieldGroupById?: Maybe<ToolsCustomFieldGroup>;
  toolsFindCustomFieldGroupEntity?: Maybe<ToolsCustomFieldGroupEntity>;
  toolsFindCustomFieldGroupEntityById?: Maybe<ToolsCustomFieldGroupEntity>;
  toolsFindCustomFieldOption?: Maybe<ToolsCustomFieldOption>;
  toolsFindCustomFieldOptionById?: Maybe<ToolsCustomFieldOption>;
  toolsFindKeyValue?: Maybe<ToolsKeyValue>;
  toolsFindKeyValueById?: Maybe<ToolsKeyValue>;
  toolsFindMigration?: Maybe<ToolsMigration>;
  toolsFindMigrationById?: Maybe<ToolsMigration>;
  toolsFindProcedure?: Maybe<ToolsProcedure>;
  toolsFindProcedureById?: Maybe<ToolsProcedure>;
  toolsGetCustomFieldDefinitions: Array<Maybe<ToolsCustomFieldDefinition>>;
  toolsGetCustomFieldGroupEntities: Array<Maybe<ToolsCustomFieldGroupEntity>>;
  toolsGetCustomFieldGroups: Array<Maybe<ToolsCustomFieldGroup>>;
  toolsGetCustomFieldOptions: Array<Maybe<ToolsCustomFieldOption>>;
  toolsGetKeyValues: Array<Maybe<ToolsKeyValue>>;
  toolsGetMigrations: Array<Maybe<ToolsMigration>>;
  toolsGetProcedures: Array<Maybe<ToolsProcedure>>;
  toolsPaginateCustomFieldDefinitions: Pagination;
  toolsPaginateCustomFieldGroupEntities: Pagination;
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


export type QueryCommonGetCountriesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryCommonGetLangsArgs = {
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


export type QueryGapFinderFindAiPriceArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindAiPriceByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindAiTaskConfigArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindAiTaskConfigByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindAiUsageArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindAiUsageByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindAnalystEstimateArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindAnalystEstimateByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindAnnualFinancialArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindAnnualFinancialByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindBacktestResultArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindBacktestResultByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindBacktestRunArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindBacktestRunByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindCompanyArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindCompanyByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindDecisionArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindDecisionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindDecisionReviewArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindDecisionReviewByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindFxRateArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindFxRateByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindHistoricalPriceArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindHistoricalPriceByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindIngestionQuarantineArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindIngestionQuarantineByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindInvestmentIdeaArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindInvestmentIdeaByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindMarketShareArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindMarketShareByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindPeerGroupArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindPeerGroupByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindPositionArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindPositionByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindPositionEventArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindPositionEventByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindSentimentSnapshotArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindSentimentSnapshotByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindSourceRegistryArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindSourceRegistryByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindSpecialSituationArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindSpecialSituationByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindStudyArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindStudyByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindStudyRunArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindStudyRunByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindTickerHistoryArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindTickerHistoryByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderFindWatchlistItemArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderFindWatchlistItemByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryGapFinderGetAiPricesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetAiTaskConfigsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetAiUsagesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetAnalystEstimatesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetAnnualFinancialsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetBacktestResultsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetBacktestRunsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetCompaniesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetDecisionReviewsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetDecisionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetFxRatesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetHistoricalPricesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetIngestionQuarantinesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetInvestmentIdeasArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetMarketSharesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetPeerGroupsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetPositionEventsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetPositionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetSentimentSnapshotsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetSourceRegistriesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetSpecialSituationsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetStudiesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetStudyRunsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetTickerHistoriesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderGetWatchlistItemsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginateAiPricesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginateAiTaskConfigsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginateAiUsagesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginateAnalystEstimatesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginateAnnualFinancialsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginateBacktestResultsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginateBacktestRunsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginateCompaniesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginateDecisionReviewsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginateDecisionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginateFxRatesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginateHistoricalPricesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginateIngestionQuarantinesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginateInvestmentIdeasArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginateMarketSharesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginatePeerGroupsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginatePositionEventsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginatePositionsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginateSentimentSnapshotsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginateSourceRegistriesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginateSpecialSituationsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginateStudiesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginateStudyRunsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginateTickerHistoriesArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPaginateWatchlistItemsArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryGapFinderPeersPreviewArgs = {
  ticker: Scalars['GraphQLString']['input'];
};


export type QueryGapFinderValidateTickerArgs = {
  ticker: Scalars['GraphQLString']['input'];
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


export type QueryToolsFindCustomFieldGroupArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryToolsFindCustomFieldGroupByIdArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryToolsFindCustomFieldGroupEntityArgs = {
  constraint?: InputMaybe<QueryStatementInput>;
  query?: InputMaybe<QueryStatementInput>;
};


export type QueryToolsFindCustomFieldGroupEntityByIdArgs = {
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


export type QueryToolsGetCustomFieldGroupEntitiesArgs = {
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


export type QueryToolsPaginateCustomFieldGroupEntitiesArgs = {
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
  labelI18N?: InputMaybe<Scalars['JSON']['input']>;
  required: Scalars['GraphQLBoolean']['input'];
  scale?: InputMaybe<Scalars['GraphQLInt']['input']>;
  searchText?: InputMaybe<Scalars['GraphQLString']['input']>;
  searchable: Scalars['GraphQLBoolean']['input'];
  translatedLocales?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  type: ToolsCustomFieldDefinitionTypeEnum;
};

export type ToolsCreateCustomFieldGroupEntityInput = {
  entityType: Scalars['GraphQLString']['input'];
  groupId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
};

export type ToolsCreateCustomFieldGroupInput = {
  code: Scalars['GraphQLString']['input'];
  icon?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  labelI18N?: InputMaybe<Scalars['JSON']['input']>;
  searchText?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  translatedLocales?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

export type ToolsCreateCustomFieldOptionInput = {
  code: Scalars['GraphQLString']['input'];
  definitionId: Scalars['ID']['input'];
  id: Scalars['ID']['input'];
  labelI18N?: InputMaybe<Scalars['JSON']['input']>;
  searchText?: InputMaybe<Scalars['GraphQLString']['input']>;
  translatedLocales?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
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
  /** Soft delete timestamp. NULL indicates an active definition. Soft-deleting a definition with live values never destroys them (design.md D6): the definition is marked inactive so the reader raises not-found/inactive and consumers stop surfacing it, while its already-persisted values are retained. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Whether this definition's values are exposed as a per-column filter on the consuming entity's list. Defaults to false; the admin opts a field into filtering explicitly. */
  filterable: Scalars['GraphQLBoolean']['output'];
  group?: Maybe<ToolsCustomFieldGroup>;
  /** Foreign key to the custom_field_group this definition belongs to. Required — every definition SHALL belong to exactly one group (spec "Una definición de campo personalizado pertenece a exactamente un grupo"). Creating a definition without groupId MUST be rejected by the generated FieldSchema validation (verified in task 2.4, not hand-written here). */
  groupId: Scalars['ID']['output'];
  /** Unique identifier for the custom field definition. UUID v4 format, generated automatically on creation. This is the value every consumer's <entity>_custom_field_value.definitionId soft-references (design.md D1 — plain uuid, no physical cross-schema FK). */
  id: Scalars['ID']['output'];
  /** Machine identifier for the definition. Stable, globally unique, used to resolve the definition programmatically (e.g. seeds, integration code). MUST be fixed at creation and MUST stay immutable for the definition's whole lifetime — only label_i18n is editable. Immutability is enforced by hand-written validation in the update handler (out of this task's scope; see business rule BR-TOOLS-CUSTOM-FIELD-001). */
  key: Scalars['GraphQLString']['output'];
  /** Human-readable, translatable label of the field, keyed by locale — e.g. { "en": "Preferred contact method", "es": "Método de contacto preferido" }. Display-only; never used to resolve the definition (that is key's job). Locale keys are validated against the active system-language list (coreLangs) by the create/update handler (out of this task's scope). */
  labelI18N?: Maybe<Scalars['JSON']['output']>;
  /** Whether a value for this definition is mandatory. Enforced at the value-submission boundary of the consuming entity (design.md D6) — a submission that leaves a required definition of an associated group without a non-null value is rejected. NOT enforced atomically inside the parent aggregate's generated create handler. Defaults to false (optional). */
  required: Scalars['GraphQLBoolean']['output'];
  /** Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all custom field definition records. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Number of decimal digits a NUMBER-type value is rounded to before being persisted in value_number (BR-TOOLS-CUSTOM-FIELD-002 — never compare unrounded toString() digits of a native float). Meaningful only when type is NUMBER; NULL for every other type. */
  scale?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Plain-text concatenation of every locale's label present in label_i18n, used for general search (iLike) across all locales through a single column. No _i18n suffix because it is not a per-locale map. Computed/recomputed server-side whenever label_i18n changes (out of this task's scope). */
  searchText?: Maybe<Scalars['GraphQLString']['output']>;
  /** Whether this definition's values participate in the consuming entity's general (free-text) search box. Only meaningful for TEXT, SELECT, and MULTISELECT — a NUMBER/DATE/BOOLEAN column would type-mismatch an iLike (design.md D4). Defaults to false; the admin opts a field into general search explicitly. */
  searchable: Scalars['GraphQLBoolean']['output'];
  /** Locale codes actually present in label_i18n (e.g. ["en", "es"]). Lets a consumer know which locales have a translation without inspecting the label_i18n map, and lets the label-read path fall back to an available locale when the requested one is missing. Computed/recomputed server-side alongside label_i18n (out of this task's scope). */
  translatedLocales?: Maybe<Array<Scalars['GraphQLString']['output']>>;
  /** Data type of the field's values. TEXT: free text (value_text). NUMBER: decimal, rounded to scale before persisting (value_number, BR-TOOLS-CUSTOM-FIELD-002). DATE: date-only (value_date). BOOLEAN: true/false (value_boolean). SELECT: single choice among the definition's custom_field_option catalog (value_option_id). MULTISELECT: multiple choices (value_option_ids array). A type outside this set MUST be rejected by the generated FieldSchema enum validation (verified in task 2.4, not hand-written here). */
  type: ToolsCustomFieldDefinitionTypeEnum;
  /** Timestamp of the last update. Automatically updated by the system on each modification. Part of the audit trail. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export enum ToolsCustomFieldDefinitionTypeEnum {
  BOOLEAN = 'BOOLEAN',
  DATE = 'DATE',
  MULTISELECT = 'MULTISELECT',
  NUMBER = 'NUMBER',
  SELECT = 'SELECT',
  TEXT = 'TEXT'
}

export type ToolsCustomFieldGroup = {
  __typename?: 'ToolsCustomFieldGroup';
  /** Machine identifier for the group. Stable, globally unique, used to resolve the group programmatically (e.g. reference data, seeds). MUST be fixed at creation and MUST stay immutable for the group's whole lifetime — only label_i18n is editable. Immutability is enforced by hand-written validation in the update handler (out of this task's scope; see business rule BR-TOOLS-CUSTOM-FIELD-001). */
  code: Scalars['GraphQLString']['output'];
  /** Timestamp when the record was created. Automatically set by the system. Part of the audit trail. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL indicates an active group. Soft-deleting a group never destroys the values already persisted for its definitions (design.md D6): it only stops the group's definitions from surfacing to consumers. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Icon identifier (a lucide icon name) shown next to the group's section header on the consuming entity's form. NULL renders the section without an icon. */
  icon?: Maybe<Scalars['GraphQLString']['output']>;
  /** Unique identifier for the custom field group. UUID v4 format, generated automatically on creation. Referenced by custom_field_definition.groupId and by custom_field_group_entity.groupId. */
  id: Scalars['ID']['output'];
  /** Human-readable, translatable label of the group's section, keyed by locale — e.g. { "en": "Shipping details", "es": "Detalles de envío" }. Display-only; never used to resolve the group (that is code's job). Locale keys are validated against the active system-language list (coreLangs) by the create/update handler (out of this task's scope). */
  labelI18N?: Maybe<Scalars['JSON']['output']>;
  /** Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all custom field group records. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Plain-text concatenation of every locale's label present in label_i18n, used for general search (iLike) across all locales through a single column. No _i18n suffix because it is not a per-locale map. Computed/recomputed server-side whenever label_i18n changes (out of this task's scope). */
  searchText?: Maybe<Scalars['GraphQLString']['output']>;
  /** Display order of this group's section among the other custom-field-group sections rendered on a consuming entity's form. Lower numbers appear first. NULL falls back to alphabetical/creation order. */
  sort?: Maybe<Scalars['GraphQLInt']['output']>;
  /** Locale codes actually present in label_i18n (e.g. ["en", "es"]). Lets a consumer know which locales have a translation without inspecting the label_i18n map, and lets the label-read path fall back to an available locale when the requested one is missing. Computed/recomputed server-side alongside label_i18n (out of this task's scope). */
  translatedLocales?: Maybe<Array<Scalars['GraphQLString']['output']>>;
  /** Timestamp of the last update. Automatically updated by the system on each modification. Part of the audit trail. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type ToolsCustomFieldGroupEntity = {
  __typename?: 'ToolsCustomFieldGroupEntity';
  /** Timestamp when the record was created. Automatically set by the system. Part of the audit trail. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Soft delete timestamp. NULL indicates an active association. Soft-deleting (removing) an association never destroys the entity's already-persisted values for the group's definitions (design.md D6): it only stops them from surfacing until re-association. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Discriminator string naming the associated aggregate — NOT a foreign key, because no single table represents "any entity that can consume custom fields". Reuses this project's existing aggregate-identity vocabulary: the aggregate's `aggregateName` as declared in its own *.aurora.yaml (BC-prefixed PascalCase, globally unique across the whole schema — e.g. "BusinessPartnerPortalBusinessPartner", "IamAccount"). Consumers resolve "which entities is this group associated to" by filtering custom_field_group_entity on their own aggregateName. See also the analogous discriminator pattern in sap-integration/sap-sync-state.aurora.yaml's entityType field (there scoped to SAP's own entity vocabulary instead of Aurora's aggregateName). */
  entityType: Scalars['GraphQLString']['output'];
  group?: Maybe<ToolsCustomFieldGroup>;
  /** Foreign key to the custom_field_group being associated. Combined with entityType, forms the unique constraint that prevents associating the same group to the same entity twice. Removing this association retains the entity's already-persisted values for the group's definitions; it only stops them from surfacing until re-association (design.md D6). */
  groupId: Scalars['ID']['output'];
  /** Unique identifier for the group-entity association record. UUID v4 format, generated automatically on creation. */
  id: Scalars['ID']['output'];
  /** Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all group-entity association records. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp of the last update. Automatically updated by the system on each modification. Part of the audit trail. */
  updatedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
};

export type ToolsCustomFieldOption = {
  __typename?: 'ToolsCustomFieldOption';
  /** Machine identifier for the option, unique within its definition (see the uniqueDefinitionIdCode compound index on definitionId). Stable; used to resolve the option programmatically (e.g. seeds, integration code). MUST be fixed at creation and MUST stay immutable for the option's whole lifetime — only label_i18n is editable (business rule BR-TOOLS-CUSTOM-FIELD-001, enforced in the update handler, out of this task's scope). */
  code: Scalars['GraphQLString']['output'];
  /** Timestamp when the record was created. Automatically set by the system. Part of the audit trail. */
  createdAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  definition?: Maybe<ToolsCustomFieldDefinition>;
  /** Foreign key to the custom_field_definition (SELECT/MULTISELECT) this option belongs to. Required — every option SHALL belong to exactly one definition. Combined with code, forms the unique constraint that keeps a machine code unambiguous within its own definition's catalog (a code MAY repeat across different definitions). */
  definitionId: Scalars['ID']['output'];
  /** Soft delete timestamp. NULL indicates an active option. Soft-deleting an option that is still referenced by persisted values never destroys those values (design.md D6); it only stops the option from surfacing as a selectable choice. */
  deletedAt?: Maybe<Scalars['GraphQLISODateTime']['output']>;
  /** Unique identifier for the custom field option. UUID v4 format, generated automatically on creation. This is the value a consumer's <entity>_custom_field_value.value_option_id / value_option_ids soft-reference. */
  id: Scalars['ID']['output'];
  /** Human-readable, translatable label of the option, keyed by locale — e.g. { "en": "Email", "es": "Correo electrónico" }. Display-only; never used to resolve the option (that is code's job). Locale keys are validated against the active system-language list (coreLangs) by the create/update handler (out of this task's scope). */
  labelI18N?: Maybe<Scalars['JSON']['output']>;
  /** Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all custom field option records. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Plain-text concatenation of every locale's label present in label_i18n. Used both for general search (iLike) and — client-side, per design.md D4 — to resolve a free-text search term to matching optionIds when the option's definition is SELECT/MULTISELECT and searchable. No _i18n suffix because it is not a per-locale map. Computed/recomputed server-side whenever label_i18n changes (out of this task's scope). */
  searchText?: Maybe<Scalars['GraphQLString']['output']>;
  /** Locale codes actually present in label_i18n (e.g. ["en", "es"]). Lets a consumer know which locales have a translation without inspecting the label_i18n map, and lets the label-read path fall back to an available locale when the requested one is missing. Computed/recomputed server-side alongside label_i18n (out of this task's scope). */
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
  labelI18N?: InputMaybe<Scalars['JSON']['input']>;
  required?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  scale?: InputMaybe<Scalars['GraphQLInt']['input']>;
  searchText?: InputMaybe<Scalars['GraphQLString']['input']>;
  searchable?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  translatedLocales?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  type?: InputMaybe<ToolsCustomFieldDefinitionTypeEnum>;
};

export type ToolsUpdateCustomFieldDefinitionsInput = {
  filterable?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  groupId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  key?: InputMaybe<Scalars['GraphQLString']['input']>;
  labelI18N?: InputMaybe<Scalars['JSON']['input']>;
  required?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  scale?: InputMaybe<Scalars['GraphQLInt']['input']>;
  searchText?: InputMaybe<Scalars['GraphQLString']['input']>;
  searchable?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  translatedLocales?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
  type?: InputMaybe<ToolsCustomFieldDefinitionTypeEnum>;
};

export type ToolsUpdateCustomFieldGroupByIdInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  icon?: InputMaybe<Scalars['GraphQLString']['input']>;
  id: Scalars['ID']['input'];
  labelI18N?: InputMaybe<Scalars['JSON']['input']>;
  searchText?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  translatedLocales?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

export type ToolsUpdateCustomFieldGroupEntitiesInput = {
  entityType?: InputMaybe<Scalars['GraphQLString']['input']>;
  groupId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
};

export type ToolsUpdateCustomFieldGroupEntityByIdInput = {
  entityType?: InputMaybe<Scalars['GraphQLString']['input']>;
  groupId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
};

export type ToolsUpdateCustomFieldGroupsInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  icon?: InputMaybe<Scalars['GraphQLString']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  labelI18N?: InputMaybe<Scalars['JSON']['input']>;
  searchText?: InputMaybe<Scalars['GraphQLString']['input']>;
  sort?: InputMaybe<Scalars['GraphQLInt']['input']>;
  translatedLocales?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

export type ToolsUpdateCustomFieldOptionByIdInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  definitionId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  labelI18N?: InputMaybe<Scalars['JSON']['input']>;
  searchText?: InputMaybe<Scalars['GraphQLString']['input']>;
  translatedLocales?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
};

export type ToolsUpdateCustomFieldOptionsInput = {
  code?: InputMaybe<Scalars['GraphQLString']['input']>;
  definitionId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  labelI18N?: InputMaybe<Scalars['JSON']['input']>;
  searchText?: InputMaybe<Scalars['GraphQLString']['input']>;
  translatedLocales?: InputMaybe<Array<Scalars['GraphQLString']['input']>>;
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
