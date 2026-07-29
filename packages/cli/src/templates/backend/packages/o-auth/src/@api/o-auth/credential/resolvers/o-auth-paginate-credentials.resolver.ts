/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/credential.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { OAuthPaginateCredentialsHandler } from '@app/o-auth/credential';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.credential.get')
export class OAuthPaginateCredentialsResolver {
  constructor(private readonly handler: OAuthPaginateCredentialsHandler) {}

  @Query('oAuthPaginateCredentials')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
