/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderStudy } from '@api/graphql';
import { GapFinderFindStudyByIdService } from '@app/gap-finder/study';
import { GapFinderStudyFieldSchema } from '@app/gap-finder/study/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindStudyByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindStudyByIdService) {}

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

    return study;
  }
}
