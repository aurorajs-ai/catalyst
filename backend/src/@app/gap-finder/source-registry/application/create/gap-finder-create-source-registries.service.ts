/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { GapFinderCreateSourceRegistryInput } from '@api/graphql';
import { GapFinderDrizzleSourceRegistryRepository } from '@app/gap-finder/source-registry';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderCreateSourceRegistriesService {
  constructor(private readonly repository: GapFinderDrizzleSourceRegistryRepository) {}

  async main(
    payload: GapFinderCreateSourceRegistryInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
