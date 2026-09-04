/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerCharge } from '@api/graphql';
import { BillerDeleteChargesService } from '@app/biller/charge/application/delete/biller-delete-charges.service';
import { BillerGetChargesService } from '@app/biller/charge/application/get/biller-get-charges.service';
import { BillerChargeFieldSchema } from '@app/biller/charge/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteChargesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BillerDeleteChargesService,
    private readonly getService: BillerGetChargesService,
  ) {}

  @EmitEvent('biller.charge.deleted')
  @Format(BillerChargeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerCharge[]> {
    const charges = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return charges;
  }
}
