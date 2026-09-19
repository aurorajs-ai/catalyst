/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { IamPermissionRole } from '@api/graphql.js';
import { IamFindPermissionRoleHandler } from '@app/iam/permission-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.permissionRole.get')
export class IamFindPermissionRoleResolver {
  constructor(private readonly handler: IamFindPermissionRoleHandler) {}

  @Query('iamFindPermissionRole')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<IamPermissionRole> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
