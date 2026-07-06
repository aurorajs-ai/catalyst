/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { GapFinderCreateSourceRegistryInput } from '@api/graphql';
import { GapFinderCreateSourceRegistriesService } from '@app/gap-finder/source-registry';
import { GapFinderSourceRegistryFieldSchema } from '@app/gap-finder/source-registry/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateSourceRegistriesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateSourceRegistriesService,
  ) {}

  @EmitEvent('gapFinder.sourceRegistry.created', { returnInputPayload: true })
  @ApplySchema(GapFinderSourceRegistryFieldSchema)
  async main(
    payload: GapFinderCreateSourceRegistryInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
