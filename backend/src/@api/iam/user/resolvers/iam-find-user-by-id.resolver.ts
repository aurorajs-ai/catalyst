/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
import { IamUser } from '@api/graphql.js';
import { IamFindUserByIdHandler } from '@app/iam/user/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.user.get')
export class IamFindUserByIdResolver {
  constructor(private readonly handler: IamFindUserByIdHandler) {}

  @Query('iamFindUserById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<IamUser> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
