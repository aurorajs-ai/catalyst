/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { IamDrizzleRoleAccountRepository } from '@app/iam/role-account/infrastructure/drizzle/iam-drizzle-role-account.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamDeleteRolesAccountsService {
  constructor(private readonly repository: IamDrizzleRoleAccountRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const rolesAccounts = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (rolesAccounts.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
