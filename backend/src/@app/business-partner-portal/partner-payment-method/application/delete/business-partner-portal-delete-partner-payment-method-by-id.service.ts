/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { BusinessPartnerPortalDrizzlePartnerPaymentMethodRepository } from '@app/business-partner-portal/partner-payment-method/infrastructure/drizzle/business-partner-portal-drizzle-partner-payment-method.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeletePartnerPaymentMethodByIdService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePartnerPaymentMethodRepository,
  ) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const partnerPaymentMethod = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!partnerPaymentMethod)
      throw new NotFoundException('BusinessPartnerPortalPartnerPaymentMethod not found');

    await this.repository.deleteById(id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
