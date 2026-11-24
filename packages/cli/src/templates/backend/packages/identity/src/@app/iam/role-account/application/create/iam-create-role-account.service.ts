/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role-account.module.yaml
 */
import { IamCreateRoleAccountInput, IamRoleAccount } from '@api/graphql.js';
import { IamDrizzleRoleAccountRepository } from '@app/iam/role-account/infrastructure/drizzle/iam-drizzle-role-account.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamCreateRoleAccountService {
  constructor(private readonly repository: IamDrizzleRoleAccountRepository) {}

  async main(payload: IamCreateRoleAccountInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
      finderQueryStatement: (aggregate: IamRoleAccount) => ({
        where: {
          roleId: { eq: aggregate.roleId },
          accountId: { eq: aggregate.accountId },
        },
      }),
    });
  }
}
