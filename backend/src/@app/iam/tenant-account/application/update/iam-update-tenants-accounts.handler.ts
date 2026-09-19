/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamAccount, IamTenantAccount, IamUpdateTenantsAccountsInput } from '@api/graphql.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { IamGetTenantsAccountsService } from '@app/iam/tenant-account/application/get/iam-get-tenants-accounts.service.js';
import { IamUpdateTenantsAccountsService } from '@app/iam/tenant-account/application/update/iam-update-tenants-accounts.service.js';
import { IamTenantAccountFieldSchema } from '@app/iam/tenant-account/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamUpdateTenantsAccountsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: IamUpdateTenantsAccountsService,
    private readonly getService: IamGetTenantsAccountsService,
  ) {}

  @EmitEvent('iam.tenantAccount.updated')
  @ApplySchema({ schema: IamTenantAccountFieldSchema, operation: 'update' })
  async main(
    payload: IamUpdateTenantsAccountsInput,
    currentAccount?: IamAccount,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenantAccount[]> {
    // #region tenant-scope escalation guard (bulk)
    // `tenantId`/`accountId` are the composite PRIMARY KEY of iam_tenant_account — unlike the
    // single update-by-id path, a bulk UPDATE can legally overwrite these columns on every row
    // matched by `queryStatement`, reassigning existing memberships to an arbitrary
    // tenant/account with no per-row scope check possible without a pre-fetch. Reject both
    // keys outright for non-SUDO callers.
    if (payload.tenantId !== undefined || payload.accountId !== undefined) {
      const callerPermissions = (currentAccount?.dPermissions as { all?: string[] })?.all ?? [];
      if (!callerPermissions.includes(IamPermissions.SUDO)) {
        throw new ConflictException({
          statusCode: 401,
          message: 'Insufficient permissions to bulk-reassign tenant memberships',
          translation: 'iam.error.insufficientTenantScope',
        });
      }
    }
    // #endregion

    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
