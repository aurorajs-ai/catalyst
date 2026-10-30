// Reading the linked mailbox exposes its name, address and inbound status, never its secrets.
// Decorators run FOR REAL (no @aurorajs.dev/core-back mock): @Format is what masks the secrets of
// the related mailbox, not hand-written code — this proves the real pipeline does it through the
// `mailbox` relation of the legal entity schema.
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { CoreAddI18nConstraintService } from '@aurorajs.dev/core-back';
import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { BusinessPartnerPortalFindLegalEntityByIdHandler } from './business-partner-portal-find-legal-entity-by-id.handler.js';

const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
const LEGAL_ENTITY_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';

describe('BusinessPartnerPortalFindLegalEntityByIdHandler', () => {
  let handler: BusinessPartnerPortalFindLegalEntityByIdHandler;
  const findByIdService = { main: vi.fn() };
  // The handler injects this to add the guarded, language-filtered companion
  // load for the `country` relation.
  const coreAddI18nConstraintService = { add: vi.fn((constraint) => constraint) };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalFindLegalEntityByIdHandler,
        { provide: BusinessPartnerPortalFindLegalEntityByIdService, useValue: findByIdService },
        { provide: CoreAddI18nConstraintService, useValue: coreAddI18nConstraintService },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalFindLegalEntityByIdHandler);
  });

  it('returns the linked mailbox without its secrets', async () => {
    findByIdService.main.mockResolvedValue({
      id: LEGAL_ENTITY_ID,
      code: 'ES-MAD-01',
      mailboxId: 'mailbox-1',
      mailbox: {
        id: 'mailbox-1',
        name: 'Invoices',
        address: 'invoices@acme.example',
        inboundProvider: 'IMAP',
        inboundSecret: 'wrapped:iv:tag:cipher',
        inboundStatus: 'VERIFIED',
        outboundSecret: 'wrapped:iv:tag:other',
      },
    });

    const result = await handler.main(LEGAL_ENTITY_ID, undefined, handlerMeta as any);

    expect(result.mailbox).toMatchObject({
      name: 'Invoices',
      address: 'invoices@acme.example',
      inboundStatus: 'VERIFIED',
    });
    expect(result.mailbox?.inboundSecret).toBeUndefined();
    expect(result.mailbox?.outboundSecret).toBeUndefined();
  });

  it('throws NotFoundException when no legal entity is found', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(handler.main('missing-uuid', undefined, handlerMeta as any)).rejects.toThrow(
      NotFoundException,
    );
  });
});
