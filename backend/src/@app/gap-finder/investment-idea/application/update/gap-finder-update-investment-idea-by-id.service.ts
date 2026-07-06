/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { GapFinderUpdateInvestmentIdeaByIdInput } from '@api/graphql';
import { GapFinderDrizzleInvestmentIdeaRepository } from '@app/gap-finder/investment-idea';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateInvestmentIdeaByIdService {
  constructor(private readonly repository: GapFinderDrizzleInvestmentIdeaRepository) {}

  async main(
    payload: GapFinderUpdateInvestmentIdeaByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
