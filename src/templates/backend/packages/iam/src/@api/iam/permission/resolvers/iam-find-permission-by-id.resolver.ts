/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission.aurora.yaml
 */
import { IamPermission } from '@api/graphql';
import { IamFindPermissionByIdHandler } from '@app/iam/permission';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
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
