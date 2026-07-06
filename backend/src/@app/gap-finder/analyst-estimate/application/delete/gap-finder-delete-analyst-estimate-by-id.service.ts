/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { GapFinderDrizzleAnalystEstimateRepository } from '@app/gap-finder/analyst-estimate';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDeleteAnalystEstimateByIdService {
  constructor(private readonly repository: GapFinderDrizzleAnalystEstimateRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const analystEstimate = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(analystEstimate.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
