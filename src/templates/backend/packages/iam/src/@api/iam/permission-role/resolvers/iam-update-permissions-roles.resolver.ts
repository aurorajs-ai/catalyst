/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { IamPermissionRole, IamUpdatePermissionsRolesInput } from '@api/graphql';
import { IamUpdatePermissionsRolesHandler } from '@app/iam/permission-role';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.permissionRole.update')
export class IamUpdatePermissionsRolesResolver {
  constructor(private readonly handler: IamUpdatePermissionsRolesHandler) {}

  @Mutation('iamUpdatePermissionsRoles')
  async main(
    @Args('payload') payload: IamUpdatePermissionsRolesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<IamPermissionRole[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
