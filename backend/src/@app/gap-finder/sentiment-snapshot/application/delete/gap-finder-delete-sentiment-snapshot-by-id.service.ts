/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { GapFinderDrizzleSentimentSnapshotRepository } from '@app/gap-finder/sentiment-snapshot';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDeleteSentimentSnapshotByIdService {
  constructor(private readonly repository: GapFinderDrizzleSentimentSnapshotRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const sentimentSnapshot = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(sentimentSnapshot.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
