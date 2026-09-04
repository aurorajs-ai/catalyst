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

// The repository's `delete()` compiles ONLY the `where` clause (`compileWhereSql`
// never reads `limit`/`offset`, and ignores `aggregation` entirely — see
// `executeDelete`/`compileWhereSql` in `@aurorajs.dev/core-back`), so neither a
// bounded nor a grouped delete is expressible here: every row matching `where`
// gets removed regardless of what the caller passed.
//
// `constraint` is exactly as client-supplied as `queryStatement`: the resolver
// forwards `@Args('constraint')` and the controller `@Body('constraint')` with
// no sanitising layer, and `DrizzleCriteria.mergeQueryConstraintStatement`
// deep-merges both into one statement — `constraint: { limit: 1 }` reaches the
// delete exactly like `queryStatement: { limit: 1 }` would.
//
// `aggregation` forces the core-builder fallback (`DrizzleCriteria.translate`),
// whose `buildAggregationSelection` replaces the selected columns with only the
// grouped/aggregate fields. The device-reference guard below reads `tariffs`
// from the READ side (`getService`, unaffected by this handler's own guard) and
// maps it to ids (`tariffs.map((tariff) => tariff.id)`) — with `aggregation`
// present those rows carry no real `id`, so the probe degenerates to
// `tariffId: { in: [undefined, ...] } }` while the delete (which ignores
// `aggregation` just like it ignores `limit`/`offset`) still removes every row
// matching `where`. Reject all three keys on BOTH arguments instead of
// silently under-guarding the batch.
const BULK_DELETE_UNSUPPORTED_KEYS = ['limit', 'offset', 'aggregation'] as const;

function assertNoBulkDeleteBypassKey(
  argName: 'queryStatement' | 'constraint',
  statement: QueryStatement | undefined,
): void {
  for (const key of BULK_DELETE_UNSUPPORTED_KEYS) {
    if (statement?.[key] !== undefined) {
      throw new BadRequestException(
        `Bulk tariff deletion does not support "${argName}.${key}": the repository always deletes every row matching "where", ignoring ${key}`,
      );
    }
  }
}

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
    assertNoBulkDeleteBypassKey('queryStatement', queryStatement);
    assertNoBulkDeleteBypassKey('constraint', constraint);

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
