/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerCharge, BillerCreateChargeInput } from '@api/graphql';
import { BillerCreateChargeService } from '@app/biller/charge/application/create/biller-create-charge.service';
import { BillerFindChargeByIdService } from '@app/biller/charge/application/find/biller-find-charge-by-id.service';
import { BillerChargeFieldSchema } from '@app/biller/charge/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateChargeHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateChargeService,
    private readonly findByIdService: BillerFindChargeByIdService,
  ) {}

  @EmitEvent('biller.charge.created')
  @ApplySchema({ schema: BillerChargeFieldSchema, operation: 'create' })
  async main(payload: BillerCreateChargeInput, handlerMeta?: HandlerMeta): Promise<BillerCharge> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
