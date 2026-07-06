/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { GapFinderCreateSentimentSnapshotInput, GapFinderSentimentSnapshot } from '@api/graphql';
import { GapFinderCreateSentimentSnapshotHandler } from '@app/gap-finder/sentiment-snapshot';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.sentimentSnapshot.create')
export class GapFinderCreateSentimentSnapshotResolver {
  constructor(private readonly handler: GapFinderCreateSentimentSnapshotHandler) {}

  @Mutation('gapFinderCreateSentimentSnapshot')
  async main(
    @Args('payload') payload: GapFinderCreateSentimentSnapshotInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderSentimentSnapshot> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
