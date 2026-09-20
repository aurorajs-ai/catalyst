/**
 * @aurora-catalyst-generated
 * @source cliter/iam/bounded-context.aurora.yaml
 */
import { IamCreateBoundedContextInput } from '@api/graphql.js';
import { IamCreateBoundedContextsHandler } from '@app/iam/bounded-context/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.boundedContext.create')
export class IamCreateBoundedContextsResolver {
  constructor(private readonly handler: IamCreateBoundedContextsHandler) {}

  @Mutation('iamCreateBoundedContexts')
  async main(
    @Args('payload') payload: IamCreateBoundedContextInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
