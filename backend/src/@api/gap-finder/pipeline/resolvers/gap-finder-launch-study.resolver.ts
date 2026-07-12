import {
  GapFinderLaunchStudyInput,
  GapFinderLaunchStudyResponse,
  GapFinderLaunchStudyStatusEnum,
  GapFinderStudyRunOriginEnum,
  GapFinderStudyVerdictEnum,
} from '@api/graphql';
import { LaunchStudyHandler } from '@app/gap-finder/pipeline';
import type { ExistingRecentStudy, LaunchStudyOrigin } from '@app/gap-finder/pipeline';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, HandlerMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

/**
 * Thin GraphQL transport for the launch mutation (design D2, HR-FLOWS-001). ALL business
 * logic — validation, dedupe, run creation, background dispatch — lives in
 * `LaunchStudyHandler.main`. This resolver only maps the wire shapes at the boundary.
 */
@Resolver()
@Auth('gapFinder.pipeline.create')
export class GapFinderLaunchStudyResolver {
  constructor(private readonly handler: LaunchStudyHandler) {}

  @Mutation('gapFinderLaunchStudy')
  async main(
    @Args('payload') payload: GapFinderLaunchStudyInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderLaunchStudyResponse> {
    const handlerMeta: HandlerMeta = { timezone, repositoryOptions: { auditing } };

    const response = await this.handler.main(
      {
        ticker: payload.ticker,
        origin: mapOrigin(payload.origin),
        note: payload.note ?? undefined,
        force: payload.force ?? undefined,
        peerOverrides: payload.peerOverrides
          ? {
              add: payload.peerOverrides.add ?? undefined,
              remove: payload.peerOverrides.remove ?? undefined,
            }
          : undefined,
        idempotencyKey: payload.idempotencyKey ?? undefined,
      },
      handlerMeta,
    );

    return {
      runId: response.runId,
      status: GapFinderLaunchStudyStatusEnum[response.status],
      existingRecentStudy: mapExistingRecentStudy(response.existingRecentStudy),
    };
  }
}

function mapOrigin(origin: GapFinderStudyRunOriginEnum): LaunchStudyOrigin {
  switch (origin) {
    case GapFinderStudyRunOriginEnum.MANUAL:
      return 'MANUAL';
    case GapFinderStudyRunOriginEnum.IDEA:
      return 'IDEA';
    case GapFinderStudyRunOriginEnum.SPECIAL_SITUATION:
      return 'SPECIAL_SITUATION';
    case GapFinderStudyRunOriginEnum.REQUARTERLY:
      return 'REQUARTERLY';
  }
}

function mapExistingRecentStudy(
  existingRecentStudy: ExistingRecentStudy | null,
): GapFinderLaunchStudyResponse['existingRecentStudy'] {
  if (!existingRecentStudy) {
    return null;
  }

  return {
    studyId: existingRecentStudy.studyId,
    studyDate: existingRecentStudy.studyDate,
    verdict: GapFinderStudyVerdictEnum[existingRecentStudy.verdict as keyof typeof GapFinderStudyVerdictEnum],
  };
}
