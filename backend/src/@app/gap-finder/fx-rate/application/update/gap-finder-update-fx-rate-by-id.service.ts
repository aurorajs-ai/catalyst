/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderUpdateFxRateByIdInput } from '@api/graphql';
import { GapFinderDrizzleFxRateRepository } from '@app/gap-finder/fx-rate';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateFxRateByIdService {
  constructor(private readonly repository: GapFinderDrizzleFxRateRepository) {}

  async main(
    payload: GapFinderUpdateFxRateByIdInput,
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
