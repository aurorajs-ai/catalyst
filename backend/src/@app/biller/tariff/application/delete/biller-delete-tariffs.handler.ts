/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerTariff } from '@api/graphql';
import { BillerDeleteTariffsService } from '@app/biller/tariff/application/delete/biller-delete-tariffs.service';
import { BillerGetTariffsService } from '@app/biller/tariff/application/get/biller-get-tariffs.service';
import { BillerTariffFieldSchema } from '@app/biller/tariff/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteTariffsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BillerDeleteTariffsService,
    private readonly getService: BillerGetTariffsService,
  ) {}

  @EmitEvent('biller.tariff.deleted')
  @Format(BillerTariffFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerTariff[]> {
    const tariffs = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return tariffs;
  }
}
