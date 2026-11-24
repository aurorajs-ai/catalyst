/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { BusinessPartnerPortalBusinessPartnerDto } from '@api/business-partner-portal/business-partner/index.js';
import { BusinessPartnerPortalPaymentMethodDto } from '@api/business-partner-portal/payment-method/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalPartnerPaymentMethodDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the partner payment method. UUID v4 format, generated automatically on creation. Used as primary key for referencing this payment method configuration in payment processing, invoicing, and financial transactions.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing sequential identifier for the partner payment method. Used for internal ordering, human-readable reference, and optimized queries. Not exposed in external APIs. Provides a stable identifier for database operations.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Foreign key reference to the business partner this partner payment method belongs to. Each partner payment method is owned by exactly one partner. Required field establishing the many-to-one relationship. Indexed for efficient queries when loading all partner payment methods for a specific partner. Constraint enforced to maintain referential integrity. Partners can have multiple partner payment methods for different payment scenarios.',
    example: 'ec449203-946d-5608-bf28-eced300c3942',
  })
  businessPartnerId: string;

  @ApiProperty({
    type: () => BusinessPartnerPortalBusinessPartnerDto,
    description: 'BusinessPartnerPortalBusinessPartner [input here api field description]',
  })
  businessPartner?: WrapperType<BusinessPartnerPortalBusinessPartnerDto>;

  @ApiProperty({
    type: String,
    description:
      'Foreign key reference to the payment method catalog defining the type of payment method (credit card, bank transfer, etc.). Required field establishing the many-to-one relationship. Indexed for efficient queries and reporting by payment type. Constraint enforced to ensure valid payment methods. Determines which fields are required (e.g., account number for bank transfer).',
    example: 'f1eb7239-ed91-5383-adee-8a79eb733527',
  })
  paymentMethodId: string;

  @ApiProperty({
    type: () => BusinessPartnerPortalPaymentMethodDto,
    description: 'BusinessPartnerPortalPaymentMethod [input here api field description]',
  })
  paymentMethod?: WrapperType<BusinessPartnerPortalPaymentMethodDto>;

  @ApiProperty({
    type: String,
    description:
      'User-friendly label or nickname for this partner payment method (e.g., "Main Bank Account", "Business Credit Card", "Backup Payment Method"). Used for quick identification in selection lists and UI. NULL indicates no label specified (system generates label from payment method and last digits). Makes it easier to distinguish between multiple partner payment methods of the same type.',
  })
  label?: string;

  @ApiProperty({
    type: String,
    description:
      'Bank account number, credit card number (last 4 digits only for security), or digital wallet identifier. Required when paymentMethod.isAccountNumberRequired is true. NULL indicates not applicable for this payment method. Used in payment processing. Format varies by payment method and country. Stored encrypted and write-only: no API read ever returns it, and it cannot be used in a where, order or aggregation.',
  })
  accountNumber?: string;

  @ApiProperty({
    type: String,
    description:
      'Name of the account holder as it appears on bank statements or credit cards. Used for verification and matching during payment processing. Should match legal name or authorized user. NULL indicates not required or not applicable. Examples: "John Smith", "ABC Corporation", "John Smith DBA Smith\'s Shop". Important for avoiding payment rejections.',
  })
  accountHolderName?: string;

  @ApiProperty({
    type: String,
    description:
      'Name of the financial institution or bank. Used for reference and documentation. NULL indicates not applicable (e.g., for digital wallets or credit cards). Examples: "Chase Bank", "HSBC", "Banco Santander". Useful for financial reporting and partner communication. Not used for routing (see routingNumber).',
  })
  bankName?: string;

  @ApiProperty({
    type: String,
    description:
      'Bank routing number, SWIFT code, sort code, or other routing identifier. Required when paymentMethod.isRoutingInfoRequired is true. Format varies by country and payment network. NULL indicates not required or not applicable. Examples: "026009593" (US routing), "CHASUS33" (SWIFT), "20-00-00" (UK sort code). Critical for wire transfers and international payments. Stored encrypted and write-only: no API read ever returns it, and it cannot be used in a where, order or aggregation.',
  })
  routingNumber?: string;

  @ApiProperty({
    type: String,
    description:
      'International Bank Account Number (IBAN). ISO 13616 standard format, up to 34 alphanumeric characters. Used for SEPA and international transfers within Europe and supported countries. NULL indicates not applicable or not required. Example: DE89370400440532013000. Validated against checksum algorithm. Required for European bank transfers and recommended for international payments. Stored encrypted and write-only: no API read ever returns it, and it cannot be used in a where, order or aggregation.',
  })
  iban?: string;

  @ApiProperty({
    type: String,
    description:
      'SWIFT/BIC code for international wire transfers. 8 or 11 characters identifying the bank (ISO 9362 standard). Required for cross-border payments outside SEPA zone. NULL indicates not applicable or domestic-only account. Example: COBADEFFXXX. Used together with IBAN for international transfers or with accountNumber for non-IBAN countries. Stored encrypted and write-only: no API read ever returns it, and it cannot be used in a where, order or aggregation.',
  })
  swiftCode?: string;

  @ApiProperty({
    type: String,
    description:
      'ISO 4217 three-letter currency code for this partner payment method (e.g., "USD", "EUR", "GBP", "MXN"). Indicates the currency in which payments will be processed. NULL indicates base system currency is used. Important for multi-currency operations and exchange rate calculations. Must be a valid, supported currency in the system.',
  })
  currencyCode?: string;

  @ApiProperty({
    type: String,
    description:
      'Expiration date for time-limited payment methods (credit cards, prepaid cards). NULL indicates no expiration or not applicable. Used to alert users about expiring payment methods and prevent failed transactions. Format: YYYY-MM-DD. System should warn before expiration and block use after expiration. Only month and year are typically relevant (day defaults to last day of month).',
  })
  expirationDate?: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates if this is the primary partner payment method for the business partner. Primary partner payment method is used as default in payment processing when no specific method is requested. Only one partner payment method per partner should be primary. When true, this method is displayed first and used as fallback. Defaults to false. Required field.',
  })
  isPrimary: boolean;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates whether the partner payment method is currently valid and usable. When false, the payment method is disabled (e.g., expired card, closed account, payment method removed by partner) but preserved for historical records. Inactive partner payment methods cannot be used in new transactions but existing payment history remains valid. Use instead of hard deletion to maintain audit trail. Required field, defaults to true.',
  })
  isActive: boolean;

  @ApiProperty({
    type: String,
    description:
      'Free-text field for additional notes about this partner payment method. Can include special instructions, limitations, processing notes, or verification details. NULL indicates no notes. Examples: "Use only for large transactions", "Requires 3D Secure verification", "Partner prefers this for recurring payments", "Contact before processing". Not used for structured data or business logic.',
  })
  notes?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last successful payment processed using this partner payment method. NULL indicates never used. Automatically updated when a payment is successfully processed. Used to identify unused payment methods, track payment patterns, and alert about stale configurations. Useful for cleanup and optimization of payment method records.',
  })
  lastUsedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the partner payment method was created. Automatically set on record creation. Part of the audit trail for tracking payment method configuration history. Used for reporting on payment method setup patterns and partner onboarding analysis.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last modification to this partner payment method. Automatically updated on any field change. Used for tracking payment configuration evolution, cache invalidation, and audit compliance. Important for monitoring changes to sensitive payment information and security audits.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL indicates an active partner payment method. When set, the partner payment method is hidden from normal queries but preserved for audit purposes and historical payment records. Deleted partner payment methods cannot be used in new transactions but existing payment history and audit logs remain accessible. Used for compliance with data retention policies, PCI-DSS requirements, and maintaining referential integrity.',
  })
  deletedAt?: string;
}
