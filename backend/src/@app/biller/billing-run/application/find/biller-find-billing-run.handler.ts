/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRun } from '@api/graphql';
import { BillerFindBillingRunService } from '@app/biller/billing-run/application/find/biller-find-billing-run.service';
import { BillerBillingRunFieldSchema } from '@app/biller/billing-run/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindBillingRunHandler {
  constructor(private readonly findService: BillerFindBillingRunService) {}

  @Format(BillerBillingRunFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRun> {
    const billingRun = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!billingRun) {
      throw new NotFoundException(`BillerBillingRun not found`);
    }

    return billingRun;
  }
}
