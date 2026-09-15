/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerCreateRemittanceInput } from '@api/graphql';
import { BillerCreateRemittancesService } from '@app/biller/remittance/application/create/biller-create-remittances.service';
import { BillerRemittanceFieldSchema } from '@app/biller/remittance/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateRemittancesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateRemittancesService,
  ) {}

  @EmitEvent('biller.remittance.created', { returnInputPayload: true })
  @ApplySchema({ schema: BillerRemittanceFieldSchema, operation: 'create' })
  async main(payload: BillerCreateRemittanceInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
