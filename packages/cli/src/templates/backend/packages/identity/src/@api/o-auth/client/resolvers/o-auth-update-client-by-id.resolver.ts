/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/client.module.yaml
 */
import { OAuthClient, OAuthUpdateClientByIdInput } from '@api/graphql.js';
import { OAuthUpdateClientByIdHandler } from '@app/o-auth/client/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.client.update')
export class OAuthUpdateClientByIdResolver {
  constructor(private readonly handler: OAuthUpdateClientByIdHandler) {}

  @Mutation('oAuthUpdateClientById')
  async main(
    @Args('payload') payload: OAuthUpdateClientByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<OAuthClient> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
