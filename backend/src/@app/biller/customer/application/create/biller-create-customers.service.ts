/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCreateCustomerInput } from '@api/graphql';
import { BillerDrizzleCustomerRepository } from '@app/biller/customer/infrastructure/drizzle/biller-drizzle-customer.repository';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerCreateCustomersService {
  constructor(private readonly repository: BillerDrizzleCustomerRepository) {}

  async main(payload: BillerCreateCustomerInput[], handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
