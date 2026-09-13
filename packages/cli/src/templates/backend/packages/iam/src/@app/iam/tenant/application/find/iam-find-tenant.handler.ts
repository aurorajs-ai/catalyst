/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamTenant } from '@api/graphql';
import { IamFindTenantService } from '@app/iam/tenant/application/find/iam-find-tenant.service';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class IamFindTenantHandler {
  constructor(private readonly findService: IamFindTenantService) {}

  @Format(IamTenantFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenant> {
    const tenant = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!tenant) {
      throw new NotFoundException(`IamTenant not found`);
    }

    return tenant;
  }
}
