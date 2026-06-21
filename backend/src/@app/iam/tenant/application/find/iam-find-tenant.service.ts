/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamTenant } from '@api/graphql';
import { IamSequelizeTenantRepository } from '@app/iam/tenant';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamFindTenantService {
  constructor(private readonly repository: IamSequelizeTenantRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenant> {
    return await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
