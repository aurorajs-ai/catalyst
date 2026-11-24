/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
import { IamRole } from '@api/graphql.js';
import { IamFindRoleByIdHandler } from '@app/iam/role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.role.get')
export class IamFindRoleByIdResolver {
  constructor(private readonly handler: IamFindRoleByIdHandler) {}

  @Query('iamFindRoleById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<IamRole> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
