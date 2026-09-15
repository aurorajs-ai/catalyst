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

jest.mock(
  '@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contacts.service',
  () => ({
    BusinessPartnerPortalUpdatePartnerContactsService: class BusinessPartnerPortalUpdatePartnerContactsService {},
  }),
);
jest.mock(
  '@app/business-partner-portal/partner-contact/application/get/business-partner-portal-get-partner-contacts.service',
  () => ({
    BusinessPartnerPortalGetPartnerContactsService: class BusinessPartnerPortalGetPartnerContactsService {},
  }),
);
// @ApplySchema/@Sanitize run for real inside TestingModule (catalyst-backend-testing gotcha) and
// would otherwise reject this suite's plain test fixtures on unrelated field-format validation
// (e.g. the `id`-typed businessPartnerId). Passthrough decorators isolate the guard under test.
jest.mock('@aurorajs.dev/core-back', () => ({
  ApplySchema: () => (_t: unknown, _k: unknown, d: unknown) => d,
  EmitEvent: () => (_t: unknown, _k: unknown, d: unknown) => d,
  HandlerMeta: class {},
}));

import { BusinessPartnerPortalGetPartnerContactsService } from '@app/business-partner-portal/partner-contact/application/get/business-partner-portal-get-partner-contacts.service';
import { BusinessPartnerPortalUpdatePartnerContactsService } from '@app/business-partner-portal/partner-contact/application/update/business-partner-portal-update-partner-contacts.service';
import { ConflictException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalUpdatePartnerContactsHandler } from './business-partner-portal-update-partner-contacts.handler';

describe('BusinessPartnerPortalUpdatePartnerContactsHandler (bulk) — rejects businessPartnerId', () => {
  let handler: BusinessPartnerPortalUpdatePartnerContactsHandler;

  const updateService = { main: jest.fn() };
  const getService = { main: jest.fn() };
  const eventEmitter = { emit: jest.fn() };

  const account = { id: 'caller-uuid', dPermissions: { all: ['sudo'] } } as any;

  beforeEach(async () => {
    jest.clearAllMocks();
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

  it('proceeds normally when the payload does not carry businessPartnerId', async () => {
    await handler.main({ lastName: 'Updated' } as any, account);

    expect(updateService.main).toHaveBeenCalledTimes(1);
    expect(getService.main).toHaveBeenCalledTimes(1);
  });
});
