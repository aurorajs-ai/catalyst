/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { IamPermissionRole } from '@api/graphql.js';
import { IamDeletePermissionRoleByIdHandler } from '@app/iam/permission-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.permissionRole.delete')
export class IamDeletePermissionRoleByIdResolver {
  constructor(private readonly handler: IamDeletePermissionRoleByIdHandler) {}

  @Mutation('iamDeletePermissionRoleById')
  async main(
    @Args('permissionId') permissionId: string,
    @Args('roleId') roleId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<IamPermissionRole> {
    return await this.handler.main(permissionId, roleId, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
