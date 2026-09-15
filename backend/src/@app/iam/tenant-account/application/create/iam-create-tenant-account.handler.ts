/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamAccount, IamCreateTenantAccountInput, IamTenantAccount } from '@api/graphql';
import { IamCreateTenantAccountService } from '@app/iam/tenant-account/application/create/iam-create-tenant-account.service';
import { IamFindTenantAccountByIdService } from '@app/iam/tenant-account/application/find/iam-find-tenant-account-by-id.service';
import { IamTenantAccountFieldSchema } from '@app/iam/tenant-account/domain';
import { IamPermissions } from '@app/iam/shared';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamCreateTenantAccountHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: IamCreateTenantAccountService,
    private readonly findByIdService: IamFindTenantAccountByIdService,
  ) {}

  @EmitEvent('iam.tenantAccount.created')
  @ApplySchema(IamTenantAccountFieldSchema)
  async main(
    payload: IamCreateTenantAccountInput,
    currentAccount?: IamAccount,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenantAccount> {
    // #region tenant-scope escalation guard
    // Creating a membership row is a WRITE from the tenant-account CRUD side of the same pivot
    // the account create/update handlers already guard from the account side. Mirrors that
    // guard's shape.
    const callerPermissions = (currentAccount?.dPermissions as { all?: string[] })?.all ?? [];
    const callerTenants = (currentAccount?.dTenants as string[]) ?? [];
    const isSudo = callerPermissions.includes(IamPermissions.SUDO);

    if (!isSudo && !callerTenants.includes(payload.tenantId)) {
      throw new ConflictException({
        statusCode: 401,
        message: 'Insufficient permissions to assign accounts to this tenant',
        translation: 'iam.error.insufficientTenantScope',
      });
    }
    // #endregion

    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.tenantId, payload.accountId, {}, handlerMeta);
  }
}
