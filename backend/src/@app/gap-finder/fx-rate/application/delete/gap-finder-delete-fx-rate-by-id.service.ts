/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderDrizzleFxRateRepository } from '@app/gap-finder/fx-rate';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDeleteFxRateByIdService {
  constructor(private readonly repository: GapFinderDrizzleFxRateRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const fxRate = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(fxRate.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
