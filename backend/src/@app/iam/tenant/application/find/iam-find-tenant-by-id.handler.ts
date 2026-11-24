/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant.module.yaml
 */
import { IamTenant } from '@api/graphql.js';
import { IamFindTenantByIdService } from '@app/iam/tenant/application/find/iam-find-tenant-by-id.service.js';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class IamFindTenantByIdHandler {
  constructor(private readonly findByIdService: IamFindTenantByIdService) {}

  @Format(IamTenantFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenant> {
    const tenant = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!tenant) {
      throw new NotFoundException(`IamTenant with id: ${id}, not found`);
    }

    return tenant;
  }
}
