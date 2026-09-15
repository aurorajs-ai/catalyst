/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCreateCustomerInput } from '@api/graphql';
import { BillerGetBillingCyclesService } from '@app/biller/billing-cycle';
import { BillerCreateCustomersService } from '@app/biller/customer/application/create/biller-create-customers.service';
import { BillerCustomerFieldSchema } from '@app/biller/customer/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateCustomersHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateCustomersService,
    private readonly getBillingCyclesService: BillerGetBillingCyclesService,
  ) {}

  @EmitEvent('biller.customer.created', { returnInputPayload: true })
  @ApplySchema({ schema: BillerCustomerFieldSchema, operation: 'create' })
  async main(payload: BillerCreateCustomerInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    // Same invariant as the single-create path (existence only, never isActive), batched: every
    // DISTINCT billing cycle the payload references is checked in ONE call rather than one per row.
    const billingCycleIds = [...new Set(payload.map((customer) => customer.billingCycleId))];
    const billingCycles = await this.getBillingCyclesService.main({
      where: { id: { in: billingCycleIds } },
    });
    const foundIds = new Set(billingCycles.map((billingCycle) => billingCycle.id));
    const missingIds = billingCycleIds.filter((id) => !foundIds.has(id));

    if (missingIds.length > 0) {
      throw new NotFoundException(
        `BillerBillingCycle with id: ${missingIds.join(', ')}, not found`,
      );
    }

    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
