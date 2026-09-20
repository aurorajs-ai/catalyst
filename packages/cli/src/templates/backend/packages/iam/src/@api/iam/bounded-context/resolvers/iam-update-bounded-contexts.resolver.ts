/**
 * @aurora-catalyst-generated
 * @source cliter/iam/bounded-context.aurora.yaml
 */
import { IamBoundedContext, IamUpdateBoundedContextsInput } from '@api/graphql.js';
import { IamUpdateBoundedContextsHandler } from '@app/iam/bounded-context/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.boundedContext.update')
export class IamUpdateBoundedContextsResolver {
  constructor(private readonly handler: IamUpdateBoundedContextsHandler) {}

  @Mutation('iamUpdateBoundedContexts')
  async main(
    @Args('payload') payload: IamUpdateBoundedContextsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<IamBoundedContext[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
