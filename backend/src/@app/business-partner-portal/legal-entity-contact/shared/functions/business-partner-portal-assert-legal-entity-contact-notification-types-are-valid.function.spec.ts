// Pure function test — no DI, no decorators. Covers the notice-type catalog closed by PRD F13:
// notificationTypes rejects any value outside the seven declared in
// blueprint/business-partner-portal/legal-entity-contact.module.yaml — the framework's array type
// handler validates array shape only, never per-element enum membership.
import { BadRequestException } from '@nestjs/common';

import { businessPartnerPortalAssertLegalEntityContactNotificationTypesAreValid } from './business-partner-portal-assert-legal-entity-contact-notification-types-are-valid.function.js';

describe('businessPartnerPortalAssertLegalEntityContactNotificationTypesAreValid', () => {
  it('accepts every value of the closed catalog', () => {
    expect(() =>
      businessPartnerPortalAssertLegalEntityContactNotificationTypesAreValid([
        'DUPLICATE_INVOICE',
        'BLOCKED_WITHOUT_SUPPLIER',
        'INVOICE_IN_REVIEW',
        'SAP_SEND_ERROR',
        'HOLD_RELEASED',
        'INCOMPLETE_LEGAL_ENTITY_CONFIGURATION',
        'SUPPLIER_TIN_MISMATCH',
      ]),
    ).not.toThrow();
  });

  it('accepts null — a contact subscribed to nothing', () => {
    expect(() =>
      businessPartnerPortalAssertLegalEntityContactNotificationTypesAreValid(null),
    ).not.toThrow();
  });

  it('accepts undefined — the key absent from the payload', () => {
    expect(() =>
      businessPartnerPortalAssertLegalEntityContactNotificationTypesAreValid(undefined),
    ).not.toThrow();
  });

  it('accepts an empty array', () => {
    expect(() =>
      businessPartnerPortalAssertLegalEntityContactNotificationTypesAreValid([]),
    ).not.toThrow();
  });

  it('rejects a value outside the catalog', () => {
    expect(() =>
      businessPartnerPortalAssertLegalEntityContactNotificationTypesAreValid(['NOT_A_REAL_TYPE']),
    ).toThrow(BadRequestException);
  });

  it('names the offending value(s) in the rejection message', () => {
    expect(() =>
      businessPartnerPortalAssertLegalEntityContactNotificationTypesAreValid([
        'DUPLICATE_INVOICE',
        'NOT_A_REAL_TYPE',
      ]),
    ).toThrow(/NOT_A_REAL_TYPE/);
  });

  it('rejects a lowercase variant of a valid value — the catalog is case-sensitive', () => {
    expect(() =>
      businessPartnerPortalAssertLegalEntityContactNotificationTypesAreValid(['duplicate_invoice']),
    ).toThrow(BadRequestException);
  });
});
