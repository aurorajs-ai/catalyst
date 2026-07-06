/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { GapFinderAiUsage, GapFinderUpdateAiUsageByIdInput } from '@api/graphql';
import { GapFinderUpdateAiUsageByIdHandler } from '@app/gap-finder/ai-usage';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.aiUsage.update')
export class GapFinderUpdateAiUsageByIdResolver {
  constructor(private readonly handler: GapFinderUpdateAiUsageByIdHandler) {}

  @Mutation('gapFinderUpdateAiUsageById')
  async main(
    @Args('payload') payload: GapFinderUpdateAiUsageByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderAiUsage> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
