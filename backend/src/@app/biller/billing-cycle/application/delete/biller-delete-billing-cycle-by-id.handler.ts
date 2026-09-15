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
import { BillerGetCustomersService } from '@app/biller/customer/application/get/biller-get-customers.service';
import { BillerGetBillingRunsService } from '@app/biller/billing-run/application/get/biller-get-billing-runs.service';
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
    const [referencingCustomers, referencingBillingRuns] = await Promise.all([
      this.getCustomersService.main({ where: { billingCycleId: { eq: id } } }),
      this.getBillingRunsService.main({ where: { billingCycleId: { eq: id } } }),
    ]);

    if (referencingCustomers.length > 0 || referencingBillingRuns.length > 0) {
      throw new ConflictException(
        `BillerBillingCycle with id: ${id}, cannot be deleted because ${referencingCustomers.length} customer(s) and ${referencingBillingRuns.length} billing run(s) still reference it`,
      );
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return billingCycle;
  }
}
