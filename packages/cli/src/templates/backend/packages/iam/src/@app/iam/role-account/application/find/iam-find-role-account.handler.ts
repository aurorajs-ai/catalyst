/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { IamRoleAccount } from '@api/graphql.js';
import { IamFindRoleAccountService } from '@app/iam/role-account/application/find/iam-find-role-account.service.js';
import { IamRoleAccountFieldSchema } from '@app/iam/role-account/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class IamFindRoleAccountHandler {
  constructor(private readonly findService: IamFindRoleAccountService) {}

  @Format(IamRoleAccountFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamRoleAccount> {
    const roleAccount = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!roleAccount) {
      throw new NotFoundException(`IamRoleAccount not found`);
    }

    return roleAccount;
  }
}
