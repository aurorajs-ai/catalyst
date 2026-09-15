/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamTenantAccount, IamUpdateTenantAccountByIdInput } from '@api/graphql';
import { IamFindTenantAccountByIdService } from '@app/iam/tenant-account/application/find/iam-find-tenant-account-by-id.service';
import { IamUpdateTenantAccountByIdService } from '@app/iam/tenant-account/application/update/iam-update-tenant-account-by-id.service';
import { IamTenantAccountFieldSchema } from '@app/iam/tenant-account/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamUpdateTenantAccountByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: IamUpdateTenantAccountByIdService,
    private readonly findByIdService: IamFindTenantAccountByIdService,
  ) {}

  @EmitEvent('iam.tenantAccount.updated')
  @ApplySchema({ schema: IamTenantAccountFieldSchema, operation: 'update' })
  async main(
    payload: IamUpdateTenantAccountByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenantAccount> {
    const tenantAccount = await this.findByIdService.main(
      payload.tenantId,
      payload.accountId,
      constraint,
      handlerMeta,
    );

    if (!tenantAccount) {
      throw new NotFoundException(
        `IamTenantAccount with tenantId: ${payload.tenantId}, accountId: ${payload.accountId}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, tenantAccount);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        tenantId: payload.tenantId,
        accountId: payload.accountId,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(
      payload.tenantId,
      payload.accountId,
      constraint,
      handlerMeta,
    );
  }
}
