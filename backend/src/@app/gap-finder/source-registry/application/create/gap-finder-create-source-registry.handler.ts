/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { GapFinderCreateSourceRegistryInput, GapFinderSourceRegistry } from '@api/graphql';
import {
  GapFinderCreateSourceRegistryService,
  GapFinderFindSourceRegistryByIdService,
} from '@app/gap-finder/source-registry';
import { GapFinderSourceRegistryFieldSchema } from '@app/gap-finder/source-registry/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateSourceRegistryHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateSourceRegistryService,
    private readonly findByIdService: GapFinderFindSourceRegistryByIdService,
  ) {}

  @EmitEvent('gapFinder.sourceRegistry.created')
  @ApplySchema(GapFinderSourceRegistryFieldSchema)
  async main(
    payload: GapFinderCreateSourceRegistryInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderSourceRegistry> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
