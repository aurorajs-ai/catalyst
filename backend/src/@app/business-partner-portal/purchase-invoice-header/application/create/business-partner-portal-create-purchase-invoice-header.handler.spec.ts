// A purchase invoice header may only reference an OUTGOING payment method. The guard runs
// before persistence; these specs use the REAL guard service (only the payment-method lookup
// is faked), so removing the guard call from the handler makes them fail.
import {
  BusinessPartnerPortalPaymentMethodDirectionEnum,
  BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPaymentMethodByIdService } from '@app/business-partner-portal/payment-method/index.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceHeaderService } from '@app/business-partner-portal/purchase-invoice-header/application/create/business-partner-portal-create-purchase-invoice-header.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService } from '@app/business-partner-portal/purchase-invoice-header/shared/index.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import { BusinessPartnerPortalCreatePurchaseInvoiceHeaderHandler } from './business-partner-portal-create-purchase-invoice-header.handler.js';

describe('BusinessPartnerPortalCreatePurchaseInvoiceHeaderHandler — outgoing payment method', () => {
  let handler: BusinessPartnerPortalCreatePurchaseInvoiceHeaderHandler;

  const createService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const findPaymentMethodByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() }; // MANDATORY — @EmitEvent reads this.eventEmitter

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
  const paymentMethodId = 'f47ac10b-58cc-4372-a567-0e02b2c3d480';

  const makePayload = (overrides: Record<string, unknown> = {}) => ({
    id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    invoiceNumber: 'PINV-2026-0001',
    businessPartnerId: 'f47ac10b-58cc-4372-a567-0e02b2c3d481',
    invoiceDate: '2026-09-01',
    status: BusinessPartnerPortalPurchaseInvoiceHeaderStatusEnum.DRAFT,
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

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalCreatePurchaseInvoiceHeaderHandler,
        BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService,
        { provide: EventEmitter2, useValue: eventEmitter },
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoiceHeaderService,
          useValue: createService,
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

    expect(createService.main).toHaveBeenCalledWith(payload, handlerMeta);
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
    expect(createService.main).toHaveBeenCalledWith(payload, handlerMeta);
  });
});
