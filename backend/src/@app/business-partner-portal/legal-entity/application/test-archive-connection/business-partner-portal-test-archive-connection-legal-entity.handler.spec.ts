import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER } from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalTestArchiveConnectionLegalEntityHandler } from './business-partner-portal-test-archive-connection-legal-entity.handler.js';

const LEGAL_ENTITY_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const handlerMeta = { timezone: 'UTC' };

describe('BusinessPartnerPortalTestArchiveConnectionLegalEntityHandler', () => {
  const findByIdService = { main: vi.fn() };
  const archiver = { isEnabled: true, archive: vi.fn(), testConnection: vi.fn() };
  let handler: BusinessPartnerPortalTestArchiveConnectionLegalEntityHandler;

  beforeEach(async () => {
    vi.clearAllMocks();
    findByIdService.main.mockResolvedValue({ id: LEGAL_ENTITY_ID });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalTestArchiveConnectionLegalEntityHandler,
        { provide: BusinessPartnerPortalFindLegalEntityByIdService, useValue: findByIdService },
        { provide: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER, useValue: archiver },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalTestArchiveConnectionLegalEntityHandler);
  });

  it('tests the connection of the persisted legal entity and returns the answer of the port', async () => {
    archiver.testConnection.mockResolvedValue({ success: true });

    const result = await handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta as never);

    expect(findByIdService.main).toHaveBeenCalledWith(LEGAL_ENTITY_ID, undefined, handlerMeta);
    expect(archiver.testConnection).toHaveBeenCalledWith(LEGAL_ENTITY_ID);
    expect(result).toEqual({ success: true });
  });

  it('returns a failure of the port as the answer of the test, not as an exception', async () => {
    archiver.testConnection.mockResolvedValue({ success: false, errorCode: 'INVALID_CREDENTIALS' });

    await expect(
      handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta as never),
    ).resolves.toEqual({
      success: false,
      errorCode: 'INVALID_CREDENTIALS',
    });
  });

  it('answers ARCHIVING_DISABLED when the installation archives nothing', async () => {
    archiver.testConnection.mockResolvedValue({ success: false, errorCode: 'ARCHIVING_DISABLED' });

    const result = await handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta as never);

    expect(result.errorCode).toBe('ARCHIVING_DISABLED');
  });

  it('throws NotFound and never calls the port when the legal entity does not exist', async () => {
    findByIdService.main.mockResolvedValue(undefined);

    await expect(
      handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta as never),
    ).rejects.toThrow(NotFoundException);
    expect(archiver.testConnection).not.toHaveBeenCalled();
  });
});
