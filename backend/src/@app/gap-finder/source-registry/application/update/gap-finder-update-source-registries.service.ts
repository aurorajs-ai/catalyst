/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { GapFinderUpdateSourceRegistriesInput } from '@api/graphql';
import { GapFinderDrizzleSourceRegistryRepository } from '@app/gap-finder/source-registry';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateSourceRegistriesService {
  constructor(private readonly repository: GapFinderDrizzleSourceRegistryRepository) {}

  async main(
    payload: GapFinderUpdateSourceRegistriesInput,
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
