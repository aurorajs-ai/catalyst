/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { IamPaginateRolesHandler } from '@app/iam/role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.role.get')
export class IamPaginateRolesResolver {
  constructor(private readonly handler: IamPaginateRolesHandler) {}

  @Query('iamPaginateRoles')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
