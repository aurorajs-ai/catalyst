import { BusinessPartnerPortalPaymentMethodDirectionEnum } from '@api/graphql.js';
import { BusinessPartnerPortalFindPaymentMethodByIdService } from '@app/business-partner-portal/payment-method/index.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService {
  constructor(
    private readonly findPaymentMethodByIdService: BusinessPartnerPortalFindPaymentMethodByIdService,
  ) {}

  /**
   * A purchase invoice is paid to the supplier, so it may only reference an OUTGOING payment
   * method. The relation has no FK constraint and the form filter is only UX, so this is the
   * enforcement point for every API client.
   *
   * - No-op when `paymentMethodId` is null/absent (the label alone is valid).
   * - An id that matches no payment method is rejected with NotFoundException instead of
   *   being stored as a dangling reference.
   * - An INCOMING method is rejected with a translated BadRequestException.
   */
  async assertPaymentMethodIsOutgoing(
    paymentMethodId: string | null | undefined,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    if (!paymentMethodId) return;

    const paymentMethod = await this.findPaymentMethodByIdService.main(
      paymentMethodId,
      undefined,
      handlerMeta,
    );

    if (!paymentMethod) {
      throw new NotFoundException(
        `BusinessPartnerPortalPaymentMethod with id: ${paymentMethodId}, not found`,
      );
    }

    if (paymentMethod.direction !== BusinessPartnerPortalPaymentMethodDirectionEnum.OUTGOING) {
      // Without `statusCode` in the body the Apollo driver drops it to a 500 and loses `translation`.
      throw new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        message: `BusinessPartnerPortalPaymentMethod with id: ${paymentMethodId} is not OUTGOING; a purchase invoice can only use a payment method that pays suppliers`,
        translation: 'business-partner-portal.error.purchaseInvoicePaymentMethodMustBeOutgoing',
      });
    }
  }
}
