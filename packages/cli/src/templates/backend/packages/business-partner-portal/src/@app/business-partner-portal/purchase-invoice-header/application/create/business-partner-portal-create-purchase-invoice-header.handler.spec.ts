// A purchase invoice header may only reference an OUTGOING payment method. The guard runs
// before persistence; these specs use the REAL guard service (only the payment-method lookup
// is faked), so removing the guard call from the handler makes them fail.
// A new invoice also enters the state machine at its initial state, inside one transaction.
import { BusinessPartnerPortalPaymentMethodDirectionEnum } from '@api/graphql.js';
import { BusinessPartnerPortalFindPaymentMethodByIdService } from '@app/business-partner-portal/payment-method/index.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceHeaderService } from '@app/business-partner-portal/purchase-invoice-header/application/create/business-partner-portal-create-purchase-invoice-header.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService } from '@app/business-partner-portal/purchase-invoice-header/shared/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { AUTOMATION_STATE_MACHINE_TRANSITIONER } from '@bridges/automation/state-machine/index.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueService } from '../custom-field-value/business-partner-portal-purchase-invoice-header-custom-field-value.service.js';

import { BusinessPartnerPortalCreatePurchaseInvoiceHeaderHandler } from './business-partner-portal-create-purchase-invoice-header.handler.js';

describe('BusinessPartnerPortalCreatePurchaseInvoiceHeaderHandler', () => {
  let handler: BusinessPartnerPortalCreatePurchaseInvoiceHeaderHandler;

  const createService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const findPaymentMethodByIdService = { main: vi.fn() };
  const customFieldValueService = { save: vi.fn() };
  const eventEmitter = { emit: vi.fn() }; // MANDATORY — @EmitEvent reads this.eventEmitter
  const INITIAL_STATE_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d490';
  const tx = { marker: 'HANDLER_TX' };
  const transitioner = { enter: vi.fn(), transition: vi.fn() };
  const db = {
    transaction: vi.fn(async (callback: (t: unknown) => Promise<unknown>) => callback(tx)),
  };

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
  const paymentMethodId = 'f47ac10b-58cc-4372-a567-0e02b2c3d480';

  const makePayload = (overrides: Record<string, unknown> = {}) => ({
    id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    businessPartnerId: 'f47ac10b-58cc-4372-a567-0e02b2c3d481',
    invoiceDate: '2026-09-01',
    subtotal: 0,
    taxAmount: 0,
    discountAmount: 0,
    totalAmount: 0,
    paidAmount: 0,
    currencyCode: 'EUR',
    ...overrides,
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    transitioner.enter.mockResolvedValue({ id: INITIAL_STATE_ID, code: 'RECEIVED' });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalCreatePurchaseInvoiceHeaderHandler,
        BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: AUTOMATION_STATE_MACHINE_TRANSITIONER, useValue: transitioner },
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoiceHeaderService,
          useValue: createService,
        },
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findByIdService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueService,
          useValue: customFieldValueService,
        },
        {
          provide: BusinessPartnerPortalFindPaymentMethodByIdService,
          useValue: findPaymentMethodByIdService,
        },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalCreatePurchaseInvoiceHeaderHandler);
  });

  it('persists the invoice when the payment method is OUTGOING', async () => {
    findPaymentMethodByIdService.main.mockResolvedValue({
      id: paymentMethodId,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.OUTGOING,
    });
    const payload = makePayload({ paymentMethodId });
    findByIdService.main.mockResolvedValue(payload);

    await handler.main(payload as any, handlerMeta as any);

    expect(createService.main).toHaveBeenCalledWith(
      { ...payload, stateId: INITIAL_STATE_ID },
      expect.anything(),
    );
  });

  it('rejects an INCOMING payment method with 400 — create service NOT called', async () => {
    findPaymentMethodByIdService.main.mockResolvedValue({
      id: paymentMethodId,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.INCOMING,
    });

    await expect(
      handler.main(makePayload({ paymentMethodId }) as any, handlerMeta as any),
    ).rejects.toThrow(BadRequestException);
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('rejects an unknown payment method id — create service NOT called', async () => {
    findPaymentMethodByIdService.main.mockResolvedValue(null);

    await expect(
      handler.main(makePayload({ paymentMethodId }) as any, handlerMeta as any),
    ).rejects.toThrow(NotFoundException);
    expect(createService.main).not.toHaveBeenCalled();
  });

  it.each([
    ['null', { paymentMethodId: null }],
    ['absent', {}],
  ])('persists without querying the catalog when paymentMethodId is %s', async (_label, extra) => {
    const payload = makePayload(extra);
    findByIdService.main.mockResolvedValue(payload);

    await handler.main(payload as any, handlerMeta as any);

    expect(findPaymentMethodByIdService.main).not.toHaveBeenCalled();
    expect(createService.main).toHaveBeenCalledWith(
      { ...payload, stateId: INITIAL_STATE_ID },
      expect.anything(),
    );
  });

  describe('state machine entry', () => {
    it('enters the machine and persists the returned initial state id, in the same transaction', async () => {
      const payload = makePayload();
      findByIdService.main.mockResolvedValue(payload);

      const currentAccount = { id: 'account-1' };

      await handler.main(payload as any, { ...handlerMeta, currentAccount } as any);

      const [entityType, field, itemId, account, options] = transitioner.enter.mock.calls[0];
      expect(entityType).toBe('BusinessPartnerPortalPurchaseInvoiceHeader');
      expect(field).toBe('stateId');
      expect(itemId).toBe(payload.id);
      expect(account).toBe(currentAccount);
      expect(options.transaction).toBe(tx);

      const [persisted, persistMeta] = createService.main.mock.calls[0];
      expect(persisted.stateId).toBe(INITIAL_STATE_ID);
      expect(persistMeta.repositoryOptions.transaction).toBe(tx);
      expect(transitioner.enter.mock.invocationCallOrder[0]).toBeLessThan(
        createService.main.mock.invocationCallOrder[0],
      );
    });

    it('persists nothing when the machine rejects the entry', async () => {
      transitioner.enter.mockRejectedValue(new Error('no machine registered'));

      await expect(handler.main(makePayload() as any, handlerMeta as any)).rejects.toThrow(
        'no machine registered',
      );
      expect(createService.main).not.toHaveBeenCalled();
    });

    it('does not enter the machine when the payment method guard rejects', async () => {
      findPaymentMethodByIdService.main.mockResolvedValue({
        id: paymentMethodId,
        direction: BusinessPartnerPortalPaymentMethodDirectionEnum.INCOMING,
      });

      await expect(
        handler.main(makePayload({ paymentMethodId }) as any, handlerMeta as any),
      ).rejects.toThrow(BadRequestException);
      expect(transitioner.enter).not.toHaveBeenCalled();
    });
  });

  describe('custom field values', () => {
    const customFieldValues = [
      { definitionId: 'f47ac10b-58cc-4372-a567-0e02b2c3d4a0', value: 'L-1' },
    ];

    it('persists them with the invoice, in the same transaction and after the row, and keeps them out of the row payload', async () => {
      const payload = makePayload();
      findByIdService.main.mockResolvedValue(payload);

      await handler.main({ ...payload, customFieldValues } as any, handlerMeta as any);

      const [persisted] = createService.main.mock.calls[0];
      expect(persisted).not.toHaveProperty('customFieldValues');
      expect(customFieldValueService.save).toHaveBeenCalledWith(
        payload.id,
        customFieldValues,
        'create',
        { transaction: tx },
      );
      expect(createService.main.mock.invocationCallOrder[0]).toBeLessThan(
        customFieldValueService.save.mock.invocationCallOrder[0],
      );
    });

    it('rejects the whole create when a value is rejected', async () => {
      customFieldValueService.save.mockRejectedValue(new BadRequestException('bad value'));

      await expect(
        handler.main(makePayload({ customFieldValues }) as any, handlerMeta as any),
      ).rejects.toThrow('bad value');
    });
  });
});
