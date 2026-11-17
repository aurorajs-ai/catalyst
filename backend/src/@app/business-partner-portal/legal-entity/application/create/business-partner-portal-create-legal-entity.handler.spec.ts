// Unit tests for BusinessPartnerPortalCreateLegalEntityHandler. The legal entity references a
// catalog mailbox by `mailboxId` and stores no connection, so the handler adds nothing to the
// payload: what the client sends is what the create service persists.
//
// Decorators run FOR REAL here (no @aurorajs.dev/core-back mock): @ApplySchema wraps the handler
// with the real Sanitize/Format pipeline against the real BusinessPartnerPortalLegalEntityFieldSchema.
import { BusinessPartnerPortalCreateLegalEntityService } from '@app/business-partner-portal/legal-entity/application/create/business-partner-portal-create-legal-entity.service.js';
import { BusinessPartnerPortalLegalEntityCustomFieldValueService } from '@app/business-partner-portal/legal-entity/application/custom-field-value/business-partner-portal-legal-entity-custom-field-value.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import { BusinessPartnerPortalCreateLegalEntityHandler } from './business-partner-portal-create-legal-entity.handler.js';

const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
const TX = { marker: 'LEGAL_ENTITY_TX' };
// The create service runs inside the transaction the handler opens, so it receives the handler
// meta with that transaction handle merged into its repository options.
const txMeta = expect.objectContaining({
  repositoryOptions: expect.objectContaining({ auditing: null, transaction: TX }),
});

const buildPayload = (overrides: Record<string, unknown> = {}) => ({
  id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  code: 'ES-MAD-01',
  name: 'Acme Iberia',
  tin: 'B12345678',
  countryId: '7be2de38-b26b-5549-ba9e-8d04d32b1e03',
  sendWithUnmatchedTaxes: false,
  sendWithAmbiguousTaxes: false,
  rowAmountTolerance: 0.02,
  totalAmountTolerance: 0.1,
  isActive: true,
  ...overrides,
});

describe('BusinessPartnerPortalCreateLegalEntityHandler', () => {
  let handler: BusinessPartnerPortalCreateLegalEntityHandler;
  const eventEmitter = { emit: vi.fn() };
  const createService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const customFieldValueService = { save: vi.fn() };
  const db = { transaction: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    db.transaction.mockImplementation(async (callback: (tx: unknown) => Promise<void>) =>
      callback(TX),
    );
    findByIdService.main.mockResolvedValue({ id: 'legal-entity-uuid-1111' });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalCreateLegalEntityHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: BusinessPartnerPortalCreateLegalEntityService, useValue: createService },
        { provide: BusinessPartnerPortalFindLegalEntityByIdService, useValue: findByIdService },
        {
          provide: BusinessPartnerPortalLegalEntityCustomFieldValueService,
          useValue: customFieldValueService,
        },
        { provide: DRIZZLE_CONNECTION, useValue: db },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalCreateLegalEntityHandler);
  });

  it('hands the payload to the create service untouched: mailboxId included, no computed mailbox flag', async () => {
    const payload = buildPayload({
      externalId: '1000',
      mailboxId: '0b6a8f5e-3f3c-4c1e-9d7a-2b1c3d4e5f60',
    });

    await handler.main(payload as any, handlerMeta as any);

    expect(createService.main).toHaveBeenCalledWith(payload, txMeta);
  });

  it('creates a legal entity without a mailbox', async () => {
    const payload = buildPayload({ externalId: '1000' });

    await handler.main(payload as any, handlerMeta as any);

    expect(createService.main.mock.calls[0][0]).not.toHaveProperty('mailboxId');
    expect(createService.main.mock.calls[0][0]).not.toHaveProperty('isConfigurationComplete');
  });

  describe('custom field values', () => {
    const customFieldValues = [
      { definitionId: '8f0f6c3e-7d0a-4a43-9a43-0c0d4f1d2b11', value: 'sftp.acme.example' },
    ];

    it('saves the custom field values in the SAME transaction as the legal entity, in create mode', async () => {
      const sequence: string[] = [];
      createService.main.mockImplementation(async () => {
        sequence.push('create');
      });
      customFieldValueService.save.mockImplementation(async () => {
        sequence.push('values');
      });
      db.transaction.mockImplementation(async (callback: (tx: unknown) => Promise<void>) => {
        sequence.push('begin');
        await callback(TX);
        sequence.push('commit');
      });

      await handler.main(buildPayload({ customFieldValues }), handlerMeta as any);

      expect(sequence).toEqual(['begin', 'create', 'values', 'commit']);
      expect(customFieldValueService.save).toHaveBeenCalledWith(
        'f47ac10b-58cc-4372-a567-0e02b2c3d479',
        customFieldValues,
        'create',
        { transaction: TX },
      );
    });

    it('never hands customFieldValues to the legal entity create service', async () => {
      await handler.main(buildPayload({ customFieldValues }), handlerMeta as any);

      expect(createService.main.mock.calls[0][0]).not.toHaveProperty('customFieldValues');
    });

    it('rolls the transaction back when the values are rejected', async () => {
      customFieldValueService.save.mockRejectedValue(new Error('required value missing'));

      await expect(
        handler.main(buildPayload({ customFieldValues }), handlerMeta as any),
      ).rejects.toThrow('required value missing');
    });
  });
});
