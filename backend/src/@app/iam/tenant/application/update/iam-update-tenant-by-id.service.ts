/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant.module.yaml
 */
import { IamUpdateTenantByIdInput } from '@api/graphql.js';
import { IamDrizzleTenantRepository } from '@app/iam/tenant/infrastructure/drizzle/iam-drizzle-tenant.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamUpdateTenantByIdService {
  constructor(private readonly repository: IamDrizzleTenantRepository) {}

  async main(
    payload: IamUpdateTenantByIdInput,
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
