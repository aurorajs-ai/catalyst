/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderCreateStudyInput } from '@api/graphql';
import { GapFinderCreateStudiesHandler } from '@app/gap-finder/study';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.study.create')
export class GapFinderCreateStudiesResolver {
  constructor(private readonly handler: GapFinderCreateStudiesHandler) {}

  @Mutation('gapFinderCreateStudies')
  async main(
    @Args('payload') payload: GapFinderCreateStudyInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
