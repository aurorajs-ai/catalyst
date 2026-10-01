// A purchase invoice header may only reference an OUTGOING payment method. On update the
// guard runs only when the payload carries paymentMethodId. These specs use the REAL guard
// service (only the payment-method lookup is faked), so removing the guard call from the
// handler makes them fail.
import { BusinessPartnerPortalPaymentMethodDirectionEnum } from '@api/graphql.js';
import { BusinessPartnerPortalFindPaymentMethodByIdService } from '@app/business-partner-portal/payment-method/index.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService } from '@app/business-partner-portal/purchase-invoice-header/shared/index.js';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler } from './business-partner-portal-update-purchase-invoice-header-by-id.handler.js';

describe('BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler — outgoing payment method', () => {
  let handler: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler;

  const updateByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const findPaymentMethodByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() }; // MANDATORY — @EmitEvent reads this.eventEmitter

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
  const id = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
  const paymentMethodId = 'f47ac10b-58cc-4372-a567-0e02b2c3d480';
  const persisted = { id, invoiceNumber: 'PINV-2026-0001', paymentMethodId: null, notes: null };

  beforeEach(async () => {
    vi.clearAllMocks();
    findByIdService.main.mockResolvedValue(persisted);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler,
        BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService,
        { provide: EventEmitter2, useValue: eventEmitter },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
          useValue: updateByIdService,
        },
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findByIdService,
        },
        {
          provide: BusinessPartnerPortalFindPaymentMethodByIdService,
          useValue: findPaymentMethodByIdService,
        },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler);
  });

  it('updates when the payment method is OUTGOING', async () => {
    findPaymentMethodByIdService.main.mockResolvedValue({
      id: paymentMethodId,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.OUTGOING,
    });

    await handler.main({ id, paymentMethodId } as any, undefined, handlerMeta as any);

    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id, paymentMethodId }),
      undefined,
      handlerMeta,
    );
  });

  it('rejects an INCOMING payment method with 400 — update service NOT called', async () => {
    findPaymentMethodByIdService.main.mockResolvedValue({
      id: paymentMethodId,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.INCOMING,
    });

    await expect(
      handler.main({ id, paymentMethodId } as any, undefined, handlerMeta as any),
    ).rejects.toThrow(BadRequestException);
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('rejects an unknown payment method id — update service NOT called', async () => {
    findPaymentMethodByIdService.main.mockResolvedValue(null);

    await expect(
      handler.main({ id, paymentMethodId } as any, undefined, handlerMeta as any),
    ).rejects.toThrow(NotFoundException);
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('accepts an explicit null paymentMethodId without querying the catalog', async () => {
    await handler.main({ id, paymentMethodId: null } as any, undefined, handlerMeta as any);

    expect(findPaymentMethodByIdService.main).not.toHaveBeenCalled();
    expect(updateByIdService.main).toHaveBeenCalled();
  });

  it('does not query the payment method when the payload carries no paymentMethodId', async () => {
    await handler.main({ id, notes: 'checked' } as any, undefined, handlerMeta as any);

    expect(findPaymentMethodByIdService.main).not.toHaveBeenCalled();
    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id, notes: 'checked' }),
      undefined,
      handlerMeta,
    );
  });

  describe('edition lock by state category', () => {
    // Simulates the repository: the state and its category come back ONLY when the handler asks
    // for them through `relations`, so a handler that forgets the relation sees an invoice with no
    // state and the guard never fires.
    const withCategory = (code: string) =>
      findByIdService.main.mockImplementation(
        async (_id: string, constraint?: { relations?: Record<string, any> }) =>
          constraint?.relations?.state?.relations?.category
            ? { ...persisted, state: { category: { code } } }
            : persisted,
      );

    it.each(['SENT', 'ARCHIVED'])(
      'rejects the edition of an invoice in the %s category — update service NOT called',
      async (code) => {
        withCategory(code);

        await expect(
          handler.main({ id, notes: 'late edit' } as any, undefined, handlerMeta as any),
        ).rejects.toThrow(ConflictException);
        expect(updateByIdService.main).not.toHaveBeenCalled();
      },
    );

    it.each(['ENTRY', 'REVIEW', 'WAITING', 'READY_TO_SEND', 'ERROR'])(
      'accepts the edition of an invoice in the %s category',
      async (code) => {
        withCategory(code);

        await handler.main({ id, notes: 'checked' } as any, undefined, handlerMeta as any);

        expect(updateByIdService.main).toHaveBeenCalledWith(
          expect.objectContaining({ id, notes: 'checked' }),
          undefined,
          handlerMeta,
        );
      },
    );

    it('keeps the caller constraint on the update and the final read, whatever it asks for', async () => {
      withCategory('ENTRY');
      const constraint = { relations: { businessPartner: true } };

      await handler.main({ id, notes: 'checked' } as any, constraint as any, handlerMeta as any);

      expect(updateByIdService.main).toHaveBeenCalledWith(
        expect.anything(),
        constraint,
        handlerMeta,
      );
      expect(findByIdService.main).toHaveBeenLastCalledWith(id, constraint, handlerMeta);
    });
  });
});
