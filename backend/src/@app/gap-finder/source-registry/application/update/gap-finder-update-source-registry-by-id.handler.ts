/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { GapFinderSourceRegistry, GapFinderUpdateSourceRegistryByIdInput } from '@api/graphql';
import {
  GapFinderFindSourceRegistryByIdService,
  GapFinderUpdateSourceRegistryByIdService,
} from '@app/gap-finder/source-registry';
import { GapFinderSourceRegistryFieldSchema } from '@app/gap-finder/source-registry/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateSourceRegistryByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdateSourceRegistryByIdService,
    private readonly findByIdService: GapFinderFindSourceRegistryByIdService,
  ) {}

  @EmitEvent('gapFinder.sourceRegistry.updated')
  @ApplySchema(GapFinderSourceRegistryFieldSchema)
  async main(
    payload: GapFinderUpdateSourceRegistryByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderSourceRegistry> {
    const sourceRegistry = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!sourceRegistry) {
      throw new NotFoundException(`GapFinderSourceRegistry with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, sourceRegistry);

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
