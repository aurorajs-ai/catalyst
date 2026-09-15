/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerCreateTariffInput } from '@api/graphql';
import { BillerCreateTariffsService } from '@app/biller/tariff/application/create/biller-create-tariffs.service';
import { BillerTariffFieldSchema } from '@app/biller/tariff/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateTariffsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateTariffsService,
  ) {}

  @EmitEvent('biller.tariff.created', { returnInputPayload: true })
  @ApplySchema({ schema: BillerTariffFieldSchema, operation: 'create' })
  async main(payload: BillerCreateTariffInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
