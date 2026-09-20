/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role.aurora.yaml
 */
import { IamRole } from '@api/graphql.js';
import { IamFindRoleHandler } from '@app/iam/role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.role.get')
export class IamFindRoleResolver {
  constructor(private readonly handler: IamFindRoleHandler) {}

  @Query('iamFindRole')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<IamRole> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
