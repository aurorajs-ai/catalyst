/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { IamPaginateTenantsService } from '@app/iam/tenant/application/paginate/iam-paginate-tenants.service.js';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamPaginateTenantsHandler {
  constructor(private readonly paginateService: IamPaginateTenantsService) {}

  @Format(IamTenantFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
