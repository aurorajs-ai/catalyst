/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission.module.yaml
 */
import { IamAccount, IamPermission, IamUpdatePermissionByIdInput } from '@api/graphql.js';
import { IamUpdatePermissionByIdHandler } from '@app/iam/permission/index.js';
import { Auth } from '@aurora/decorators/index.js';
import {
  Auditing,
  AuditingMeta,
  CurrentAccount,
  QueryStatement,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.permission.update')
export class IamUpdatePermissionByIdResolver {
  constructor(private readonly handler: IamUpdatePermissionByIdHandler) {}

  @Mutation('iamUpdatePermissionById')
  async main(
    @Args('payload') payload: IamUpdatePermissionByIdInput,
    @CurrentAccount() currentAccount: IamAccount,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<IamPermission> {
    return await this.handler.main(payload, currentAccount, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
