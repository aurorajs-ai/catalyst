// BR-BPP-LEGAL-ENTITY-002: a persisted ciphertext never reaches an API read.
// Decorators run FOR REAL (no @aurorajs.dev/core-back mock): @Format is what
// masks mailboxCredentials, not hand-written code — this proves the real
// pipeline does it, not an assumption about the schema.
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
  // i18n-table-through-relations (T-182): the handler now injects this to add
  // the guarded, language-filtered companion load for the `country` relation.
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

  it('masks a persisted mailboxCredentials ciphertext to undefined on read', async () => {
    findByIdService.main.mockResolvedValue({
      id: LEGAL_ENTITY_ID,
      code: 'ES-MAD-01',
      mailboxCredentials: 'wrapped:iv:tag:cipher',
      isConfigurationComplete: true,
    });

    const result = await handler.main(LEGAL_ENTITY_ID, undefined, handlerMeta as any);

    expect(result.mailboxCredentials).toBeUndefined();
    // Unmasked fields pass through untouched.
    expect(result.isConfigurationComplete).toBe(true);
  });

  it('throws NotFoundException when no legal entity is found', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(handler.main('missing-uuid', undefined, handlerMeta as any)).rejects.toThrow(
      NotFoundException,
    );
  });
});
