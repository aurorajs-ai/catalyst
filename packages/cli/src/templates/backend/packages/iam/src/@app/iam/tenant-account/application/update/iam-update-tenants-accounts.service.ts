/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamUpdateTenantsAccountsInput } from '@api/graphql.js';
import { IamDrizzleTenantAccountRepository } from '@app/iam/tenant-account/infrastructure/drizzle/iam-drizzle-tenant-account.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamUpdateTenantsAccountsService {
  constructor(private readonly repository: IamDrizzleTenantAccountRepository) {}

  async main(
    payload: IamUpdateTenantsAccountsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
