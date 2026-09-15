/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerCreateRemittanceInput, BillerRemittance } from '@api/graphql';
import { BillerCreateRemittanceService } from '@app/biller/remittance/application/create/biller-create-remittance.service';
import { BillerFindRemittanceByIdService } from '@app/biller/remittance/application/find/biller-find-remittance-by-id.service';
import { BillerRemittanceFieldSchema } from '@app/biller/remittance/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateRemittanceHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateRemittanceService,
    private readonly findByIdService: BillerFindRemittanceByIdService,
  ) {}

  @EmitEvent('biller.remittance.created')
  @ApplySchema({ schema: BillerRemittanceFieldSchema, operation: 'create' })
  async main(
    payload: BillerCreateRemittanceInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerRemittance> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
