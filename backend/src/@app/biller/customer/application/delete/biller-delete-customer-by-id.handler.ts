/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCustomer } from '@api/graphql';
import { BillerDeleteCustomerByIdService } from '@app/biller/customer/application/delete/biller-delete-customer-by-id.service';
import { BillerFindCustomerByIdService } from '@app/biller/customer/application/find/biller-find-customer-by-id.service';
import { BillerCustomerFieldSchema } from '@app/biller/customer/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteCustomerByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BillerDeleteCustomerByIdService,
    private readonly findByIdService: BillerFindCustomerByIdService,
  ) {}

  @EmitEvent('biller.customer.deleted')
  @Format(BillerCustomerFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerCustomer> {
    const customer = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!customer) {
      throw new NotFoundException(`BillerCustomer with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return customer;
  }
}
