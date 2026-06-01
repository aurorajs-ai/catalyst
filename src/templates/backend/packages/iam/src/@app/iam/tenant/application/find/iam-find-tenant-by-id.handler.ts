/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamTenant } from '@api/graphql';
import { IamFindTenantByIdService } from '@app/iam/tenant';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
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
