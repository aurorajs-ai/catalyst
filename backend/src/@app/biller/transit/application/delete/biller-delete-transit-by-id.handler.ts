/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerTransit } from '@api/graphql';
import { BillerDeleteTransitByIdService } from '@app/biller/transit/application/delete/biller-delete-transit-by-id.service';
import { BillerFindTransitByIdService } from '@app/biller/transit/application/find/biller-find-transit-by-id.service';
import { BillerTransitFieldSchema } from '@app/biller/transit/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteTransitByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BillerDeleteTransitByIdService,
    private readonly findByIdService: BillerFindTransitByIdService,
  ) {}

  @EmitEvent('biller.transit.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return transit;
  }
}
