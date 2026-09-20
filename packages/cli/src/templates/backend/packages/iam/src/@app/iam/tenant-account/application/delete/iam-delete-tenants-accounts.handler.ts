/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamTenantAccount } from '@api/graphql.js';
import { IamDeleteTenantsAccountsService } from '@app/iam/tenant-account/application/delete/iam-delete-tenants-accounts.service.js';
import { IamGetTenantsAccountsService } from '@app/iam/tenant-account/application/get/iam-get-tenants-accounts.service.js';
import { IamTenantAccountFieldSchema } from '@app/iam/tenant-account/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamDeleteTenantsAccountsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: IamDeleteTenantsAccountsService,
    private readonly getService: IamGetTenantsAccountsService,
  ) {}

  @EmitEvent('iam.tenantAccount.deleted')
  @Format(IamTenantAccountFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenantAccount[]> {
    const tenantsAccounts = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return tenantsAccounts;
  }
}
