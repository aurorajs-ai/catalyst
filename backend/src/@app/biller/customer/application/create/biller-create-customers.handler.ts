/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCreateCustomerInput } from '@api/graphql';
import { BillerCreateCustomersService } from '@app/biller/customer/application/create/biller-create-customers.service';
import { BillerCustomerFieldSchema } from '@app/biller/customer/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateCustomersHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateCustomersService,
  ) {}

  @EmitEvent('biller.customer.created', { returnInputPayload: true })
  @ApplySchema({ schema: BillerCustomerFieldSchema, operation: 'create' })
  async main(payload: BillerCreateCustomerInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
