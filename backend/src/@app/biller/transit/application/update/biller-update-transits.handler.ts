/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerTransit, BillerUpdateTransitsInput } from '@api/graphql';
import { BillerGetTransitsService } from '@app/biller/transit/application/get/biller-get-transits.service';
import { BillerUpdateTransitsService } from '@app/biller/transit/application/update/biller-update-transits.service';
import { BillerTransitFieldSchema } from '@app/biller/transit/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateTransitsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BillerUpdateTransitsService,
    private readonly getService: BillerGetTransitsService,
  ) {}

  @EmitEvent('biller.transit.updated')
  @ApplySchema({ schema: BillerTransitFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateTransitsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerTransit[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
