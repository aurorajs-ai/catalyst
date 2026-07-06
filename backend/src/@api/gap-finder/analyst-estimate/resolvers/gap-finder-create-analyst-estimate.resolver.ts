/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { GapFinderAnalystEstimate, GapFinderCreateAnalystEstimateInput } from '@api/graphql';
import { GapFinderCreateAnalystEstimateHandler } from '@app/gap-finder/analyst-estimate';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.analystEstimate.create')
export class GapFinderCreateAnalystEstimateResolver {
  constructor(private readonly handler: GapFinderCreateAnalystEstimateHandler) {}

  @Mutation('gapFinderCreateAnalystEstimate')
  async main(
    @Args('payload') payload: GapFinderCreateAnalystEstimateInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderAnalystEstimate> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
