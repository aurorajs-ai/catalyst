/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamDrizzleTenantRepository } from '@app/iam/tenant/infrastructure/drizzle/iam-drizzle-tenant.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamDeleteTenantsService {
  constructor(private readonly repository: IamDrizzleTenantRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const tenants = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (tenants.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
