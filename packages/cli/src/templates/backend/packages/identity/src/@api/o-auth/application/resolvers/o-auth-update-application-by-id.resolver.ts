/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/application.module.yaml
 */
import { OAuthApplication, OAuthUpdateApplicationByIdInput } from '@api/graphql.js';
import { OAuthUpdateApplicationByIdHandler } from '@app/o-auth/application/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.application.update')
export class OAuthUpdateApplicationByIdResolver {
  constructor(private readonly handler: OAuthUpdateApplicationByIdHandler) {}

  @Mutation('oAuthUpdateApplicationById')
  async main(
    @Args('payload') payload: OAuthUpdateApplicationByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<OAuthApplication> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
