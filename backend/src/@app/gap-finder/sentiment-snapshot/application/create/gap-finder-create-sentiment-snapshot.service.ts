/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { GapFinderCreateSentimentSnapshotInput } from '@api/graphql';
import { GapFinderDrizzleSentimentSnapshotRepository } from '@app/gap-finder/sentiment-snapshot';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderCreateSentimentSnapshotService {
  constructor(private readonly repository: GapFinderDrizzleSentimentSnapshotRepository) {}

  async main(
    payload: GapFinderCreateSentimentSnapshotInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
