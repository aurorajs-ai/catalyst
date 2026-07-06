/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderStudy } from '@api/graphql';
import { GapFinderFindStudyService } from '@app/gap-finder/study';
import { GapFinderStudyFieldSchema } from '@app/gap-finder/study/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindStudyHandler {
  constructor(private readonly findService: GapFinderFindStudyService) {}

  @Format(GapFinderStudyFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderStudy> {
    const study = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!study) {
      throw new NotFoundException(`GapFinderStudy not found`);
    }

    return study;
  }
}
