/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderStudyRun, GapFinderUpdateStudyRunsInput } from '@api/graphql';
import { GapFinderUpdateStudyRunsHandler } from '@app/gap-finder/study-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.studyRun.update')
export class GapFinderUpdateStudyRunsResolver {
  constructor(private readonly handler: GapFinderUpdateStudyRunsHandler) {}

  @Mutation('gapFinderUpdateStudyRuns')
  async main(
    @Args('payload') payload: GapFinderUpdateStudyRunsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderStudyRun[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
