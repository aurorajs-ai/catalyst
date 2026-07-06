/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { GapFinderSourceRegistry } from '@api/graphql';
import { GapFinderFindSourceRegistryByIdService } from '@app/gap-finder/source-registry';
import { GapFinderSourceRegistryFieldSchema } from '@app/gap-finder/source-registry/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindSourceRegistryByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindSourceRegistryByIdService) {}

  @Format(GapFinderSourceRegistryFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderSourceRegistry> {
    const sourceRegistry = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!sourceRegistry) {
      throw new NotFoundException(`GapFinderSourceRegistry with id: ${id}, not found`);
    }

    return sourceRegistry;
  }
}
