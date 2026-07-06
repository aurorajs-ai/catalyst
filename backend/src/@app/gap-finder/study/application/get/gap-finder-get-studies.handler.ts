/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderStudy } from '@api/graphql';
import { GapFinderGetStudiesService } from '@app/gap-finder/study';
import { GapFinderStudyFieldSchema } from '@app/gap-finder/study/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderGetStudiesHandler {
  constructor(private readonly getService: GapFinderGetStudiesService) {}

  @Format(GapFinderStudyFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderStudy[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
