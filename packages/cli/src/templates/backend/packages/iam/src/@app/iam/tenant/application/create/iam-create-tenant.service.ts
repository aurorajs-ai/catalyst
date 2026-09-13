/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamCreateTenantInput } from '@api/graphql';
import { IamDrizzleTenantRepository } from '@app/iam/tenant/infrastructure/drizzle/iam-drizzle-tenant.repository';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamCreateTenantService {
  constructor(private readonly repository: IamDrizzleTenantRepository) {}

  async main(payload: IamCreateTenantInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
