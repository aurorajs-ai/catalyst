/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerTransit } from '@api/graphql';
import { BillerFindTransitByIdService } from '@app/biller/transit/application/find/biller-find-transit-by-id.service';
import { BillerTransitFieldSchema } from '@app/biller/transit/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindTransitByIdHandler {
  constructor(private readonly findByIdService: BillerFindTransitByIdService) {}

  @Format(BillerTransitFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerTransit> {
    const transit = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!transit) {
      throw new NotFoundException(`BillerTransit with id: ${id}, not found`);
    }

    return transit;
  }
}
