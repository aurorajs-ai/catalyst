/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/credential.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { OAuthPaginateCredentialsHandler } from '@app/o-auth/credential/index.js';
import { Auth } from '@aurora/decorators/index.js';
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
