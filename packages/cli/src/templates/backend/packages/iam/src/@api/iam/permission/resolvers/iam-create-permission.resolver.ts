/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission.aurora.yaml
 */
import { IamCreatePermissionInput, IamPermission } from '@api/graphql.js';
import { IamCreatePermissionHandler } from '@app/iam/permission/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.permission.create')
export class IamCreatePermissionResolver {
  constructor(private readonly handler: IamCreatePermissionHandler) {}

  @Mutation('iamCreatePermission')
  async main(
    @Args('payload') payload: IamCreatePermissionInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<IamPermission> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
