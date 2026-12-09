import { BadRequestException } from '@nestjs/common';

/**
 * The notice-type catalog closed by PRD F13 (blueprint/business-partner-portal/legal-entity-contact
 * .module.yaml, notificationTypes.arrayOptions.enumOptions). Kept as its own constant, not read off
 * the generated field-schema, because the CLI's array-of-enum mapping does not carry enumOptions
 * into the emitted FieldSchema entry — only a plain `type: enum` property does. Change both places
 * together if the catalog ever grows.
 */
export const BUSINESS_PARTNER_PORTAL_LEGAL_ENTITY_CONTACT_NOTIFICATION_TYPES = [
  'DUPLICATE_INVOICE',
  'BLOCKED_WITHOUT_SUPPLIER',
  'INVOICE_IN_REVIEW',
  'SAP_SEND_ERROR',
  'HOLD_RELEASED',
  'INCOMPLETE_LEGAL_ENTITY_CONFIGURATION',
  'SUPPLIER_TIN_MISMATCH',
] as const;

export type BusinessPartnerPortalLegalEntityContactNotificationType =
  (typeof BUSINESS_PARTNER_PORTAL_LEGAL_ENTITY_CONTACT_NOTIFICATION_TYPES)[number];

/**
 * Rejects a notificationTypes array carrying a value outside the closed catalog. The generated
 * ArrayTypeHandler validates only array shape (Array.isArray, minLength, no-null-elements) — it
 * never inspects element membership against an enum — so this hand-written guard is what makes the
 * catalog closed at write time. Called from the create and update-by-id handlers, before
 * persistence.
 */
export function businessPartnerPortalAssertLegalEntityContactNotificationTypesAreValid(
  notificationTypes: readonly string[] | null | undefined,
): void {
  const catalog: readonly string[] =
    BUSINESS_PARTNER_PORTAL_LEGAL_ENTITY_CONTACT_NOTIFICATION_TYPES;
  const invalid = (notificationTypes ?? []).filter((value) => !catalog.includes(value));

  if (invalid.length > 0) {
    throw new BadRequestException(
      `notificationTypes: invalid value(s) ${invalid.join(', ')}. Valid: ${catalog.join(', ')}`,
    );
  }
}
