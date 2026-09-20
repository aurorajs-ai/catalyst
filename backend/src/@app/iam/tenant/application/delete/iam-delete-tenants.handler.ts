/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamTenant } from '@api/graphql.js';
import { IamDeleteTenantsService } from '@app/iam/tenant/application/delete/iam-delete-tenants.service.js';
import { IamGetTenantsService } from '@app/iam/tenant/application/get/iam-get-tenants.service.js';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamDeleteTenantsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: IamDeleteTenantsService,
    private readonly getService: IamGetTenantsService,
  ) {}

  @EmitEvent('iam.tenant.deleted')
  @Format(IamTenantFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenant[]> {
    const tenants = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return tenants;
  }
}
