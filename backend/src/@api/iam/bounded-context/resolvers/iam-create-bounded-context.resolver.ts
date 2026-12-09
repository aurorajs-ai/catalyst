/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/bounded-context.module.yaml
 */
import { IamBoundedContext, IamCreateBoundedContextInput } from '@api/graphql.js';
import { IamCreateBoundedContextHandler } from '@app/iam/bounded-context/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.boundedContext.create')
export class IamCreateBoundedContextResolver {
  constructor(private readonly handler: IamCreateBoundedContextHandler) {}

  @Mutation('iamCreateBoundedContext')
  async main(
    @Args('payload') payload: IamCreateBoundedContextInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<IamBoundedContext> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
