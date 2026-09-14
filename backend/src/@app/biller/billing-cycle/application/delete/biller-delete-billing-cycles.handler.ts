/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerBillingCycle } from '@api/graphql';
import { BillerDeleteBillingCyclesService } from '@app/biller/billing-cycle/application/delete/biller-delete-billing-cycles.service';
import { BillerGetBillingCyclesService } from '@app/biller/billing-cycle/application/get/biller-get-billing-cycles.service';
import { BillerBillingCycleFieldSchema } from '@app/biller/billing-cycle/domain';
// Deep leaf imports (NOT the aggregate barrels): cross-aggregate barrel imports between
// handlers close a circular require, leaving the class undefined at decoration time.
import { BillerGetCustomersService } from '@app/biller/customer/application/get/biller-get-customers.service';
import { BillerGetBillingRunsService } from '@app/biller/billing-run/application/get/biller-get-billing-runs.service';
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
// grouped/aggregate fields. The reference guards below read the matched cycles
// from the READ side (`getService`, unaffected by this handler's own guard) and
// map them to ids (`billingCycles.map((billingCycle) => billingCycle.id)`) —
// with `aggregation` present those rows carry no real `id`, so both probes
// degenerate to `billingCycleId: { in: [undefined, ...] } }` while the delete
// (which ignores `aggregation` just like it ignores `limit`/`offset`) still
// removes every row matching `where`. Reject all three keys on BOTH arguments
// instead of silently under-guarding the batch.
const BULK_DELETE_UNSUPPORTED_KEYS = ['limit', 'offset', 'aggregation'] as const;

function assertNoBulkDeleteBypassKey(
  argName: 'queryStatement' | 'constraint',
  statement: QueryStatement | undefined,
): void {
  for (const key of BULK_DELETE_UNSUPPORTED_KEYS) {
    if (statement?.[key] !== undefined) {
      throw new BadRequestException(
        `Bulk billing cycle deletion does not support "${argName}.${key}": the repository always deletes every row matching "where", ignoring ${key}`,
      );
    }
  }
}

@Injectable()
export class BillerDeleteBillingCyclesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BillerDeleteBillingCyclesService,
    private readonly getService: BillerGetBillingCyclesService,
    private readonly getCustomersService: BillerGetCustomersService,
    private readonly getBillingRunsService: BillerGetBillingRunsService,
  ) {}

  @EmitEvent('biller.billingCycle.deleted')
  @Format(BillerBillingCycleFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingCycle[]> {
    assertNoBulkDeleteBypassKey('queryStatement', queryStatement);
    assertNoBulkDeleteBypassKey('constraint', constraint);

    const billingCycles = await this.getService.main(queryStatement, constraint, handlerMeta);

    if (billingCycles.length > 0) {
      const ids = billingCycles.map((billingCycle) => billingCycle.id);

      // Same invariant as the by-id delete: no relationship in this bounded context reaches
      // Postgres as a foreign key, so a batch delete must refuse the whole batch if any
      // matched cycle is still referenced by a customer or a billing run.
      const [referencingCustomers, referencingBillingRuns] = await Promise.all([
        this.getCustomersService.main({ where: { billingCycleId: { in: ids } } }),
        this.getBillingRunsService.main({ where: { billingCycleId: { in: ids } } }),
      ]);

      if (referencingCustomers.length > 0 || referencingBillingRuns.length > 0) {
        throw new ConflictException(
          `${referencingCustomers.length} customer(s) and ${referencingBillingRuns.length} billing run(s) still reference at least one of the ${billingCycles.length} billing cycle(s) matched for deletion`,
        );
      }
    }

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return billingCycles;
  }
}
