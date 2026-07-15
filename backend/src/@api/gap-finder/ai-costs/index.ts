/**
 * Hand-maintained — gap-finder `ai-costs` API surface (transports only).
 */

// 1 - export resolvers
export { GapFinderAiCostsResolver };

// 2 - import resolvers
import { GapFinderAiCostsResolver } from './resolvers/gap-finder-ai-costs.resolver';

export const GapFinderAiCostsApiResolvers = [GapFinderAiCostsResolver];
