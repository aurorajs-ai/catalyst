/**
 * Unit tests for BusinessPartnerPortalUpdatePartnerContactsHandler (bulk update).
 *
 * Guards acceptance criterion 6 (T-82): "an update of partner-contact rejects changing
 * businessPartnerId to a partner outside the caller's scope" — the bulk update IS an update of
 * partner-contact, and the by-id path already rejects a cross-partner move, but nothing stopped a
 * bulk payload from moving every matched contact to a partner in another tenant. A bulk query can
 * match rows across partners, so there is no single target to check per row — the fix rejects the
 * payload outright, mirroring `IamUpdateAccountsHandler`'s `hasAddChildTenants` bulk rejection.
 */

vi.mock(
  '@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contacts.service.js',
  () => ({
    BusinessPartnerPortalUpdatePartnerContactsService: class BusinessPartnerPortalUpdatePartnerContactsService {},
  }),
);
vi.mock(
  '@app/business-partner-portal/partner-contact/application/get/business-partner-portal-get-partner-contacts.service.js',
  () => ({
    BusinessPartnerPortalGetPartnerContactsService: class BusinessPartnerPortalGetPartnerContactsService {},
  }),
);
// @ApplySchema/@Sanitize run for real inside TestingModule (catalyst-backend-testing gotcha) and
// would otherwise reject this suite's plain test fixtures on unrelated field-format validation
// (e.g. the `id`-typed businessPartnerId). Passthrough decorators isolate the guard under test.
vi.mock('@aurorajs.dev/core-back', () => ({
  ApplySchema: () => (_t: unknown, _k: unknown, d: unknown) => d,
  EmitEvent: () => (_t: unknown, _k: unknown, d: unknown) => d,
  HandlerMeta: class {},
  // Used only as a TYPE annotation in the handler, but esbuild's single-file transform
  // cannot tell type-only usage from value usage on a plain (non `import type`) specifier,
  // so it keeps the import as a real binding that must resolve at runtime.
  QueryStatement: class QueryStatement {},
}));

import { BusinessPartnerPortalGetPartnerContactsService } from '@app/business-partner-portal/partner-contact/application/get/business-partner-portal-get-partner-contacts.service.js';
import { BusinessPartnerPortalUpdatePartnerContactsService } from '@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contacts.service.js';
import { ConflictException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalUpdatePartnerContactsHandler } from './business-partner-portal-update-partner-contacts.handler.js';

describe('BusinessPartnerPortalUpdatePartnerContactsHandler (bulk) — rejects provisioning-owned properties', () => {
  let handler: BusinessPartnerPortalUpdatePartnerContactsHandler;

  const updateService = { main: vi.fn() };
  const getService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };

  const account = { id: 'caller-uuid', dPermissions: { all: ['sudo'] } } as any;

  beforeEach(async () => {
    vi.clearAllMocks();
    updateService.main.mockResolvedValue(undefined);
    getService.main.mockResolvedValue([]);

    const module = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalUpdatePartnerContactsHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: BusinessPartnerPortalUpdatePartnerContactsService, useValue: updateService },
        { provide: BusinessPartnerPortalGetPartnerContactsService, useValue: getService },
      ],
    }).compile();

    handler = module.get(BusinessPartnerPortalUpdatePartnerContactsHandler);
  });

  it('rejects a bulk payload carrying businessPartnerId, and never calls the update service', async () => {
    await expect(
      handler.main(
        { businessPartnerId: 'partner-uuid-target', lastName: 'Hijacked' } as any,
        account,
      ),
    ).rejects.toThrow(ConflictException);

    expect(updateService.main).not.toHaveBeenCalled();
  });

  // ── provisioning-owned properties ────────────────────────────────────────
  //
  // accountId, isUser, isPrincipal and tenantId are owned or gated by the IAM provisioning service,
  // which the bulk path never invokes. Accepting them here persists the columns with no provisioning
  // behind them — the first step of the takeover chain: point a contact of your own tenant at
  // someone else's IamAccount, then reset its password through the individual update. tenantId is
  // the anchor the provenance check compares the stored account against.
  //
  // A bulk payload is ONE object applied to every row the query matches, so "no item is
  // persisted" is asserted as "the update service is never reached".

  const offendingValues: Record<string, unknown> = {
    accountId: 'account-uuid-victim',
    isUser: true,
    isPrincipal: true,
    tenantId: 'tenant-uuid-other',
  };

  it.each(['accountId', 'isUser', 'isPrincipal', 'tenantId'])(
    'rejects a bulk payload carrying %s, names it, and never calls the update service',
    async (property) => {
      const rejection = await handler
        .main({ [property]: offendingValues[property], lastName: 'Ada' } as any, account)
        .catch((error: unknown) => error);

      expect(rejection).toBeInstanceOf(ConflictException);
      expect((rejection as ConflictException).getResponse()).toMatchObject({
        placeholders: { property },
      });
      expect(updateService.main).not.toHaveBeenCalled();
    },
  );

  it('names the offending property in the rejection, so the caller knows which one to move to the individual update', async () => {
    const rejection = await handler
      .main({ accountId: 'account-uuid-victim' } as any, account)
      .catch((error: ConflictException) => error);

    expect(rejection).toBeInstanceOf(ConflictException);
    expect((rejection as ConflictException).getResponse()).toMatchObject({
      placeholders: { property: 'accountId' },
    });
  });

  it('rejects a payload mixing ordinary and provisioning-owned properties in full — the ordinary ones are not applied either', async () => {
    await expect(
      handler.main(
        { lastName: 'Ada', isUser: true, isPrincipal: true, position: 'CTO' } as any,
        account,
      ),
    ).rejects.toThrow(ConflictException);

    expect(updateService.main).not.toHaveBeenCalled();
    expect(getService.main).not.toHaveBeenCalled();
  });

  it('proceeds normally when the payload does not carry businessPartnerId', async () => {
    await handler.main({ lastName: 'Updated' } as any, account);

    expect(updateService.main).toHaveBeenCalledTimes(1);
    expect(getService.main).toHaveBeenCalledTimes(1);
  });

  it('proceeds normally for a payload of ordinary properties only', async () => {
    await handler.main({ position: 'CTO', notes: 'Prefers e-mail' } as any, account);

    expect(updateService.main).toHaveBeenCalledTimes(1);
    expect(getService.main).toHaveBeenCalledTimes(1);
  });
});
