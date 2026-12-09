/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
import { IamRole } from '@api/graphql.js';
import { IamDrizzleRoleRepository } from '@app/iam/role/infrastructure/drizzle/iam-drizzle-role.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamPaginateRolesService {
  constructor(private readonly repository: IamDrizzleRoleRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<IamRole>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
