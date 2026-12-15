/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission-role.module.yaml
 */
import { IamAccount, IamCreatePermissionRoleInput } from '@api/graphql.js';
import { IamCreatePermissionsRolesHandler } from '@app/iam/permission-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.permissionRole.create')
export class IamCreatePermissionsRolesResolver {
  constructor(private readonly handler: IamCreatePermissionsRolesHandler) {}

  @Mutation('iamCreatePermissionsRoles')
  async main(
    @Args('payload') payload: IamCreatePermissionRoleInput[],
    @CurrentAccount() currentAccount: IamAccount,
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, currentAccount, {
      timezone,
    });
  }
}
