/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamCreateTenantInput } from '@api/graphql.js';
import { IamDrizzleTenantRepository } from '@app/iam/tenant/infrastructure/drizzle/iam-drizzle-tenant.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamCreateTenantsService {
  constructor(private readonly repository: IamDrizzleTenantRepository) {}

  async main(payload: IamCreateTenantInput[], handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
