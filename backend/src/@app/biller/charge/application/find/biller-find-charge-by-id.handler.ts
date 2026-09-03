/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerCharge } from '@api/graphql';
import { BillerFindChargeByIdService } from '@app/biller/charge/application/find/biller-find-charge-by-id.service';
import { BillerChargeFieldSchema } from '@app/biller/charge/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindChargeByIdHandler {
  constructor(private readonly findByIdService: BillerFindChargeByIdService) {}

  @Format(BillerChargeFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerCharge> {
    const charge = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!charge) {
      throw new NotFoundException(`BillerCharge with id: ${id}, not found`);
    }

    return charge;
  }
}
