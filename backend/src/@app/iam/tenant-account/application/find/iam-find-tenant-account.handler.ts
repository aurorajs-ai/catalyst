/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamTenantAccount } from '@api/graphql.js';
import { IamFindTenantAccountService } from '@app/iam/tenant-account/application/find/iam-find-tenant-account.service.js';
import { IamTenantAccountFieldSchema } from '@app/iam/tenant-account/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class IamFindTenantAccountHandler {
  constructor(private readonly findService: IamFindTenantAccountService) {}

  @Format(IamTenantAccountFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenantAccount> {
    const tenantAccount = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!tenantAccount) {
      throw new NotFoundException(`IamTenantAccount not found`);
    }

    return tenantAccount;
  }
}
