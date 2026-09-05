/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRun } from '@api/graphql';
import { BillerFindBillingRunByIdService } from '@app/biller/billing-run/application/find/biller-find-billing-run-by-id.service';
import { BillerBillingRunFieldSchema } from '@app/biller/billing-run/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindBillingRunByIdHandler {
  constructor(private readonly findByIdService: BillerFindBillingRunByIdService) {}

  @Format(BillerBillingRunFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRun> {
    const billingRun = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!billingRun) {
      throw new NotFoundException(`BillerBillingRun with id: ${id}, not found`);
    }

    return billingRun;
  }
}
