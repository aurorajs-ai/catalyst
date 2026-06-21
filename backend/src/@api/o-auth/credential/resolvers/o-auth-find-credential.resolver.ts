/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/credential.aurora.yaml
 */
import { OAuthCredential } from '@api/graphql';
import { OAuthFindCredentialHandler } from '@app/o-auth/credential';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.credential.get')
export class OAuthFindCredentialResolver {
  constructor(private readonly handler: OAuthFindCredentialHandler) {}

  @Query('oAuthFindCredential')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<OAuthCredential> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
