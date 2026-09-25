// Unit tests for BusinessPartnerPortalCreateLegalEntityContactHandler — the closed notice-type
// catalog of PRD F13. The ArrayTypeHandler @ApplySchema wires in validates array shape only, so
// the catalog membership check under test is the hand-written guard, not the decorator.
import { BusinessPartnerPortalCreateLegalEntityContactService } from '@app/business-partner-portal/legal-entity-contact/application/create/business-partner-portal-create-legal-entity-contact.service.js';
import { BusinessPartnerPortalFindLegalEntityContactByIdService } from '@app/business-partner-portal/legal-entity-contact/application/find/business-partner-portal-find-legal-entity-contact-by-id.service.js';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import { BusinessPartnerPortalCreateLegalEntityContactHandler } from './business-partner-portal-create-legal-entity-contact.handler.js';

const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

const buildPayload = (overrides: Record<string, unknown> = {}) => ({
  id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  legalEntityId: '7be2de38-b26b-5549-ba9e-8d04d32b1e03',
  name: 'María López',
  email: 'maria.lopez@acme.example',
  isActive: true,
  ...overrides,
});

describe('BusinessPartnerPortalCreateLegalEntityContactHandler', () => {
  let handler: BusinessPartnerPortalCreateLegalEntityContactHandler;
  const eventEmitter = { emit: vi.fn() };
  const createService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    findByIdService.main.mockResolvedValue({ id: 'legal-entity-contact-uuid-1111' });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalCreateLegalEntityContactHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: BusinessPartnerPortalCreateLegalEntityContactService, useValue: createService },
        {
          provide: BusinessPartnerPortalFindLegalEntityContactByIdService,
          useValue: findByIdService,
        },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalCreateLegalEntityContactHandler);
  });

  it('creates a contact subscribed to every catalog notice type', async () => {
    await handler.main(
      buildPayload({
        notificationTypes: [
          'DUPLICATE_INVOICE',
          'BLOCKED_WITHOUT_SUPPLIER',
          'INVOICE_IN_REVIEW',
          'SAP_SEND_ERROR',
          'HOLD_RELEASED',
          'INCOMPLETE_LEGAL_ENTITY_CONFIGURATION',
        ],
      }),
      handlerMeta as any,
    );

    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('creates a contact with no subscriptions', async () => {
    await handler.main(buildPayload({ notificationTypes: null }), handlerMeta as any);

    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('rejects a notice type outside the catalog — never reaches the create service', async () => {
    const payload = buildPayload({ notificationTypes: ['NOT_A_REAL_TYPE'] });

    await expect(handler.main(payload as any, handlerMeta as any)).rejects.toThrow(
      BadRequestException,
    );
    expect(createService.main).not.toHaveBeenCalled();
  });
});
