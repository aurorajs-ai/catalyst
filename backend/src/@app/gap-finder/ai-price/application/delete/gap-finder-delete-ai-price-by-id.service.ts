/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderDrizzleAiPriceRepository } from '@app/gap-finder/ai-price';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDeleteAiPriceByIdService {
  constructor(private readonly repository: GapFinderDrizzleAiPriceRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const aiPrice = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(aiPrice.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
