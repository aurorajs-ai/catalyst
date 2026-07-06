/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderStudy } from '@api/graphql';
import {
  GapFinderDeleteStudyByIdService,
  GapFinderFindStudyByIdService,
} from '@app/gap-finder/study';
import { GapFinderStudyFieldSchema } from '@app/gap-finder/study/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteStudyByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeleteStudyByIdService,
    private readonly findByIdService: GapFinderFindStudyByIdService,
  ) {}

  @EmitEvent('gapFinder.study.deleted')
  @Format(GapFinderStudyFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderStudy> {
    const study = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!study) {
      throw new NotFoundException(`GapFinderStudy with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return study;
  }
}
