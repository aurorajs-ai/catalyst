/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderStudy, GapFinderUpdateStudiesInput } from '@api/graphql';
import { GapFinderGetStudiesService, GapFinderUpdateStudiesService } from '@app/gap-finder/study';
import { GapFinderStudyFieldSchema } from '@app/gap-finder/study/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateStudiesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: GapFinderUpdateStudiesService,
    private readonly getService: GapFinderGetStudiesService,
  ) {}

  @EmitEvent('gapFinder.study.updated')
  @ApplySchema(GapFinderStudyFieldSchema)
  async main(
    payload: GapFinderUpdateStudiesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderStudy[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
