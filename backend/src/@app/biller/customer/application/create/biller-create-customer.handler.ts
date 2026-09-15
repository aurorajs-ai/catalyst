/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCreateCustomerInput, BillerCustomer } from '@api/graphql';
import { BillerFindBillingCycleByIdService } from '@app/biller/billing-cycle';
import { BillerCreateCustomerService } from '@app/biller/customer/application/create/biller-create-customer.service';
import { BillerFindCustomerByIdService } from '@app/biller/customer/application/find/biller-find-customer-by-id.service';
import { BillerCustomerFieldSchema } from '@app/biller/customer/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateCustomerHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateCustomerService,
    private readonly findByIdService: BillerFindCustomerByIdService,
    private readonly findBillingCycleByIdService: BillerFindBillingCycleByIdService,
  ) {}

  @EmitEvent('biller.customer.created')
  @ApplySchema({ schema: BillerCustomerFieldSchema, operation: 'create' })
  async main(
    payload: BillerCreateCustomerInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerCustomer> {
    // No relationship in this bounded context reaches Postgres as a foreign key, so the write
    // side is where a dangling reference gets caught. An inactive cycle is accepted here on
    // purpose — unlike a launch, a customer may legitimately sit on a cycle that was later
    // deactivated; only a NON-EXISTENT cycle silently stops this customer from ever being invoiced.
    const billingCycle = await this.findBillingCycleByIdService.main(payload.billingCycleId);

    if (!billingCycle) {
      throw new NotFoundException(`BillerBillingCycle with id: ${payload.billingCycleId}, not found`);
    }

    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
