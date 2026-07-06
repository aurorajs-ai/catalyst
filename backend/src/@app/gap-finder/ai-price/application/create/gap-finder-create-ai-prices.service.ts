/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderCreateAiPriceInput } from '@api/graphql';
import { GapFinderDrizzleAiPriceRepository } from '@app/gap-finder/ai-price';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderCreateAiPricesService {
  constructor(private readonly repository: GapFinderDrizzleAiPriceRepository) {}

  async main(payload: GapFinderCreateAiPriceInput[], handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
