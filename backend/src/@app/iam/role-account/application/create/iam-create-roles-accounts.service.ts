/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { IamCreateRoleAccountInput } from '@api/graphql.js';
import { IamDrizzleRoleAccountRepository } from '@app/iam/role-account/infrastructure/drizzle/iam-drizzle-role-account.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamCreateRolesAccountsService {
  constructor(private readonly repository: IamDrizzleRoleAccountRepository) {}

  async main(payload: IamCreateRoleAccountInput[], handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
