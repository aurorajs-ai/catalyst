/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { IamDrizzleRoleAccountRepository } from '@app/iam/role-account/infrastructure/drizzle/iam-drizzle-role-account.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamDeleteRoleAccountByIdService {
  constructor(private readonly repository: IamDrizzleRoleAccountRepository) {}

  async main(
    roleId: string,
    accountId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const roleAccount = await this.repository.findById(undefined, {
      constraint,
      handlerMeta,
      findArguments: {
        roleId: roleId,
        accountId: accountId,
      },
    });

    await this.repository.deleteById(undefined, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
      findArguments: {
        roleId: roleAccount.roleId,
        accountId: roleAccount.accountId,
      },
    });
  }
}
