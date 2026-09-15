/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamCreateTenantAccountInput } from '@api/graphql';
import { IamCreateTenantsAccountsService } from '@app/iam/tenant-account/application/create/iam-create-tenants-accounts.service';
import { IamTenantAccountFieldSchema } from '@app/iam/tenant-account/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamCreateTenantsAccountsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: IamCreateTenantsAccountsService,
  ) {}

  @EmitEvent('iam.tenantAccount.created', { returnInputPayload: true })
  @ApplySchema({ schema: IamTenantAccountFieldSchema, operation: 'create' })
  async main(payload: IamCreateTenantAccountInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
