/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
 */
// 1 - export DTOs
export { CommonAdministrativeAreaLevel3Dto } from './dto/common-administrative-area-level-3.dto.js';
export { CommonCreateAdministrativeAreaLevel3Dto } from './dto/common-create-administrative-area-level-3.dto.js';
export { CommonUpdateAdministrativeAreaLevel3ByIdDto } from './dto/common-update-administrative-area-level-3-by-id.dto.js';
export { CommonUpdateAdministrativeAreasLevel3Dto } from './dto/common-update-administrative-areas-level-3.dto.js';

// 2 - export controllers
export {
  CommonCreateAdministrativeAreaLevel3Controller,
  CommonCreateAdministrativeAreasLevel3Controller,
  CommonDeleteAdministrativeAreaLevel3ByIdController,
  CommonFindAdministrativeAreaLevel3ByIdController,
  CommonFindAdministrativeAreaLevel3Controller,
  CommonGetAdministrativeAreasLevel3Controller,
  CommonPaginateAdministrativeAreasLevel3Controller,
  CommonUpdateAdministrativeAreaLevel3ByIdController,
};

// 3 - export resolvers
export {
  CommonCreateAdministrativeAreaLevel3Resolver,
  CommonCreateAdministrativeAreasLevel3Resolver,
  CommonDeleteAdministrativeAreaLevel3ByIdResolver,
  CommonFindAdministrativeAreaLevel3ByIdResolver,
  CommonFindAdministrativeAreaLevel3Resolver,
  CommonGetAdministrativeAreasLevel3Resolver,
  CommonPaginateAdministrativeAreasLevel3Resolver,
  CommonUpdateAdministrativeAreaLevel3ByIdResolver,
};

// 4 - import controllers
import { CommonCreateAdministrativeAreaLevel3Controller } from './controllers/common-create-administrative-area-level-3.controller.js';
import { CommonCreateAdministrativeAreasLevel3Controller } from './controllers/common-create-administrative-areas-level-3.controller.js';
import { CommonDeleteAdministrativeAreaLevel3ByIdController } from './controllers/common-delete-administrative-area-level-3-by-id.controller.js';
import { CommonFindAdministrativeAreaLevel3ByIdController } from './controllers/common-find-administrative-area-level-3-by-id.controller.js';
import { CommonFindAdministrativeAreaLevel3Controller } from './controllers/common-find-administrative-area-level-3.controller.js';
import { CommonGetAdministrativeAreasLevel3Controller } from './controllers/common-get-administrative-areas-level-3.controller.js';
import { CommonPaginateAdministrativeAreasLevel3Controller } from './controllers/common-paginate-administrative-areas-level-3.controller.js';
import { CommonUpdateAdministrativeAreaLevel3ByIdController } from './controllers/common-update-administrative-area-level-3-by-id.controller.js';

// 5 - import resolvers
import { CommonCreateAdministrativeAreaLevel3Resolver } from './resolvers/common-create-administrative-area-level-3.resolver.js';
import { CommonCreateAdministrativeAreasLevel3Resolver } from './resolvers/common-create-administrative-areas-level-3.resolver.js';
import { CommonDeleteAdministrativeAreaLevel3ByIdResolver } from './resolvers/common-delete-administrative-area-level-3-by-id.resolver.js';
import { CommonFindAdministrativeAreaLevel3ByIdResolver } from './resolvers/common-find-administrative-area-level-3-by-id.resolver.js';
import { CommonFindAdministrativeAreaLevel3Resolver } from './resolvers/common-find-administrative-area-level-3.resolver.js';
import { CommonGetAdministrativeAreasLevel3Resolver } from './resolvers/common-get-administrative-areas-level-3.resolver.js';
import { CommonPaginateAdministrativeAreasLevel3Resolver } from './resolvers/common-paginate-administrative-areas-level-3.resolver.js';
import { CommonUpdateAdministrativeAreaLevel3ByIdResolver } from './resolvers/common-update-administrative-area-level-3-by-id.resolver.js';

export const CommonAdministrativeAreaLevel3ApiControllers = [
  CommonCreateAdministrativeAreaLevel3Controller,
  CommonCreateAdministrativeAreasLevel3Controller,
  CommonPaginateAdministrativeAreasLevel3Controller,
  CommonGetAdministrativeAreasLevel3Controller,
  CommonFindAdministrativeAreaLevel3ByIdController,
  CommonFindAdministrativeAreaLevel3Controller,
  CommonUpdateAdministrativeAreaLevel3ByIdController,
  CommonDeleteAdministrativeAreaLevel3ByIdController,
];

export const CommonAdministrativeAreaLevel3ApiResolvers = [
  CommonCreateAdministrativeAreaLevel3Resolver,
  CommonCreateAdministrativeAreasLevel3Resolver,
  CommonPaginateAdministrativeAreasLevel3Resolver,
  CommonGetAdministrativeAreasLevel3Resolver,
  CommonFindAdministrativeAreaLevel3ByIdResolver,
  CommonFindAdministrativeAreaLevel3Resolver,
  CommonUpdateAdministrativeAreaLevel3ByIdResolver,
  CommonDeleteAdministrativeAreaLevel3ByIdResolver,
];
