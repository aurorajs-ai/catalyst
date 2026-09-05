/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerBillingRunError } from '@api/graphql';
import { BillerFindBillingRunErrorByIdService } from '@app/biller/billing-run-error/application/find/biller-find-billing-run-error-by-id.service';
import { BillerBillingRunErrorFieldSchema } from '@app/biller/billing-run-error/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindBillingRunErrorByIdHandler {
  constructor(private readonly findByIdService: BillerFindBillingRunErrorByIdService) {}

  @Format(BillerBillingRunErrorFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRunError> {
    const billingRunError = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!billingRunError) {
      throw new NotFoundException(`BillerBillingRunError with id: ${id}, not found`);
    }

    return billingRunError;
  }
}
