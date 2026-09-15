/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerCreateTransitInput } from '@api/graphql';
import { BillerCreateTransitsService } from '@app/biller/transit/application/create/biller-create-transits.service';
import { BillerTransitFieldSchema } from '@app/biller/transit/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateTransitsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateTransitsService,
  ) {}

  @EmitEvent('biller.transit.created', { returnInputPayload: true })
  @ApplySchema({ schema: BillerTransitFieldSchema, operation: 'create' })
  async main(payload: BillerCreateTransitInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
