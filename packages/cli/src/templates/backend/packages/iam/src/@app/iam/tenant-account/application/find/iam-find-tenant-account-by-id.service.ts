/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamTenantAccount } from '@api/graphql.js';
import { IamDrizzleTenantAccountRepository } from '@app/iam/tenant-account/infrastructure/drizzle/iam-drizzle-tenant-account.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamFindTenantAccountByIdService {
  constructor(private readonly repository: IamDrizzleTenantAccountRepository) {}

  async main(
    tenantId: string,
    accountId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenantAccount> {
    const tenantAccount = await this.repository.findById(undefined, {
      constraint,
      handlerMeta,
      findArguments: {
        tenantId: tenantId,
        accountId: accountId,
      },
    });

    return tenantAccount;
  }
}
