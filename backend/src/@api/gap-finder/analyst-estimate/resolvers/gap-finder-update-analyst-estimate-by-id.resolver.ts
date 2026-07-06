/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { GapFinderAnalystEstimate, GapFinderUpdateAnalystEstimateByIdInput } from '@api/graphql';
import { GapFinderUpdateAnalystEstimateByIdHandler } from '@app/gap-finder/analyst-estimate';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.analystEstimate.update')
export class GapFinderUpdateAnalystEstimateByIdResolver {
  constructor(private readonly handler: GapFinderUpdateAnalystEstimateByIdHandler) {}

  @Mutation('gapFinderUpdateAnalystEstimateById')
  async main(
    @Args('payload') payload: GapFinderUpdateAnalystEstimateByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderAnalystEstimate> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
