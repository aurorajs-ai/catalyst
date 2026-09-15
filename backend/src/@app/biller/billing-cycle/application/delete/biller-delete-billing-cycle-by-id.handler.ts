/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerBillingCycle } from '@api/graphql';
import { BillerDeleteBillingCycleByIdService } from '@app/biller/billing-cycle/application/delete/biller-delete-billing-cycle-by-id.service';
import { BillerFindBillingCycleByIdService } from '@app/biller/billing-cycle/application/find/biller-find-billing-cycle-by-id.service';
import { BillerBillingCycleFieldSchema } from '@app/biller/billing-cycle/domain';
// Deep leaf imports (NOT the aggregate barrels): cross-aggregate barrel imports between
// handlers close a circular require, leaving the class undefined at decoration time.
import { BillerGetBillingRunsService } from '@app/biller/billing-run/application/get/biller-get-billing-runs.service';
import { BillerGetCustomersService } from '@app/biller/customer/application/get/biller-get-customers.service';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteBillingCycleByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BillerDeleteBillingCycleByIdService,
    private readonly findByIdService: BillerFindBillingCycleByIdService,
    private readonly getCustomersService: BillerGetCustomersService,
    private readonly getBillingRunsService: BillerGetBillingRunsService,
  ) {}

  @EmitEvent('biller.billingCycle.deleted')
  @Format(BillerBillingCycleFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingCycle> {
    const billingCycle = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!billingCycle) {
      throw new NotFoundException(`BillerBillingCycle with id: ${id}, not found`);
    }

    // No relationship in this bounded context reaches Postgres as a foreign key, so a hard
    // delete here would leave a customer or a billing run pointing at a cycle row that no
    // longer exists — exactly what "every customer belongs to exactly one cycle" and "every
    // run reports what it billed" forbid.
    //
    // `limit: 1` turns this into an EXISTENCE probe, not a population read: on a cycle with a
    // couple hundred thousand customers, fetching them all just to test `.length > 0` would
    // materialize the whole set in memory for a single yes/no answer. Safe to bound here — this
    // internal query is never merged with the caller's own `constraint` (unlike `findByIdService`
    // and `deleteByIdService` above), so there is no channel for a client to smuggle a wider
    // window into it. The trade-off: the old message reported the exact number of referencing
    // rows, which this probe can no longer see past the first match — the message below states
    // WHICH kind of reference exists, not how many.
    const [referencingCustomers, referencingBillingRuns] = await Promise.all([
      this.getCustomersService.main({ where: { billingCycleId: { eq: id } }, limit: 1 }),
      this.getBillingRunsService.main({ where: { billingCycleId: { eq: id } }, limit: 1 }),
    ]);
    const hasReferencingCustomer = referencingCustomers.length > 0;
    const hasReferencingBillingRun = referencingBillingRuns.length > 0;

    if (hasReferencingCustomer || hasReferencingBillingRun) {
      const referenceKinds = [
        hasReferencingCustomer ? 'at least one customer' : null,
        hasReferencingBillingRun ? 'at least one billing run' : null,
      ].filter((kind): kind is string => kind !== null);

      throw new ConflictException(
        `BillerBillingCycle with id: ${id}, cannot be deleted because it is still referenced by ${referenceKinds.join(' and ')}`,
      );
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return billingCycle;
  }
}
