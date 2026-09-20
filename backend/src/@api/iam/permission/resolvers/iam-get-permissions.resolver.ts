/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission.aurora.yaml
 */
import { IamPermission } from '@api/graphql.js';
import { IamGetPermissionsHandler } from '@app/iam/permission/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.permission.get')
export class IamGetPermissionsResolver {
  constructor(private readonly handler: IamGetPermissionsHandler) {}

  @Query('iamGetPermissions')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<IamPermission[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
