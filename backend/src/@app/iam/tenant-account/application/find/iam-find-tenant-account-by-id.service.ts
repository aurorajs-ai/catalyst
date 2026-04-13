/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamTenantAccount } from '@api/graphql';
import { IamSequelizeTenantAccountRepository } from '@app/iam/tenant-account';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamFindTenantAccountByIdService {
  constructor(private readonly repository: IamSequelizeTenantAccountRepository) {}

  async main(
    tenantId: string,
    accountId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenantAccount> {
    return await this.repository.findById(undefined, {
      constraint,
      handlerMeta,
      findArguments: {
        tenantId: tenantId.value,
        accountId: accountId.value,
      },
    });
  }
}
