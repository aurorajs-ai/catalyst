// Unit tests for BusinessPartnerPortalUpdateLegalEntityByIdHandler. The legal entity references a
// catalog mailbox by `mailboxId` and stores no connection, so the handler computes nothing beyond
// the persistence delta (Obj.diffAtomic) of what the payload changes.
//
// Decorators run FOR REAL (no @aurorajs.dev/core-back mock) so the real Obj.diffAtomic
// persistence-delta logic is actually exercised, not assumed.
import { BusinessPartnerPortalLegalEntityCustomFieldValueService } from '@app/business-partner-portal/legal-entity/application/custom-field-value/business-partner-portal-legal-entity-custom-field-value.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalUpdateLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.service.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import { BusinessPartnerPortalUpdateLegalEntityByIdHandler } from './business-partner-portal-update-legal-entity-by-id.handler.js';

const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
const LEGAL_ENTITY_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const MAILBOX_ID = '0b6a8f5e-3f3c-4c1e-9d7a-2b1c3d4e5f60';
const TX = { marker: 'LEGAL_ENTITY_TX' };
// The update service runs inside the transaction the handler opens, so it receives the handler
// meta with that transaction handle merged into its repository options.
const txMeta = expect.objectContaining({
  repositoryOptions: expect.objectContaining({ auditing: null, transaction: TX }),
});

// Mirrors what the SERVICE (not the @Format-decorated handler) returns: the raw persisted record.
const buildPersisted = (overrides: Record<string, unknown> = {}) => ({
  id: LEGAL_ENTITY_ID,
  code: 'ES-MAD-01',
  name: 'Acme Iberia',
  tin: 'B12345678',
  countryId: '7be2de38-b26b-5549-ba9e-8d04d32b1e03',
  isActive: true,
  externalId: null,
  mailboxId: null,
  ...overrides,
});

describe('BusinessPartnerPortalUpdateLegalEntityByIdHandler', () => {
  let handler: BusinessPartnerPortalUpdateLegalEntityByIdHandler;
  const eventEmitter = { emit: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const customFieldValueService = { save: vi.fn() };
  const db = { transaction: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    db.transaction.mockImplementation(async (callback: (tx: unknown) => Promise<void>) =>
      callback(TX),
    );

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalUpdateLegalEntityByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: BusinessPartnerPortalUpdateLegalEntityByIdService, useValue: updateByIdService },
        { provide: BusinessPartnerPortalFindLegalEntityByIdService, useValue: findByIdService },
        {
          provide: BusinessPartnerPortalLegalEntityCustomFieldValueService,
          useValue: customFieldValueService,
        },
        { provide: DRIZZLE_CONNECTION, useValue: db },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalUpdateLegalEntityByIdHandler);
  });

  it('persists only the mailbox reference when it is the only change: no computed mailbox flag', async () => {
    findByIdService.main.mockResolvedValue(buildPersisted());

    await handler.main(
      { id: LEGAL_ENTITY_ID, mailboxId: MAILBOX_ID },
      undefined,
      handlerMeta as any,
    );

    expect(updateByIdService.main).toHaveBeenCalledWith(
      { id: LEGAL_ENTITY_ID, mailboxId: MAILBOX_ID },
      undefined,
      txMeta,
    );
  });

  it('clears the reference when the payload sets mailboxId to null', async () => {
    findByIdService.main.mockResolvedValue(buildPersisted({ mailboxId: MAILBOX_ID }));

    await handler.main({ id: LEGAL_ENTITY_ID, mailboxId: null }, undefined, handlerMeta as any);

    expect(updateByIdService.main).toHaveBeenCalledWith(
      { id: LEGAL_ENTITY_ID, mailboxId: null },
      undefined,
      txMeta,
    );
  });

  it('keeps the persisted reference when the payload omits mailboxId', async () => {
    findByIdService.main.mockResolvedValue(buildPersisted({ mailboxId: MAILBOX_ID }));

    await handler.main(
      { id: LEGAL_ENTITY_ID, name: 'Acme Iberia SLU' },
      undefined,
      handlerMeta as any,
    );

    const dataToUpdate = updateByIdService.main.mock.calls[0][0];
    expect(dataToUpdate).not.toHaveProperty('mailboxId');
    expect(dataToUpdate).toMatchObject({ id: LEGAL_ENTITY_ID, name: 'Acme Iberia SLU' });
  });

  describe('custom field values', () => {
    const customFieldValues = [
      { definitionId: '8f0f6c3e-7d0a-4a43-9a43-0c0d4f1d2b11', value: 'sftp.acme.example' },
    ];

    beforeEach(() => {
      findByIdService.main.mockResolvedValue(buildPersisted());
    });

    it('saves the custom field values in the SAME transaction as the update, in update mode', async () => {
      const sequence: string[] = [];
      updateByIdService.main.mockImplementation(async () => {
        sequence.push('update');
      });
      customFieldValueService.save.mockImplementation(async () => {
        sequence.push('values');
      });
      db.transaction.mockImplementation(async (callback: (tx: unknown) => Promise<void>) => {
        sequence.push('begin');
        await callback(TX);
        sequence.push('commit');
      });

      await handler.main(
        { id: LEGAL_ENTITY_ID, customFieldValues } as any,
        undefined,
        handlerMeta as any,
      );

      expect(sequence).toEqual(['begin', 'update', 'values', 'commit']);
      expect(customFieldValueService.save).toHaveBeenCalledWith(
        LEGAL_ENTITY_ID,
        customFieldValues,
        'update',
        { transaction: TX },
      );
    });

    it('never hands customFieldValues to the legal entity update service', async () => {
      await handler.main(
        { id: LEGAL_ENTITY_ID, customFieldValues } as any,
        undefined,
        handlerMeta as any,
      );

      expect(updateByIdService.main.mock.calls[0][0]).not.toHaveProperty('customFieldValues');
    });
  });
});
