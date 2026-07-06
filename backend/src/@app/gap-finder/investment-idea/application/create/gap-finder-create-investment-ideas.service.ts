/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { GapFinderCreateInvestmentIdeaInput } from '@api/graphql';
import { GapFinderDrizzleInvestmentIdeaRepository } from '@app/gap-finder/investment-idea';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderCreateInvestmentIdeasService {
  constructor(private readonly repository: GapFinderDrizzleInvestmentIdeaRepository) {}

  async main(
    payload: GapFinderCreateInvestmentIdeaInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
