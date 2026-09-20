/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamUpdateTenantAccountByIdInput } from '@api/graphql.js';
import { IamDrizzleTenantAccountRepository } from '@app/iam/tenant-account/infrastructure/drizzle/iam-drizzle-tenant-account.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamUpdateTenantAccountByIdService {
  constructor(private readonly repository: IamDrizzleTenantAccountRepository) {}

  async main(
    payload: IamUpdateTenantAccountByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
