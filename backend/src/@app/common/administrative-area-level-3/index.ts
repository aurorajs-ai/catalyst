/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { CommonDrizzleAdministrativeAreaLevel3Repository } from './infrastructure/drizzle/common-drizzle-administrative-area-level-3.repository.js';
export { commonAdministrativeAreaLevel3Table } from './infrastructure/drizzle/common-drizzle-administrative-area-level-3.schema.js';

// 3 - import services
import { CommonCreateAdministrativeAreaLevel3Service } from './application/create/common-create-administrative-area-level-3.service.js';
import { CommonCreateAdministrativeAreasLevel3Service } from './application/create/common-create-administrative-areas-level-3.service.js';
import { CommonDeleteAdministrativeAreaLevel3ByIdService } from './application/delete/common-delete-administrative-area-level-3-by-id.service.js';
import { CommonFindAdministrativeAreaLevel3ByIdService } from './application/find/common-find-administrative-area-level-3-by-id.service.js';
import { CommonFindAdministrativeAreaLevel3Service } from './application/find/common-find-administrative-area-level-3.service.js';
import { CommonGetAdministrativeAreasLevel3Service } from './application/get/common-get-administrative-areas-level-3.service.js';
import { CommonPaginateAdministrativeAreasLevel3Service } from './application/paginate/common-paginate-administrative-areas-level-3.service.js';
import { CommonUpdateAdministrativeAreaLevel3ByIdService } from './application/update/common-update-administrative-area-level-3-by-id.service.js';

// 4 - import handlers
import { CommonCreateAdministrativeAreaLevel3Handler } from './application/create/common-create-administrative-area-level-3.handler.js';
import { CommonCreateAdministrativeAreasLevel3Handler } from './application/create/common-create-administrative-areas-level-3.handler.js';
import { CommonDeleteAdministrativeAreaLevel3ByIdHandler } from './application/delete/common-delete-administrative-area-level-3-by-id.handler.js';
import { CommonFindAdministrativeAreaLevel3ByIdHandler } from './application/find/common-find-administrative-area-level-3-by-id.handler.js';
import { CommonFindAdministrativeAreaLevel3Handler } from './application/find/common-find-administrative-area-level-3.handler.js';
import { CommonGetAdministrativeAreasLevel3Handler } from './application/get/common-get-administrative-areas-level-3.handler.js';
import { CommonPaginateAdministrativeAreasLevel3Handler } from './application/paginate/common-paginate-administrative-areas-level-3.handler.js';
import { CommonUpdateAdministrativeAreaLevel3ByIdHandler } from './application/update/common-update-administrative-area-level-3-by-id.handler.js';

// 5 - export services
export {
  CommonCreateAdministrativeAreaLevel3Service,
  CommonCreateAdministrativeAreasLevel3Service,
  CommonDeleteAdministrativeAreaLevel3ByIdService,
  CommonFindAdministrativeAreaLevel3ByIdService,
  CommonFindAdministrativeAreaLevel3Service,
  CommonGetAdministrativeAreasLevel3Service,
  CommonPaginateAdministrativeAreasLevel3Service,
  CommonUpdateAdministrativeAreaLevel3ByIdService,
};

// 6 - export handlers
export {
  CommonCreateAdministrativeAreaLevel3Handler,
  CommonCreateAdministrativeAreasLevel3Handler,
  CommonDeleteAdministrativeAreaLevel3ByIdHandler,
  CommonFindAdministrativeAreaLevel3ByIdHandler,
  CommonFindAdministrativeAreaLevel3Handler,
  CommonGetAdministrativeAreasLevel3Handler,
  CommonPaginateAdministrativeAreasLevel3Handler,
  CommonUpdateAdministrativeAreaLevel3ByIdHandler,
};

export const CommonAdministrativeAreaLevel3Handlers = [
  CommonCreateAdministrativeAreaLevel3Handler,
  CommonCreateAdministrativeAreasLevel3Handler,
  CommonPaginateAdministrativeAreasLevel3Handler,
  CommonGetAdministrativeAreasLevel3Handler,
  CommonFindAdministrativeAreaLevel3ByIdHandler,
  CommonFindAdministrativeAreaLevel3Handler,
  CommonUpdateAdministrativeAreaLevel3ByIdHandler,
  CommonDeleteAdministrativeAreaLevel3ByIdHandler,
];

export const CommonAdministrativeAreaLevel3Services = [
  CommonCreateAdministrativeAreaLevel3Service,
  CommonCreateAdministrativeAreasLevel3Service,
  CommonPaginateAdministrativeAreasLevel3Service,
  CommonGetAdministrativeAreasLevel3Service,
  CommonFindAdministrativeAreaLevel3Service,
  CommonFindAdministrativeAreaLevel3ByIdService,
  CommonUpdateAdministrativeAreaLevel3ByIdService,
  CommonDeleteAdministrativeAreaLevel3ByIdService,
];
