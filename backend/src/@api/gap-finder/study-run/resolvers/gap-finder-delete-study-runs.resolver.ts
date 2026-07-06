/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderStudyRun } from '@api/graphql';
import { GapFinderDeleteStudyRunsHandler } from '@app/gap-finder/study-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.studyRun.delete')
export class GapFinderDeleteStudyRunsResolver {
  constructor(private readonly handler: GapFinderDeleteStudyRunsHandler) {}

  @Mutation('gapFinderDeleteStudyRuns')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderStudyRun[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
