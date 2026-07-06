/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderCreateStudyRunInput, GapFinderStudyRun } from '@api/graphql';
import { GapFinderCreateStudyRunHandler } from '@app/gap-finder/study-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.studyRun.create')
export class GapFinderCreateStudyRunResolver {
  constructor(private readonly handler: GapFinderCreateStudyRunHandler) {}

  @Mutation('gapFinderCreateStudyRun')
  async main(
    @Args('payload') payload: GapFinderCreateStudyRunInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderStudyRun> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
