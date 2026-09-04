/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerTariff } from '@api/graphql';
import { BillerDeleteTariffByIdService } from '@app/biller/tariff/application/delete/biller-delete-tariff-by-id.service';
import { BillerFindTariffByIdService } from '@app/biller/tariff/application/find/biller-find-tariff-by-id.service';
import { BillerTariffFieldSchema } from '@app/biller/tariff/domain';
// Deep leaf import (NOT the aggregate barrel): cross-aggregate barrel imports between
// handlers close a circular require, leaving the class undefined at decoration time.
import { BillerGetDevicesService } from '@app/biller/device/application/get/biller-get-devices.service';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteTariffByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BillerDeleteTariffByIdService,
    private readonly findByIdService: BillerFindTariffByIdService,
    private readonly getDevicesService: BillerGetDevicesService,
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

    // device.tariffId is a mandatory FK with no database constraint (avoidConstraint: true),
    // so a hard delete here would leave referencing devices pointing at a row that no longer
    // exists — exactly the state "every device bills against exactly one tariff" forbids.
    const referencingDevices = await this.getDevicesService.main({
      where: { tariffId: { eq: id } },
    });

    if (referencingDevices.length > 0) {
      throw new ConflictException(
        `BillerTariff with id: ${id}, cannot be deleted because ${referencingDevices.length} device(s) still reference it`,
      );
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return tariff;
  }
}
