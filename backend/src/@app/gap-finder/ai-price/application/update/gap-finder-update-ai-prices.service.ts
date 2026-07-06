/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderUpdateAiPricesInput } from '@api/graphql';
import { GapFinderDrizzleAiPriceRepository } from '@app/gap-finder/ai-price';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateAiPricesService {
  constructor(private readonly repository: GapFinderDrizzleAiPriceRepository) {}

  async main(
    payload: GapFinderUpdateAiPricesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
