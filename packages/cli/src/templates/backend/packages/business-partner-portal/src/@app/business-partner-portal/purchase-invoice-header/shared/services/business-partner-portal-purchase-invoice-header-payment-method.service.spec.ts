import { BusinessPartnerPortalPaymentMethodDirectionEnum } from '@api/graphql.js';
import { BusinessPartnerPortalFindPaymentMethodByIdService } from '@app/business-partner-portal/payment-method/index.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService } from './business-partner-portal-purchase-invoice-header-payment-method.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService', () => {
  let service: BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService;
  const findPaymentMethodByIdService = { main: vi.fn() };

  const paymentMethodId = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService,
        {
          provide: BusinessPartnerPortalFindPaymentMethodByIdService,
          useValue: findPaymentMethodByIdService,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService);
  });

  it('accepts an OUTGOING payment method', async () => {
    findPaymentMethodByIdService.main.mockResolvedValue({
      id: paymentMethodId,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.OUTGOING,
    });

    await expect(
      service.assertPaymentMethodIsOutgoing(paymentMethodId, handlerMeta as any),
    ).resolves.toBeUndefined();

    expect(findPaymentMethodByIdService.main).toHaveBeenCalledWith(
      paymentMethodId,
      undefined,
      handlerMeta,
    );
  });

  it('rejects an INCOMING payment method with a translated BadRequestException', async () => {
    findPaymentMethodByIdService.main.mockResolvedValue({
      id: paymentMethodId,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.INCOMING,
    });

    const promise = service.assertPaymentMethodIsOutgoing(paymentMethodId);

    await expect(promise).rejects.toThrow(BadRequestException);
    await expect(promise).rejects.toMatchObject({
      response: {
        statusCode: 400,
        translation: 'business-partner-portal.error.purchaseInvoicePaymentMethodMustBeOutgoing',
      },
    });
  });

  it('rejects an unknown payment method id with NotFoundException', async () => {
    findPaymentMethodByIdService.main.mockResolvedValue(null);

    await expect(service.assertPaymentMethodIsOutgoing(paymentMethodId)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('passes without querying when paymentMethodId is null or absent', async () => {
    await expect(service.assertPaymentMethodIsOutgoing(null)).resolves.toBeUndefined();
    await expect(service.assertPaymentMethodIsOutgoing(undefined)).resolves.toBeUndefined();

    expect(findPaymentMethodByIdService.main).not.toHaveBeenCalled();
  });
});
