/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerCreateTransitInput, BillerTransit } from '@api/graphql';
import { BillerCreateTransitService } from '@app/biller/transit/application/create/biller-create-transit.service';
import { BillerFindTransitByIdService } from '@app/biller/transit/application/find/biller-find-transit-by-id.service';
import { BillerTransitFieldSchema } from '@app/biller/transit/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateTransitHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateTransitService,
    private readonly findByIdService: BillerFindTransitByIdService,
  ) {}

  @EmitEvent('biller.transit.created')
  @ApplySchema({ schema: BillerTransitFieldSchema, operation: 'create' })
  async main(payload: BillerCreateTransitInput, handlerMeta?: HandlerMeta): Promise<BillerTransit> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
