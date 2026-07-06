/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderAiTaskConfigDto } from './dto/gap-finder-ai-task-config.dto';
export { GapFinderCreateAiTaskConfigDto } from './dto/gap-finder-create-ai-task-config.dto';
export { GapFinderUpdateAiTaskConfigByIdDto } from './dto/gap-finder-update-ai-task-config-by-id.dto';
export { GapFinderUpdateAiTaskConfigsDto } from './dto/gap-finder-update-ai-task-configs.dto';

// 2 - export controllers
export {
  GapFinderCreateAiTaskConfigController,
  GapFinderCreateAiTaskConfigsController,
  GapFinderDeleteAiTaskConfigByIdController,
  GapFinderDeleteAiTaskConfigsController,
  GapFinderFindAiTaskConfigByIdController,
  GapFinderFindAiTaskConfigController,
  GapFinderGetAiTaskConfigsController,
  GapFinderPaginateAiTaskConfigsController,
  GapFinderUpdateAiTaskConfigByIdController,
  GapFinderUpdateAiTaskConfigsController,
};

// 3 - export resolvers
export {
  GapFinderCreateAiTaskConfigResolver,
  GapFinderCreateAiTaskConfigsResolver,
  GapFinderDeleteAiTaskConfigByIdResolver,
  GapFinderDeleteAiTaskConfigsResolver,
  GapFinderFindAiTaskConfigByIdResolver,
  GapFinderFindAiTaskConfigResolver,
  GapFinderGetAiTaskConfigsResolver,
  GapFinderPaginateAiTaskConfigsResolver,
  GapFinderUpdateAiTaskConfigByIdResolver,
  GapFinderUpdateAiTaskConfigsResolver,
};

// 4 - import controllers
import { GapFinderCreateAiTaskConfigController } from './controllers/gap-finder-create-ai-task-config.controller';
import { GapFinderCreateAiTaskConfigsController } from './controllers/gap-finder-create-ai-task-configs.controller';
import { GapFinderDeleteAiTaskConfigByIdController } from './controllers/gap-finder-delete-ai-task-config-by-id.controller';
import { GapFinderDeleteAiTaskConfigsController } from './controllers/gap-finder-delete-ai-task-configs.controller';
import { GapFinderFindAiTaskConfigByIdController } from './controllers/gap-finder-find-ai-task-config-by-id.controller';
import { GapFinderFindAiTaskConfigController } from './controllers/gap-finder-find-ai-task-config.controller';
import { GapFinderGetAiTaskConfigsController } from './controllers/gap-finder-get-ai-task-configs.controller';
import { GapFinderPaginateAiTaskConfigsController } from './controllers/gap-finder-paginate-ai-task-configs.controller';
import { GapFinderUpdateAiTaskConfigByIdController } from './controllers/gap-finder-update-ai-task-config-by-id.controller';
import { GapFinderUpdateAiTaskConfigsController } from './controllers/gap-finder-update-ai-task-configs.controller';

// 5 - import resolvers
import { GapFinderCreateAiTaskConfigResolver } from './resolvers/gap-finder-create-ai-task-config.resolver';
import { GapFinderCreateAiTaskConfigsResolver } from './resolvers/gap-finder-create-ai-task-configs.resolver';
import { GapFinderDeleteAiTaskConfigByIdResolver } from './resolvers/gap-finder-delete-ai-task-config-by-id.resolver';
import { GapFinderDeleteAiTaskConfigsResolver } from './resolvers/gap-finder-delete-ai-task-configs.resolver';
import { GapFinderFindAiTaskConfigByIdResolver } from './resolvers/gap-finder-find-ai-task-config-by-id.resolver';
import { GapFinderFindAiTaskConfigResolver } from './resolvers/gap-finder-find-ai-task-config.resolver';
import { GapFinderGetAiTaskConfigsResolver } from './resolvers/gap-finder-get-ai-task-configs.resolver';
import { GapFinderPaginateAiTaskConfigsResolver } from './resolvers/gap-finder-paginate-ai-task-configs.resolver';
import { GapFinderUpdateAiTaskConfigByIdResolver } from './resolvers/gap-finder-update-ai-task-config-by-id.resolver';
import { GapFinderUpdateAiTaskConfigsResolver } from './resolvers/gap-finder-update-ai-task-configs.resolver';

export const GapFinderAiTaskConfigApiControllers = [
  GapFinderCreateAiTaskConfigController,
  GapFinderCreateAiTaskConfigsController,
  GapFinderPaginateAiTaskConfigsController,
  GapFinderGetAiTaskConfigsController,
  GapFinderFindAiTaskConfigByIdController,
  GapFinderFindAiTaskConfigController,
  GapFinderUpdateAiTaskConfigByIdController,
  GapFinderUpdateAiTaskConfigsController,
  GapFinderDeleteAiTaskConfigByIdController,
  GapFinderDeleteAiTaskConfigsController,
];

export const GapFinderAiTaskConfigApiResolvers = [
  GapFinderCreateAiTaskConfigResolver,
  GapFinderCreateAiTaskConfigsResolver,
  GapFinderPaginateAiTaskConfigsResolver,
  GapFinderGetAiTaskConfigsResolver,
  GapFinderFindAiTaskConfigByIdResolver,
  GapFinderFindAiTaskConfigResolver,
  GapFinderUpdateAiTaskConfigByIdResolver,
  GapFinderUpdateAiTaskConfigsResolver,
  GapFinderDeleteAiTaskConfigByIdResolver,
  GapFinderDeleteAiTaskConfigsResolver,
];
