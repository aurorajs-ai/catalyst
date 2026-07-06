/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { GapFinderAiUsage, GapFinderCreateAiUsageInput } from '@api/graphql';
import { GapFinderCreateAiUsageHandler } from '@app/gap-finder/ai-usage';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.aiUsage.create')
export class GapFinderCreateAiUsageResolver {
  constructor(private readonly handler: GapFinderCreateAiUsageHandler) {}

  @Mutation('gapFinderCreateAiUsage')
  async main(
    @Args('payload') payload: GapFinderCreateAiUsageInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderAiUsage> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
