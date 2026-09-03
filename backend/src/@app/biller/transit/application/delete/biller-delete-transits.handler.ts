/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerTransit } from '@api/graphql';
import { BillerDeleteTransitsService } from '@app/biller/transit/application/delete/biller-delete-transits.service';
import { BillerGetTransitsService } from '@app/biller/transit/application/get/biller-get-transits.service';
import { BillerTransitFieldSchema } from '@app/biller/transit/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteTransitsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BillerDeleteTransitsService,
    private readonly getService: BillerGetTransitsService,
  ) {}

  @EmitEvent('biller.transit.deleted')
  @Format(BillerTransitFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerTransit[]> {
    const transits = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return transits;
  }
}
