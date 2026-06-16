/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { IamUpdateRolesAccountsInput } from '@api/graphql';
import { IamSequelizeRoleAccountRepository } from '@app/iam/role-account';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamUpdateRolesAccountsService {
  constructor(private readonly repository: IamSequelizeRoleAccountRepository) {}

  async main(
    payload: IamUpdateRolesAccountsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
