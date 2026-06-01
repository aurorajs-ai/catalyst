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
export class IamGetTenantsService {
  constructor(private readonly repository: IamSequelizeTenantRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenant[]> {
    return await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
