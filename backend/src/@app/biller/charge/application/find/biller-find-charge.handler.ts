/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerCharge } from '@api/graphql';
import { BillerFindChargeService } from '@app/biller/charge/application/find/biller-find-charge.service';
import { BillerChargeFieldSchema } from '@app/biller/charge/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindChargeHandler {
  constructor(private readonly findService: BillerFindChargeService) {}

  @Format(BillerChargeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerCharge> {
    const charge = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!charge) {
      throw new NotFoundException(`BillerCharge not found`);
    }

    return charge;
  }
}
