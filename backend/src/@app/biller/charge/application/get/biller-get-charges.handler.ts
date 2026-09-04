/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerCharge } from '@api/graphql';
import { BillerGetChargesService } from '@app/biller/charge/application/get/biller-get-charges.service';
import { BillerChargeFieldSchema } from '@app/biller/charge/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerGetChargesHandler {
  constructor(private readonly getService: BillerGetChargesService) {}

  @Format(BillerChargeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerCharge[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
