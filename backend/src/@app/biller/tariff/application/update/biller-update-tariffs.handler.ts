/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerTariff, BillerUpdateTariffsInput } from '@api/graphql';
import { BillerGetTariffsService } from '@app/biller/tariff/application/get/biller-get-tariffs.service';
import { BillerUpdateTariffsService } from '@app/biller/tariff/application/update/biller-update-tariffs.service';
import { BillerTariffFieldSchema } from '@app/biller/tariff/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateTariffsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BillerUpdateTariffsService,
    private readonly getService: BillerGetTariffsService,
  ) {}

  @EmitEvent('biller.tariff.updated')
  @ApplySchema({ schema: BillerTariffFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateTariffsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerTariff[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
