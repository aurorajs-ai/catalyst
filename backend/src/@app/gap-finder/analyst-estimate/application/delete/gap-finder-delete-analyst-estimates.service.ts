/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { GapFinderDrizzleAnalystEstimateRepository } from '@app/gap-finder/analyst-estimate';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDeleteAnalystEstimatesService {
  constructor(private readonly repository: GapFinderDrizzleAnalystEstimateRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const analystEstimates = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (analystEstimates.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
