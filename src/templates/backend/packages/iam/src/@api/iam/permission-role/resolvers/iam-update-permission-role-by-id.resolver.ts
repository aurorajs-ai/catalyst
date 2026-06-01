/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { IamPermissionRole, IamUpdatePermissionRoleByIdInput } from '@api/graphql';
import { IamUpdatePermissionRoleByIdHandler } from '@app/iam/permission-role';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.permissionRole.update')
export class IamUpdatePermissionRoleByIdResolver {
  constructor(private readonly handler: IamUpdatePermissionRoleByIdHandler) {}

  @Mutation('iamUpdatePermissionRoleById')
  async main(
    @Args('payload') payload: IamUpdatePermissionRoleByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<IamPermissionRole> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
