/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import { BusinessPartnerPortalDrizzlePaymentMethodRepository } from '@app/business-partner-portal/payment-method/infrastructure/drizzle/business-partner-portal-drizzle-payment-method.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeletePaymentMethodByIdService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzlePaymentMethodRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const paymentMethod = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!paymentMethod) throw new NotFoundException('BusinessPartnerPortalPaymentMethod not found');

    await this.repository.deleteById(id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
