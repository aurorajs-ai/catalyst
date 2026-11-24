/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission.module.yaml
 */
import { IamPermission } from '@api/graphql.js';
import { IamFindPermissionByIdHandler } from '@app/iam/permission/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.permission.get')
export class IamFindPermissionByIdResolver {
  constructor(private readonly handler: IamFindPermissionByIdHandler) {}

  @Query('iamFindPermissionById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<IamPermission> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
