/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderCreateStudyRunInput } from '@api/graphql';
import { GapFinderCreateStudyRunsHandler } from '@app/gap-finder/study-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.studyRun.create')
export class GapFinderCreateStudyRunsResolver {
  constructor(private readonly handler: GapFinderCreateStudyRunsHandler) {}

  @Mutation('gapFinderCreateStudyRuns')
  async main(
    @Args('payload') payload: GapFinderCreateStudyRunInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
