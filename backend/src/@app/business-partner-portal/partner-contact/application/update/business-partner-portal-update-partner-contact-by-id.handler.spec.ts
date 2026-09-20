/**
 * Unit tests for BusinessPartnerPortalUpdatePartnerContactByIdHandler — the D7
 * uniqueness guard (`assertPrincipalUniqueness`) on a contact that MOVES across
 * business partners (BR-BPP-004: one principal contact per partner).
 *
 * Two related bugs this suite guards against:
 *   1. The handler used to check uniqueness against `partnerContact.businessPartnerId`
 *      (the partner being LEFT), not the effective TARGET partner — a move to a
 *      partner that already has a principal would slip through.
 *   2. The handler only ran the check when `payload.isPrincipal` was explicitly
 *      set. A payload that OMITS `isPrincipal` on an already-principal contact
 *      kept `isPrincipal: true` in storage, but the guard returned immediately
 *      (`!isPrincipal` was true because `payload.isPrincipal` is `undefined`).
 *
 * Fix under test: resolve the EFFECTIVE target partner (payload's
 * `businessPartnerId` when present, otherwise the stored one) and the EFFECTIVE
 * `isPrincipal` (payload's value when present, otherwise the stored one), then
 * check uniqueness against that pair — whether the contact IS or REMAINS
 * principal, not only when the payload sets the flag.
 */

// Avoids dragging the real Drizzle repository (and its DrizzleCatalystRepository base
// class) into the module graph — this suite only needs the service TOKENS for DI.
vi.mock(
  '@app/business-partner-portal/partner-contact/application/find/business-partner-portal-find-partner-contact-by-id.service.js',
  () => ({
    BusinessPartnerPortalFindPartnerContactByIdService: class BusinessPartnerPortalFindPartnerContactByIdService {},
  }),
);
vi.mock(
  '@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contact-by-id.service.js',
  () => ({
    BusinessPartnerPortalUpdatePartnerContactByIdService: class BusinessPartnerPortalUpdatePartnerContactByIdService {},
  }),
);
// Same reasoning for the provisioning service — mocked wholesale as a class token so its
// own cross-BC port imports (@bridges/iam/*, ACCOUNT_LOADER) never load.
vi.mock(
  '@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.js',
  () => ({
    BusinessPartnerPortalIamProvisioningService: class BusinessPartnerPortalIamProvisioningService {},
  }),
);
vi.mock('@aurorajs.dev/core-back', () => ({
  ApplySchema: () => (_t: unknown, _k: unknown, d: unknown) => d,
  EmitEvent: () => (_t: unknown, _k: unknown, d: unknown) => d,
  HandlerMeta: class {},
  // Used only as a TYPE annotation in the handler, but esbuild's single-file transform
  // cannot tell type-only usage from value usage on a plain (non `import type`) specifier,
  // so it keeps the import as a real binding that must resolve at runtime.
  QueryStatement: class QueryStatement {},
  DRIZZLE_CONNECTION: 'AURORA_DRIZZLE_CONNECTION',
  Obj: {
    diffAtomic: (payload: Record<string, unknown>) => ({ ...payload }),
  },
}));

import { BusinessPartnerPortalFindPartnerContactByIdService } from '@app/business-partner-portal/partner-contact/application/find/business-partner-portal-find-partner-contact-by-id.service.js';
import { BusinessPartnerPortalUpdatePartnerContactByIdService } from '@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contact-by-id.service.js';
import { BusinessPartnerPortalIamProvisioningService } from '@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { ConflictException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalUpdatePartnerContactByIdHandler } from './business-partner-portal-update-partner-contact-by-id.handler.js';

// ─── Test data ───────────────────────────────────────────────────────────────

const CONTACT_ID = 'contact-uuid-1111';
const PREVIOUS_PARTNER_ID = 'partner-uuid-previous';
const TARGET_PARTNER_ID = 'partner-uuid-target';

const currentAccount = { id: 'caller-uuid', dPermissions: { all: ['sudo'] } } as any;

const buildStoredContact = (overrides: Record<string, unknown> = {}) => ({
  id: CONTACT_ID,
  businessPartnerId: PREVIOUS_PARTNER_ID,
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  isPrincipal: false,
  isActive: true,
  isUser: false,
  accountId: null,
  ...overrides,
});

describe('BusinessPartnerPortalUpdatePartnerContactByIdHandler — D7 guard on a partner move', () => {
  let handler: BusinessPartnerPortalUpdatePartnerContactByIdHandler;

  const findByIdService = { main: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const provisioning = {
    assertPrincipalUniqueness: vi.fn(),
    syncAccountForPartnerContactUpdate: vi.fn(),
    stripPasswordFromPartnerContactPayload: vi.fn((payload: Record<string, unknown>) => {
      const { password, ...rest } = payload;
      return rest;
    }),
  };
  const eventEmitter = { emit: vi.fn() };

  const fakeTransaction = Symbol('t') as any;
  const db = {
    transaction: vi.fn().mockImplementation(async (cb: (t: unknown) => Promise<unknown>) => {
      return cb(fakeTransaction);
    }),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    db.transaction.mockImplementation(async (cb: (t: unknown) => Promise<unknown>) =>
      cb(fakeTransaction),
    );
    provisioning.assertPrincipalUniqueness.mockResolvedValue(undefined);
    provisioning.syncAccountForPartnerContactUpdate.mockResolvedValue(undefined);
    updateByIdService.main.mockResolvedValue(undefined);

    const module = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalUpdatePartnerContactByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        {
          provide: BusinessPartnerPortalUpdatePartnerContactByIdService,
          useValue: updateByIdService,
        },
        { provide: BusinessPartnerPortalFindPartnerContactByIdService, useValue: findByIdService },
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: BusinessPartnerPortalIamProvisioningService, useValue: provisioning },
      ],
    }).compile();

    handler = module.get(BusinessPartnerPortalUpdatePartnerContactByIdHandler);
  });

  it('rejects moving a principal contact (isPrincipal OMITTED from the payload, remains principal) to a partner that already has one', async () => {
    findByIdService.main.mockResolvedValue(buildStoredContact({ isPrincipal: true }));
    provisioning.assertPrincipalUniqueness.mockRejectedValue(
      new ConflictException({
        message: `Business partner ${TARGET_PARTNER_ID} already has a principal contact`,
        translation: 'businessPartnerPortal.error.duplicatePrincipalContact',
        placeholders: { businessPartnerId: TARGET_PARTNER_ID },
      }),
    );

    await expect(
      handler.main({ id: CONTACT_ID, businessPartnerId: TARGET_PARTNER_ID } as any, currentAccount),
    ).rejects.toThrow(ConflictException);

    // Checked against the TARGET partner (the effective one), never the partner being left.
    expect(provisioning.assertPrincipalUniqueness).toHaveBeenCalledWith(
      TARGET_PARTNER_ID,
      true,
      CONTACT_ID,
      expect.anything(),
    );
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('succeeds moving a principal contact to a partner with no existing principal', async () => {
    findByIdService.main.mockResolvedValue(buildStoredContact({ isPrincipal: true }));
    provisioning.assertPrincipalUniqueness.mockResolvedValue(undefined);

    await handler.main(
      { id: CONTACT_ID, businessPartnerId: TARGET_PARTNER_ID } as any,
      currentAccount,
    );

    expect(provisioning.assertPrincipalUniqueness).toHaveBeenCalledWith(
      TARGET_PARTNER_ID,
      true,
      CONTACT_ID,
      expect.anything(),
    );
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('a move that does not involve a principal is unchanged — checked with isPrincipal=false against the target partner', async () => {
    findByIdService.main.mockResolvedValue(buildStoredContact({ isPrincipal: false }));
    provisioning.assertPrincipalUniqueness.mockResolvedValue(undefined);

    await handler.main(
      { id: CONTACT_ID, businessPartnerId: TARGET_PARTNER_ID } as any,
      currentAccount,
    );

    expect(provisioning.assertPrincipalUniqueness).toHaveBeenCalledWith(
      TARGET_PARTNER_ID,
      false,
      CONTACT_ID,
      expect.anything(),
    );
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });
});
