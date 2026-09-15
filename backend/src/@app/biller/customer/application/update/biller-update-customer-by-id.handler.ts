/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCustomer, BillerUpdateCustomerByIdInput } from '@api/graphql';
import { BillerFindBillingCycleByIdService } from '@app/biller/billing-cycle';
import { BillerFindCustomerByIdService } from '@app/biller/customer/application/find/biller-find-customer-by-id.service';
import { BillerUpdateCustomerByIdService } from '@app/biller/customer/application/update/biller-update-customer-by-id.service';
import { BillerCustomerFieldSchema } from '@app/biller/customer/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateCustomerByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BillerUpdateCustomerByIdService,
    private readonly findByIdService: BillerFindCustomerByIdService,
    private readonly findBillingCycleByIdService: BillerFindBillingCycleByIdService,
  ) {}

  @EmitEvent('biller.customer.updated')
  @ApplySchema({ schema: BillerCustomerFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateCustomerByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerCustomer> {
    const customer = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!customer) {
      throw new NotFoundException(`BillerCustomer with id: ${payload.id}, not found`);
    }

    // Checked only when the write actually moves the cycle — an update that leaves
    // billingCycleId untouched never reaches here. Existence only (never the active flag): see
    // the create handler's comment for why an inactive cycle is legitimate on a customer.
    if (payload.billingCycleId) {
      const billingCycle = await this.findBillingCycleByIdService.main(payload.billingCycleId);

      if (!billingCycle) {
        throw new NotFoundException(
          `BillerBillingCycle with id: ${payload.billingCycleId}, not found`,
        );
      }
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, customer);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
