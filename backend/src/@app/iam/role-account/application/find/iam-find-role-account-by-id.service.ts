/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { IamRoleAccount } from '@api/graphql';
import { IamSequelizeRoleAccountRepository } from '@app/iam/role-account';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamFindRoleAccountByIdService {
  constructor(private readonly repository: IamSequelizeRoleAccountRepository) {}

  async main(
    roleId: string,
    accountId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamRoleAccount> {
    return await this.repository.findById(undefined, {
      constraint,
      handlerMeta,
      findArguments: {
        roleId: roleId.value,
        accountId: accountId.value,
      },
    });
  }
}
