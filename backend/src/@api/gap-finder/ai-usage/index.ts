/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderAiUsageDto } from './dto/gap-finder-ai-usage.dto';
export { GapFinderCreateAiUsageDto } from './dto/gap-finder-create-ai-usage.dto';
export { GapFinderUpdateAiUsageByIdDto } from './dto/gap-finder-update-ai-usage-by-id.dto';
export { GapFinderUpdateAiUsagesDto } from './dto/gap-finder-update-ai-usages.dto';

// 2 - export controllers
export {
  GapFinderCreateAiUsageController,
  GapFinderDeleteAiUsageByIdController,
  GapFinderDeleteAiUsagesController,
  GapFinderFindAiUsageByIdController,
  GapFinderFindAiUsageController,
  GapFinderGetAiUsagesController,
  GapFinderPaginateAiUsagesController,
  GapFinderUpdateAiUsageByIdController,
};

// 3 - export resolvers
export {
  GapFinderCreateAiUsageResolver,
  GapFinderDeleteAiUsageByIdResolver,
  GapFinderDeleteAiUsagesResolver,
  GapFinderFindAiUsageByIdResolver,
  GapFinderFindAiUsageResolver,
  GapFinderGetAiUsagesResolver,
  GapFinderPaginateAiUsagesResolver,
  GapFinderUpdateAiUsageByIdResolver,
};

// 4 - import controllers
import { GapFinderCreateAiUsageController } from './controllers/gap-finder-create-ai-usage.controller';
import { GapFinderDeleteAiUsageByIdController } from './controllers/gap-finder-delete-ai-usage-by-id.controller';
import { GapFinderDeleteAiUsagesController } from './controllers/gap-finder-delete-ai-usages.controller';
import { GapFinderFindAiUsageByIdController } from './controllers/gap-finder-find-ai-usage-by-id.controller';
import { GapFinderFindAiUsageController } from './controllers/gap-finder-find-ai-usage.controller';
import { GapFinderGetAiUsagesController } from './controllers/gap-finder-get-ai-usages.controller';
import { GapFinderPaginateAiUsagesController } from './controllers/gap-finder-paginate-ai-usages.controller';
import { GapFinderUpdateAiUsageByIdController } from './controllers/gap-finder-update-ai-usage-by-id.controller';

// 5 - import resolvers
import { GapFinderCreateAiUsageResolver } from './resolvers/gap-finder-create-ai-usage.resolver';
import { GapFinderDeleteAiUsageByIdResolver } from './resolvers/gap-finder-delete-ai-usage-by-id.resolver';
import { GapFinderDeleteAiUsagesResolver } from './resolvers/gap-finder-delete-ai-usages.resolver';
import { GapFinderFindAiUsageByIdResolver } from './resolvers/gap-finder-find-ai-usage-by-id.resolver';
import { GapFinderFindAiUsageResolver } from './resolvers/gap-finder-find-ai-usage.resolver';
import { GapFinderGetAiUsagesResolver } from './resolvers/gap-finder-get-ai-usages.resolver';
import { GapFinderPaginateAiUsagesResolver } from './resolvers/gap-finder-paginate-ai-usages.resolver';
import { GapFinderUpdateAiUsageByIdResolver } from './resolvers/gap-finder-update-ai-usage-by-id.resolver';

export const GapFinderAiUsageApiControllers = [
  GapFinderCreateAiUsageController,
  GapFinderPaginateAiUsagesController,
  GapFinderGetAiUsagesController,
  GapFinderFindAiUsageByIdController,
  GapFinderFindAiUsageController,
  GapFinderUpdateAiUsageByIdController,
  GapFinderDeleteAiUsageByIdController,
  GapFinderDeleteAiUsagesController,
];

export const GapFinderAiUsageApiResolvers = [
  GapFinderCreateAiUsageResolver,
  GapFinderPaginateAiUsagesResolver,
  GapFinderGetAiUsagesResolver,
  GapFinderFindAiUsageByIdResolver,
  GapFinderFindAiUsageResolver,
  GapFinderUpdateAiUsageByIdResolver,
  GapFinderDeleteAiUsageByIdResolver,
  GapFinderDeleteAiUsagesResolver,
];
