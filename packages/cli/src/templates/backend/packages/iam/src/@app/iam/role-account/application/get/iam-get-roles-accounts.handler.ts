/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { IamRoleAccount } from '@api/graphql.js';
import { IamGetRolesAccountsService } from '@app/iam/role-account/application/get/iam-get-roles-accounts.service.js';
import { IamRoleAccountFieldSchema } from '@app/iam/role-account/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamGetRolesAccountsHandler {
  constructor(private readonly getService: IamGetRolesAccountsService) {}

  @Format(IamRoleAccountFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamRoleAccount[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
