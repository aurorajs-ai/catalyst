/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
import { IamAccount, IamRole, IamUpdateRoleByIdInput } from '@api/graphql.js';
import { IamUpdateRoleByIdHandler } from '@app/iam/role/index.js';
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
@Auth('iam.role.update')
export class IamUpdateRoleByIdResolver {
  constructor(private readonly handler: IamUpdateRoleByIdHandler) {}

  @Mutation('iamUpdateRoleById')
  async main(
    @Args('payload') payload: IamUpdateRoleByIdInput,
    @CurrentAccount() currentAccount: IamAccount,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<IamRole> {
    return await this.handler.main(payload, currentAccount, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
