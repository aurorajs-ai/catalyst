/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerRemittance, BillerUpdateRemittancesInput } from '@api/graphql';
import { BillerGetRemittancesService } from '@app/biller/remittance/application/get/biller-get-remittances.service';
import { BillerUpdateRemittancesService } from '@app/biller/remittance/application/update/biller-update-remittances.service';
import { BillerRemittanceFieldSchema } from '@app/biller/remittance/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateRemittancesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BillerUpdateRemittancesService,
    private readonly getService: BillerGetRemittancesService,
  ) {}

  @EmitEvent('biller.remittance.updated')
  @ApplySchema({ schema: BillerRemittanceFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateRemittancesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerRemittance[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
