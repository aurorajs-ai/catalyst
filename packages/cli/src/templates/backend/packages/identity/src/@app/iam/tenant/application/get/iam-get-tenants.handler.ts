/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant.module.yaml
 */
import { IamTenant } from '@api/graphql.js';
import { IamGetTenantsService } from '@app/iam/tenant/application/get/iam-get-tenants.service.js';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamGetTenantsHandler {
  constructor(private readonly getService: IamGetTenantsService) {}

  @Format(IamTenantFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenant[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
