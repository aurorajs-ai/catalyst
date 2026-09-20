/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { IamRoleAccount } from '@api/graphql.js';
import { IamDeleteRolesAccountsService } from '@app/iam/role-account/application/delete/iam-delete-roles-accounts.service.js';
import { IamGetRolesAccountsService } from '@app/iam/role-account/application/get/iam-get-roles-accounts.service.js';
import { IamRoleAccountFieldSchema } from '@app/iam/role-account/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamDeleteRolesAccountsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: IamDeleteRolesAccountsService,
    private readonly getService: IamGetRolesAccountsService,
  ) {}

  @EmitEvent('iam.roleAccount.deleted')
  @Format(IamRoleAccountFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamRoleAccount[]> {
    const rolesAccounts = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return rolesAccounts;
  }
}
