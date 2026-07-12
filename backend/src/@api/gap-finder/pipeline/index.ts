/**
 * Hand-maintained — gap-finder study-pipeline API surface (transports only).
 */

// 1 - export resolvers
export { GapFinderLaunchStudyResolver, GapFinderValidateTickerResolver, GapFinderPeersPreviewResolver };

// 2 - import resolvers
import { GapFinderLaunchStudyResolver } from './resolvers/gap-finder-launch-study.resolver';
import { GapFinderPeersPreviewResolver } from './resolvers/gap-finder-peers-preview.resolver';
import { GapFinderValidateTickerResolver } from './resolvers/gap-finder-validate-ticker.resolver';

export const GapFinderPipelineApiResolvers = [
  GapFinderLaunchStudyResolver,
  GapFinderValidateTickerResolver,
  GapFinderPeersPreviewResolver,
];
