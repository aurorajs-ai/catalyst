/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerRemittance } from '@api/graphql';
import { BillerDeleteRemittancesService } from '@app/biller/remittance/application/delete/biller-delete-remittances.service';
import { BillerGetRemittancesService } from '@app/biller/remittance/application/get/biller-get-remittances.service';
import { BillerRemittanceFieldSchema } from '@app/biller/remittance/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteRemittancesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BillerDeleteRemittancesService,
    private readonly getService: BillerGetRemittancesService,
  ) {}

  @EmitEvent('biller.remittance.deleted')
  @Format(BillerRemittanceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerRemittance[]> {
    const remittances = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return remittances;
  }
}
