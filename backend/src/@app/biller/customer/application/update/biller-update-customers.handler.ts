/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCustomer, BillerUpdateCustomersInput } from '@api/graphql';
import { BillerFindBillingCycleByIdService } from '@app/biller/billing-cycle';
import { BillerGetCustomersService } from '@app/biller/customer/application/get/biller-get-customers.service';
import { BillerUpdateCustomersService } from '@app/biller/customer/application/update/biller-update-customers.service';
import { BillerCustomerFieldSchema } from '@app/biller/customer/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateCustomersHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BillerUpdateCustomersService,
    private readonly getService: BillerGetCustomersService,
    private readonly findBillingCycleByIdService: BillerFindBillingCycleByIdService,
  ) {}

  @EmitEvent('biller.customer.updated')
  @ApplySchema({ schema: BillerCustomerFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateCustomersInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerCustomer[]> {
    // Checked only when the write actually moves the cycle, same as the by-id update — existence
    // only, never the active flag (see the create handler's comment).
    if (payload.billingCycleId) {
      const billingCycle = await this.findBillingCycleByIdService.main(payload.billingCycleId);

      if (!billingCycle) {
        throw new NotFoundException(
          `BillerBillingCycle with id: ${payload.billingCycleId}, not found`,
        );
      }
    }

    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
