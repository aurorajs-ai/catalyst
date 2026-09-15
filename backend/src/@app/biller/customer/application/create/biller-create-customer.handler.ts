/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCreateCustomerInput, BillerCustomer } from '@api/graphql';
import { BillerCreateCustomerService } from '@app/biller/customer/application/create/biller-create-customer.service';
import { BillerFindCustomerByIdService } from '@app/biller/customer/application/find/biller-find-customer-by-id.service';
import { BillerCustomerFieldSchema } from '@app/biller/customer/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateCustomerHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateCustomerService,
    private readonly findByIdService: BillerFindCustomerByIdService,
  ) {}

  @EmitEvent('biller.customer.created')
  @ApplySchema({ schema: BillerCustomerFieldSchema, operation: 'create' })
  async main(
    payload: BillerCreateCustomerInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerCustomer> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
