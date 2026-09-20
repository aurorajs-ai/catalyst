/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamDrizzleTenantAccountRepository } from '@app/iam/tenant-account/infrastructure/drizzle/iam-drizzle-tenant-account.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamDeleteTenantAccountByIdService {
  constructor(private readonly repository: IamDrizzleTenantAccountRepository) {}

  async main(
    tenantId: string,
    accountId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const tenantAccount = await this.repository.findById(undefined, {
      constraint,
      handlerMeta,
      findArguments: {
        tenantId: tenantId,
        accountId: accountId,
      },
    });

    await this.repository.deleteById(undefined, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
      findArguments: {
        tenantId: tenantAccount.tenantId,
        accountId: tenantAccount.accountId,
      },
    });
  }
}
