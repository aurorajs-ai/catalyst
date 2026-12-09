/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
 */
// 1 - export DTOs
export { CommonAdministrativeAreaLevel2Dto } from './dto/common-administrative-area-level-2.dto.js';
export { CommonCreateAdministrativeAreaLevel2Dto } from './dto/common-create-administrative-area-level-2.dto.js';
export { CommonUpdateAdministrativeAreaLevel2ByIdDto } from './dto/common-update-administrative-area-level-2-by-id.dto.js';
export { CommonUpdateAdministrativeAreasLevel2Dto } from './dto/common-update-administrative-areas-level-2.dto.js';

// 2 - export controllers
export {
  CommonCreateAdministrativeAreaLevel2Controller,
  CommonCreateAdministrativeAreasLevel2Controller,
  CommonDeleteAdministrativeAreaLevel2ByIdController,
  CommonFindAdministrativeAreaLevel2ByIdController,
  CommonFindAdministrativeAreaLevel2Controller,
  CommonGetAdministrativeAreasLevel2Controller,
  CommonPaginateAdministrativeAreasLevel2Controller,
  CommonUpdateAdministrativeAreaLevel2ByIdController,
};

// 3 - export resolvers
export {
  CommonCreateAdministrativeAreaLevel2Resolver,
  CommonCreateAdministrativeAreasLevel2Resolver,
  CommonDeleteAdministrativeAreaLevel2ByIdResolver,
  CommonFindAdministrativeAreaLevel2ByIdResolver,
  CommonFindAdministrativeAreaLevel2Resolver,
  CommonGetAdministrativeAreasLevel2Resolver,
  CommonPaginateAdministrativeAreasLevel2Resolver,
  CommonUpdateAdministrativeAreaLevel2ByIdResolver,
};

// 4 - import controllers
import { CommonCreateAdministrativeAreaLevel2Controller } from './controllers/common-create-administrative-area-level-2.controller.js';
import { CommonCreateAdministrativeAreasLevel2Controller } from './controllers/common-create-administrative-areas-level-2.controller.js';
import { CommonDeleteAdministrativeAreaLevel2ByIdController } from './controllers/common-delete-administrative-area-level-2-by-id.controller.js';
import { CommonFindAdministrativeAreaLevel2ByIdController } from './controllers/common-find-administrative-area-level-2-by-id.controller.js';
import { CommonFindAdministrativeAreaLevel2Controller } from './controllers/common-find-administrative-area-level-2.controller.js';
import { CommonGetAdministrativeAreasLevel2Controller } from './controllers/common-get-administrative-areas-level-2.controller.js';
import { CommonPaginateAdministrativeAreasLevel2Controller } from './controllers/common-paginate-administrative-areas-level-2.controller.js';
import { CommonUpdateAdministrativeAreaLevel2ByIdController } from './controllers/common-update-administrative-area-level-2-by-id.controller.js';

// 5 - import resolvers
import { CommonCreateAdministrativeAreaLevel2Resolver } from './resolvers/common-create-administrative-area-level-2.resolver.js';
import { CommonCreateAdministrativeAreasLevel2Resolver } from './resolvers/common-create-administrative-areas-level-2.resolver.js';
import { CommonDeleteAdministrativeAreaLevel2ByIdResolver } from './resolvers/common-delete-administrative-area-level-2-by-id.resolver.js';
import { CommonFindAdministrativeAreaLevel2ByIdResolver } from './resolvers/common-find-administrative-area-level-2-by-id.resolver.js';
import { CommonFindAdministrativeAreaLevel2Resolver } from './resolvers/common-find-administrative-area-level-2.resolver.js';
import { CommonGetAdministrativeAreasLevel2Resolver } from './resolvers/common-get-administrative-areas-level-2.resolver.js';
import { CommonPaginateAdministrativeAreasLevel2Resolver } from './resolvers/common-paginate-administrative-areas-level-2.resolver.js';
import { CommonUpdateAdministrativeAreaLevel2ByIdResolver } from './resolvers/common-update-administrative-area-level-2-by-id.resolver.js';

export const CommonAdministrativeAreaLevel2ApiControllers = [
  CommonCreateAdministrativeAreaLevel2Controller,
  CommonCreateAdministrativeAreasLevel2Controller,
  CommonPaginateAdministrativeAreasLevel2Controller,
  CommonGetAdministrativeAreasLevel2Controller,
  CommonFindAdministrativeAreaLevel2ByIdController,
  CommonFindAdministrativeAreaLevel2Controller,
  CommonUpdateAdministrativeAreaLevel2ByIdController,
  CommonDeleteAdministrativeAreaLevel2ByIdController,
];

export const CommonAdministrativeAreaLevel2ApiResolvers = [
  CommonCreateAdministrativeAreaLevel2Resolver,
  CommonCreateAdministrativeAreasLevel2Resolver,
  CommonPaginateAdministrativeAreasLevel2Resolver,
  CommonGetAdministrativeAreasLevel2Resolver,
  CommonFindAdministrativeAreaLevel2ByIdResolver,
  CommonFindAdministrativeAreaLevel2Resolver,
  CommonUpdateAdministrativeAreaLevel2ByIdResolver,
  CommonDeleteAdministrativeAreaLevel2ByIdResolver,
];
