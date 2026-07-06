/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderDrizzlePositionRepository } from '@app/gap-finder/position';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDeletePositionByIdService {
  constructor(private readonly repository: GapFinderDrizzlePositionRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const position = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(position.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
