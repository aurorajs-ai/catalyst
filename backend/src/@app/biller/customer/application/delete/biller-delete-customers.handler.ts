/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCustomer } from '@api/graphql';
import { BillerDeleteCustomersService } from '@app/biller/customer/application/delete/biller-delete-customers.service';
import { BillerGetCustomersService } from '@app/biller/customer/application/get/biller-get-customers.service';
import { BillerCustomerFieldSchema } from '@app/biller/customer/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteCustomersHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BillerDeleteCustomersService,
    private readonly getService: BillerGetCustomersService,
  ) {}

  @EmitEvent('biller.customer.deleted')
  @Format(BillerCustomerFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerCustomer[]> {
    const customers = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return customers;
  }
}
