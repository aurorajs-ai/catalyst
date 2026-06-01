/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { IamRoleAccount } from '@api/graphql';
import { IamFindRoleAccountService } from '@app/iam/role-account';
import { IamRoleAccountFieldSchema } from '@app/iam/role-account/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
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
