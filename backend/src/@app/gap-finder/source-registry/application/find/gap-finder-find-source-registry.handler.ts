/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { GapFinderSourceRegistry } from '@api/graphql';
import { GapFinderFindSourceRegistryService } from '@app/gap-finder/source-registry';
import { GapFinderSourceRegistryFieldSchema } from '@app/gap-finder/source-registry/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindSourceRegistryHandler {
  constructor(private readonly findService: GapFinderFindSourceRegistryService) {}

  @Format(GapFinderSourceRegistryFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderSourceRegistry> {
    const sourceRegistry = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!sourceRegistry) {
      throw new NotFoundException(`GapFinderSourceRegistry not found`);
    }

    return sourceRegistry;
  }
}
