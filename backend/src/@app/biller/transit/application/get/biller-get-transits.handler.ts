/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerTransit } from '@api/graphql';
import { BillerGetTransitsService } from '@app/biller/transit/application/get/biller-get-transits.service';
import { BillerTransitFieldSchema } from '@app/biller/transit/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerGetTransitsHandler {
  constructor(private readonly getService: BillerGetTransitsService) {}

  @Format(BillerTransitFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerTransit[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
