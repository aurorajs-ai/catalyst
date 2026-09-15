/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerCreateChargeInput } from '@api/graphql';
import { BillerCreateChargesService } from '@app/biller/charge/application/create/biller-create-charges.service';
import { BillerChargeFieldSchema } from '@app/biller/charge/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateChargesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateChargesService,
  ) {}

  @EmitEvent('biller.charge.created', { returnInputPayload: true })
  @ApplySchema({ schema: BillerChargeFieldSchema, operation: 'create' })
  async main(payload: BillerCreateChargeInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
