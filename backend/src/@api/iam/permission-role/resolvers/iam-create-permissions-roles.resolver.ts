/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { IamCreatePermissionRoleInput } from '@api/graphql.js';
import { IamCreatePermissionsRolesHandler } from '@app/iam/permission-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.permissionRole.create')
export class IamCreatePermissionsRolesResolver {
  constructor(private readonly handler: IamCreatePermissionsRolesHandler) {}

  @Mutation('iamCreatePermissionsRoles')
  async main(
    @Args('payload') payload: IamCreatePermissionRoleInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
