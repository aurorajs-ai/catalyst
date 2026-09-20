/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamCreateTenantAccountInput, IamTenantAccount } from '@api/graphql.js';
import { IamDrizzleTenantAccountRepository } from '@app/iam/tenant-account/infrastructure/drizzle/iam-drizzle-tenant-account.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamCreateTenantAccountService {
  constructor(private readonly repository: IamDrizzleTenantAccountRepository) {}

  async main(payload: IamCreateTenantAccountInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
      finderQueryStatement: (aggregate: IamTenantAccount) => ({
        where: {
          tenantId: { eq: aggregate.tenantId },
          accountId: { eq: aggregate.accountId },
        },
      }),
    });
  }
}
