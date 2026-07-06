/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { GapFinderCreatePositionEventInput } from '@api/graphql';
import { GapFinderDrizzlePositionEventRepository } from '@app/gap-finder/position-event';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderCreatePositionEventService {
  constructor(private readonly repository: GapFinderDrizzlePositionEventRepository) {}

  async main(payload: GapFinderCreatePositionEventInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
