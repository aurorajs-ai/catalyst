/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { GapFinderSourceRegistry, GapFinderUpdateSourceRegistriesInput } from '@api/graphql';
import {
  GapFinderGetSourceRegistriesService,
  GapFinderUpdateSourceRegistriesService,
} from '@app/gap-finder/source-registry';
import { GapFinderSourceRegistryFieldSchema } from '@app/gap-finder/source-registry/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateSourceRegistriesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: GapFinderUpdateSourceRegistriesService,
    private readonly getService: GapFinderGetSourceRegistriesService,
  ) {}

  @EmitEvent('gapFinder.sourceRegistry.updated')
  @ApplySchema(GapFinderSourceRegistryFieldSchema)
  async main(
    payload: GapFinderUpdateSourceRegistriesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderSourceRegistry[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
