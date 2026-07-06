/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { GapFinderDrizzleSourceRegistryRepository } from '@app/gap-finder/source-registry';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDeleteSourceRegistriesService {
  constructor(private readonly repository: GapFinderDrizzleSourceRegistryRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const sourceRegistries = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (sourceRegistries.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
