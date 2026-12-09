/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role-account.module.yaml
 */
import { IamRoleAccount } from '@api/graphql.js';
import { IamDrizzleRoleAccountRepository } from '@app/iam/role-account/infrastructure/drizzle/iam-drizzle-role-account.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamFindRoleAccountByIdService {
  constructor(private readonly repository: IamDrizzleRoleAccountRepository) {}

  async main(
    roleId: string,
    accountId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamRoleAccount> {
    const roleAccount = await this.repository.findById(undefined, {
      constraint,
      handlerMeta,
      findArguments: {
        roleId: roleId,
        accountId: accountId,
      },
    });

    return roleAccount;
  }
}
