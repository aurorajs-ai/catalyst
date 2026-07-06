/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderStudy, GapFinderUpdateStudyByIdInput } from '@api/graphql';
import { GapFinderUpdateStudyByIdHandler } from '@app/gap-finder/study';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.study.update')
export class GapFinderUpdateStudyByIdResolver {
  constructor(private readonly handler: GapFinderUpdateStudyByIdHandler) {}

  @Mutation('gapFinderUpdateStudyById')
  async main(
    @Args('payload') payload: GapFinderUpdateStudyByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderStudy> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
