/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role.aurora.yaml
 */
import { IamUpdateRoleByIdInput } from '@api/graphql.js';
import { IamInheritPermissionsRoleRoleHandler } from '@app/iam/role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.role.update')
export class IamInheritPermissionsRoleRoleResolver {
  constructor(private readonly handler: IamInheritPermissionsRoleRoleHandler) {}

  @Mutation('iamInheritPermissionsRoleRole')
  async main(
    @Args('payload') payload: IamUpdateRoleByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
