/**
 * Hand-maintained — gap-finder `judgment` API surface (transports only).
 */

// 1 - export resolvers
export {
  GapFinderClosePositionResolver,
  GapFinderPostMortemResolver,
  GapFinderRecordDecisionResolver,
  GapFinderSurveillanceSnapshotResolver,
};

// 2 - import resolvers
import { GapFinderClosePositionResolver } from './resolvers/gap-finder-close-position.resolver';
import { GapFinderPostMortemResolver } from './resolvers/gap-finder-post-mortem.resolver';
import { GapFinderRecordDecisionResolver } from './resolvers/gap-finder-record-decision.resolver';
import { GapFinderSurveillanceSnapshotResolver } from './resolvers/gap-finder-surveillance-snapshot.resolver';

export const GapFinderJudgmentApiResolvers = [
  GapFinderRecordDecisionResolver,
  GapFinderClosePositionResolver,
  GapFinderSurveillanceSnapshotResolver,
  GapFinderPostMortemResolver,
];
