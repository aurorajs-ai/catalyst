/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderCreateStudyInput, GapFinderStudy } from '@api/graphql';
import { GapFinderCreateStudyHandler } from '@app/gap-finder/study';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.study.create')
export class GapFinderCreateStudyResolver {
  constructor(private readonly handler: GapFinderCreateStudyHandler) {}

  @Mutation('gapFinderCreateStudy')
  async main(
    @Args('payload') payload: GapFinderCreateStudyInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderStudy> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
