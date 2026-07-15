/**
 * Hand-maintained — gap-finder `system-health` API surface (transports only).
 */

// 1 - export resolvers
export { GapFinderRefreshSourceHealthResolver, GapFinderSystemHealthResolver };

// 2 - import resolvers
import { GapFinderRefreshSourceHealthResolver } from './resolvers/gap-finder-refresh-source-health.resolver';
import { GapFinderSystemHealthResolver } from './resolvers/gap-finder-system-health.resolver';

export const GapFinderSystemHealthApiResolvers = [
  GapFinderSystemHealthResolver,
  GapFinderRefreshSourceHealthResolver,
];
