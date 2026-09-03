/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerTransit } from '@api/graphql';
import { BillerFindTransitService } from '@app/biller/transit/application/find/biller-find-transit.service';
import { BillerTransitFieldSchema } from '@app/biller/transit/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindTransitHandler {
  constructor(private readonly findService: BillerFindTransitService) {}

  @Format(BillerTransitFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerTransit> {
    const transit = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!transit) {
      throw new NotFoundException(`BillerTransit not found`);
    }

    return transit;
  }
}
