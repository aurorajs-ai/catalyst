/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerTariff } from '@api/graphql';
import { BillerDeleteTariffsService } from '@app/biller/tariff/application/delete/biller-delete-tariffs.service';
import { BillerGetTariffsService } from '@app/biller/tariff/application/get/biller-get-tariffs.service';
import { BillerTariffFieldSchema } from '@app/biller/tariff/domain';
// Deep leaf import (NOT the aggregate barrel): cross-aggregate barrel imports between
// handlers close a circular require, leaving the class undefined at decoration time.
import { BillerGetDevicesService } from '@app/biller/device/application/get/biller-get-devices.service';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteTariffsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BillerDeleteTariffsService,
    private readonly getService: BillerGetTariffsService,
    private readonly getDevicesService: BillerGetDevicesService,
  ) {}

  @EmitEvent('biller.tariff.deleted')
  @Format(BillerTariffFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerTariff[]> {
    // The repository's `delete()` compiles ONLY the `where` clause (`compileWhereSql`
    // never reads `limit`/`offset`), so a bounded delete is not expressible here: every
    // row matching `where` gets removed regardless of what the caller passed. Accepting
    // `limit`/`offset` would let the device-reference guard above check a smaller window
    // than the delete actually touches, reopening the dangling `device.tariffId` this
    // guard exists to prevent. Reject the request instead of silently under-guarding it.
    if (queryStatement?.limit !== undefined || queryStatement?.offset !== undefined) {
      throw new BadRequestException(
        'Bulk tariff deletion does not support "limit"/"offset": the repository always deletes every row matching "where"',
      );
    }

    const tariffs = await this.getService.main(queryStatement, constraint, handlerMeta);

    if (tariffs.length > 0) {
      // Same invariant as the by-id delete: device.tariffId is a mandatory FK with no
      // database constraint, so a batch delete must refuse the whole batch if any matched
      // tariff is still referenced by a device.
      const referencingDevices = await this.getDevicesService.main({
        where: { tariffId: { in: tariffs.map((tariff) => tariff.id) } },
      });

      if (referencingDevices.length > 0) {
        throw new ConflictException(
          `${referencingDevices.length} device(s) still reference at least one of the ${tariffs.length} tariff(s) matched for deletion`,
        );
      }
    }

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return tariffs;
  }
}
