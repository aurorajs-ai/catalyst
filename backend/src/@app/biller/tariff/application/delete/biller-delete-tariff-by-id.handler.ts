/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerTariff } from '@api/graphql';
import { BillerDeleteTariffByIdService } from '@app/biller/tariff/application/delete/biller-delete-tariff-by-id.service';
import { BillerFindTariffByIdService } from '@app/biller/tariff/application/find/biller-find-tariff-by-id.service';
import { BillerTariffFieldSchema } from '@app/biller/tariff/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteTariffByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BillerDeleteTariffByIdService,
    private readonly findByIdService: BillerFindTariffByIdService,
  ) {}

  @EmitEvent('biller.tariff.deleted')
  @Format(BillerTariffFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerTariff> {
    const tariff = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!tariff) {
      throw new NotFoundException(`BillerTariff with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return tariff;
  }
}
