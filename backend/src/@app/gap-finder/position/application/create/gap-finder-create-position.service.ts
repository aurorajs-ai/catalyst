/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderCreatePositionInput } from '@api/graphql';
import { GapFinderDrizzlePositionRepository } from '@app/gap-finder/position';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderCreatePositionService {
  constructor(private readonly repository: GapFinderDrizzlePositionRepository) {}

  async main(payload: GapFinderCreatePositionInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
