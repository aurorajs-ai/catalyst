/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import {
  GapFinderSentimentSnapshot,
  GapFinderUpdateSentimentSnapshotByIdInput,
} from '@api/graphql';
import { GapFinderUpdateSentimentSnapshotByIdHandler } from '@app/gap-finder/sentiment-snapshot';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.sentimentSnapshot.update')
export class GapFinderUpdateSentimentSnapshotByIdResolver {
  constructor(private readonly handler: GapFinderUpdateSentimentSnapshotByIdHandler) {}

  @Mutation('gapFinderUpdateSentimentSnapshotById')
  async main(
    @Args('payload') payload: GapFinderUpdateSentimentSnapshotByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderSentimentSnapshot> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
