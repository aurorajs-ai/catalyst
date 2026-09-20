/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { IamRoleAccount } from '@api/graphql.js';
import { IamDrizzleRoleAccountRepository } from '@app/iam/role-account/infrastructure/drizzle/iam-drizzle-role-account.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamFindRoleAccountService {
  constructor(private readonly repository: IamDrizzleRoleAccountRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamRoleAccount> {
    const roleAccount = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return roleAccount;
  }
}
