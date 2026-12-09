/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-1.module.yaml
 */
// 1 - export DTOs
export { CommonAdministrativeAreaLevel1Dto } from './dto/common-administrative-area-level-1.dto.js';
export { CommonCreateAdministrativeAreaLevel1Dto } from './dto/common-create-administrative-area-level-1.dto.js';
export { CommonUpdateAdministrativeAreaLevel1ByIdDto } from './dto/common-update-administrative-area-level-1-by-id.dto.js';
export { CommonUpdateAdministrativeAreasLevel1Dto } from './dto/common-update-administrative-areas-level-1.dto.js';

// 2 - export controllers
export {
  CommonCreateAdministrativeAreaLevel1Controller,
  CommonCreateAdministrativeAreasLevel1Controller,
  CommonDeleteAdministrativeAreaLevel1ByIdController,
  CommonFindAdministrativeAreaLevel1ByIdController,
  CommonFindAdministrativeAreaLevel1Controller,
  CommonGetAdministrativeAreasLevel1Controller,
  CommonPaginateAdministrativeAreasLevel1Controller,
  CommonUpdateAdministrativeAreaLevel1ByIdController,
};

// 3 - export resolvers
export {
  CommonCreateAdministrativeAreaLevel1Resolver,
  CommonCreateAdministrativeAreasLevel1Resolver,
  CommonDeleteAdministrativeAreaLevel1ByIdResolver,
  CommonFindAdministrativeAreaLevel1ByIdResolver,
  CommonFindAdministrativeAreaLevel1Resolver,
  CommonGetAdministrativeAreasLevel1Resolver,
  CommonPaginateAdministrativeAreasLevel1Resolver,
  CommonUpdateAdministrativeAreaLevel1ByIdResolver,
};

// 4 - import controllers
import { CommonCreateAdministrativeAreaLevel1Controller } from './controllers/common-create-administrative-area-level-1.controller.js';
import { CommonCreateAdministrativeAreasLevel1Controller } from './controllers/common-create-administrative-areas-level-1.controller.js';
import { CommonDeleteAdministrativeAreaLevel1ByIdController } from './controllers/common-delete-administrative-area-level-1-by-id.controller.js';
import { CommonFindAdministrativeAreaLevel1ByIdController } from './controllers/common-find-administrative-area-level-1-by-id.controller.js';
import { CommonFindAdministrativeAreaLevel1Controller } from './controllers/common-find-administrative-area-level-1.controller.js';
import { CommonGetAdministrativeAreasLevel1Controller } from './controllers/common-get-administrative-areas-level-1.controller.js';
import { CommonPaginateAdministrativeAreasLevel1Controller } from './controllers/common-paginate-administrative-areas-level-1.controller.js';
import { CommonUpdateAdministrativeAreaLevel1ByIdController } from './controllers/common-update-administrative-area-level-1-by-id.controller.js';

// 5 - import resolvers
import { CommonCreateAdministrativeAreaLevel1Resolver } from './resolvers/common-create-administrative-area-level-1.resolver.js';
import { CommonCreateAdministrativeAreasLevel1Resolver } from './resolvers/common-create-administrative-areas-level-1.resolver.js';
import { CommonDeleteAdministrativeAreaLevel1ByIdResolver } from './resolvers/common-delete-administrative-area-level-1-by-id.resolver.js';
import { CommonFindAdministrativeAreaLevel1ByIdResolver } from './resolvers/common-find-administrative-area-level-1-by-id.resolver.js';
import { CommonFindAdministrativeAreaLevel1Resolver } from './resolvers/common-find-administrative-area-level-1.resolver.js';
import { CommonGetAdministrativeAreasLevel1Resolver } from './resolvers/common-get-administrative-areas-level-1.resolver.js';
import { CommonPaginateAdministrativeAreasLevel1Resolver } from './resolvers/common-paginate-administrative-areas-level-1.resolver.js';
import { CommonUpdateAdministrativeAreaLevel1ByIdResolver } from './resolvers/common-update-administrative-area-level-1-by-id.resolver.js';

export const CommonAdministrativeAreaLevel1ApiControllers = [
  CommonCreateAdministrativeAreaLevel1Controller,
  CommonCreateAdministrativeAreasLevel1Controller,
  CommonPaginateAdministrativeAreasLevel1Controller,
  CommonGetAdministrativeAreasLevel1Controller,
  CommonFindAdministrativeAreaLevel1ByIdController,
  CommonFindAdministrativeAreaLevel1Controller,
  CommonUpdateAdministrativeAreaLevel1ByIdController,
  CommonDeleteAdministrativeAreaLevel1ByIdController,
];

export const CommonAdministrativeAreaLevel1ApiResolvers = [
  CommonCreateAdministrativeAreaLevel1Resolver,
  CommonCreateAdministrativeAreasLevel1Resolver,
  CommonPaginateAdministrativeAreasLevel1Resolver,
  CommonGetAdministrativeAreasLevel1Resolver,
  CommonFindAdministrativeAreaLevel1ByIdResolver,
  CommonFindAdministrativeAreaLevel1Resolver,
  CommonUpdateAdministrativeAreaLevel1ByIdResolver,
  CommonDeleteAdministrativeAreaLevel1ByIdResolver,
];
