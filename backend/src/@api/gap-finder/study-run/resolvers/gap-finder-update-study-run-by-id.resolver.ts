/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderStudyRun, GapFinderUpdateStudyRunByIdInput } from '@api/graphql';
import { GapFinderUpdateStudyRunByIdHandler } from '@app/gap-finder/study-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.studyRun.update')
export class GapFinderUpdateStudyRunByIdResolver {
  constructor(private readonly handler: GapFinderUpdateStudyRunByIdHandler) {}

  @Mutation('gapFinderUpdateStudyRunById')
  async main(
    @Args('payload') payload: GapFinderUpdateStudyRunByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderStudyRun> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
