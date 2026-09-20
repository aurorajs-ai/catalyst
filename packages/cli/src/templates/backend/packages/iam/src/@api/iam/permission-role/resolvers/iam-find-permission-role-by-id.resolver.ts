/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { IamPermissionRole } from '@api/graphql.js';
import { IamFindPermissionRoleByIdHandler } from '@app/iam/permission-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.permissionRole.get')
export class IamFindPermissionRoleByIdResolver {
  constructor(private readonly handler: IamFindPermissionRoleByIdHandler) {}

  @Query('iamFindPermissionRoleById')
  async main(
    @Args('permissionId') permissionId: string,
    @Args('roleId') roleId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<IamPermissionRole> {
    return await this.handler.main(permissionId, roleId, constraint, {
      timezone,
    });
  }
}
