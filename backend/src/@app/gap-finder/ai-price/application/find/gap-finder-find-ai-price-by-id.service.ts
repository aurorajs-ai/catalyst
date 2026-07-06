/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderAiPrice } from '@api/graphql';
import { GapFinderDrizzleAiPriceRepository } from '@app/gap-finder/ai-price';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderFindAiPriceByIdService {
  constructor(private readonly repository: GapFinderDrizzleAiPriceRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAiPrice> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
