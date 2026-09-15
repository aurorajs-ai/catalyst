/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerCreateTariffInput, BillerTariff } from '@api/graphql';
import { BillerCreateTariffService } from '@app/biller/tariff/application/create/biller-create-tariff.service';
import { BillerFindTariffByIdService } from '@app/biller/tariff/application/find/biller-find-tariff-by-id.service';
import { BillerTariffFieldSchema } from '@app/biller/tariff/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateTariffHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateTariffService,
    private readonly findByIdService: BillerFindTariffByIdService,
  ) {}

  @EmitEvent('biller.tariff.created')
  @ApplySchema({ schema: BillerTariffFieldSchema, operation: 'create' })
  async main(payload: BillerCreateTariffInput, handlerMeta?: HandlerMeta): Promise<BillerTariff> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
