// Unit tests for BusinessPartnerPortalUpdateLegalEntityContactByIdHandler — the closed
// notice-type catalog of PRD F13, checked only when the client sends the notificationTypes key.
import { BusinessPartnerPortalFindLegalEntityContactByIdService } from '@app/business-partner-portal/legal-entity-contact/application/find/business-partner-portal-find-legal-entity-contact-by-id.service.js';
import { BusinessPartnerPortalUpdateLegalEntityContactByIdService } from '@app/business-partner-portal/legal-entity-contact/application/update/business-partner-portal-update-legal-entity-contact-by-id.service.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import { BusinessPartnerPortalUpdateLegalEntityContactByIdHandler } from './business-partner-portal-update-legal-entity-contact-by-id.handler.js';

const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
const CONTACT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';

const buildPersisted = (overrides: Record<string, unknown> = {}) => ({
  id: CONTACT_ID,
  legalEntityId: '7be2de38-b26b-5549-ba9e-8d04d32b1e03',
  name: 'María López',
  email: 'maria.lopez@acme.example',
  notificationTypes: ['DUPLICATE_INVOICE'],
  isActive: true,
  ...overrides,
});

describe('BusinessPartnerPortalUpdateLegalEntityContactByIdHandler', () => {
  let handler: BusinessPartnerPortalUpdateLegalEntityContactByIdHandler;
  const eventEmitter = { emit: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    findByIdService.main.mockResolvedValue(buildPersisted());

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalUpdateLegalEntityContactByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        {
          provide: BusinessPartnerPortalUpdateLegalEntityContactByIdService,
          useValue: updateByIdService,
        },
        {
          provide: BusinessPartnerPortalFindLegalEntityContactByIdService,
          useValue: findByIdService,
        },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalUpdateLegalEntityContactByIdHandler);
  });

  it('updates the subscription to another catalog value', async () => {
    await handler.main(
      { id: CONTACT_ID, notificationTypes: ['SAP_SEND_ERROR'] } as any,
      undefined,
      handlerMeta as any,
    );

    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ notificationTypes: ['SAP_SEND_ERROR'] }),
      undefined,
      handlerMeta,
    );
  });

  it('rejects a notice type outside the catalog — never reaches the update service', async () => {
    const payload = { id: CONTACT_ID, notificationTypes: ['NOT_A_REAL_TYPE'] };

    await expect(handler.main(payload as any, undefined, handlerMeta as any)).rejects.toThrow(
      BadRequestException,
    );
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('skips the catalog check when notificationTypes is absent from the payload', async () => {
    await handler.main(
      { id: CONTACT_ID, name: 'María López Ruiz' } as any,
      undefined,
      handlerMeta as any,
    );

    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('still 404s on an unknown id, unrelated to the catalog check', async () => {
    findByIdService.main.mockResolvedValueOnce(null);

    await expect(
      handler.main(
        { id: 'a1b2c3d4-e5f6-4789-a012-3456789abcde', notificationTypes: ['HOLD_RELEASED'] } as any,
        undefined,
        handlerMeta as any,
      ),
    ).rejects.toThrow(NotFoundException);
  });
});
