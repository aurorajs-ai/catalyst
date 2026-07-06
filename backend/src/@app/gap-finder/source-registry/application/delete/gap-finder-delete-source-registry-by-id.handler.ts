/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { GapFinderSourceRegistry } from '@api/graphql';
import {
  GapFinderDeleteSourceRegistryByIdService,
  GapFinderFindSourceRegistryByIdService,
} from '@app/gap-finder/source-registry';
import { GapFinderSourceRegistryFieldSchema } from '@app/gap-finder/source-registry/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteSourceRegistryByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeleteSourceRegistryByIdService,
    private readonly findByIdService: GapFinderFindSourceRegistryByIdService,
  ) {}

  @EmitEvent('gapFinder.sourceRegistry.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return sourceRegistry;
  }
}
