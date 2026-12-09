/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import { BusinessPartnerPortalDrizzlePaymentMethodRepository } from '@app/business-partner-portal/payment-method/infrastructure/drizzle/business-partner-portal-drizzle-payment-method.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeletePaymentMethodByIdService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzlePaymentMethodRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const paymentMethod = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(paymentMethod.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
