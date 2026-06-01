/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamTenant } from '@api/graphql';
import { IamSequelizeTenantRepository } from '@app/iam/tenant';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamFindTenantByIdService {
  constructor(private readonly repository: IamSequelizeTenantRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenant> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
