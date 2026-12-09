/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-1.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { CommonDrizzleAdministrativeAreaLevel1Repository } from './infrastructure/drizzle/common-drizzle-administrative-area-level-1.repository.js';
export { commonAdministrativeAreaLevel1Table } from './infrastructure/drizzle/common-drizzle-administrative-area-level-1.schema.js';

// 3 - import services
import { CommonCreateAdministrativeAreaLevel1Service } from './application/create/common-create-administrative-area-level-1.service.js';
import { CommonCreateAdministrativeAreasLevel1Service } from './application/create/common-create-administrative-areas-level-1.service.js';
import { CommonDeleteAdministrativeAreaLevel1ByIdService } from './application/delete/common-delete-administrative-area-level-1-by-id.service.js';
import { CommonFindAdministrativeAreaLevel1ByIdService } from './application/find/common-find-administrative-area-level-1-by-id.service.js';
import { CommonFindAdministrativeAreaLevel1Service } from './application/find/common-find-administrative-area-level-1.service.js';
import { CommonGetAdministrativeAreasLevel1Service } from './application/get/common-get-administrative-areas-level-1.service.js';
import { CommonPaginateAdministrativeAreasLevel1Service } from './application/paginate/common-paginate-administrative-areas-level-1.service.js';
import { CommonUpdateAdministrativeAreaLevel1ByIdService } from './application/update/common-update-administrative-area-level-1-by-id.service.js';

// 4 - import handlers
import { CommonCreateAdministrativeAreaLevel1Handler } from './application/create/common-create-administrative-area-level-1.handler.js';
import { CommonCreateAdministrativeAreasLevel1Handler } from './application/create/common-create-administrative-areas-level-1.handler.js';
import { CommonDeleteAdministrativeAreaLevel1ByIdHandler } from './application/delete/common-delete-administrative-area-level-1-by-id.handler.js';
import { CommonFindAdministrativeAreaLevel1ByIdHandler } from './application/find/common-find-administrative-area-level-1-by-id.handler.js';
import { CommonFindAdministrativeAreaLevel1Handler } from './application/find/common-find-administrative-area-level-1.handler.js';
import { CommonGetAdministrativeAreasLevel1Handler } from './application/get/common-get-administrative-areas-level-1.handler.js';
import { CommonPaginateAdministrativeAreasLevel1Handler } from './application/paginate/common-paginate-administrative-areas-level-1.handler.js';
import { CommonUpdateAdministrativeAreaLevel1ByIdHandler } from './application/update/common-update-administrative-area-level-1-by-id.handler.js';

// 5 - export services
export {
  CommonCreateAdministrativeAreaLevel1Service,
  CommonCreateAdministrativeAreasLevel1Service,
  CommonDeleteAdministrativeAreaLevel1ByIdService,
  CommonFindAdministrativeAreaLevel1ByIdService,
  CommonFindAdministrativeAreaLevel1Service,
  CommonGetAdministrativeAreasLevel1Service,
  CommonPaginateAdministrativeAreasLevel1Service,
  CommonUpdateAdministrativeAreaLevel1ByIdService,
};

// 6 - export handlers
export {
  CommonCreateAdministrativeAreaLevel1Handler,
  CommonCreateAdministrativeAreasLevel1Handler,
  CommonDeleteAdministrativeAreaLevel1ByIdHandler,
  CommonFindAdministrativeAreaLevel1ByIdHandler,
  CommonFindAdministrativeAreaLevel1Handler,
  CommonGetAdministrativeAreasLevel1Handler,
  CommonPaginateAdministrativeAreasLevel1Handler,
  CommonUpdateAdministrativeAreaLevel1ByIdHandler,
};

export const CommonAdministrativeAreaLevel1Handlers = [
  CommonCreateAdministrativeAreaLevel1Handler,
  CommonCreateAdministrativeAreasLevel1Handler,
  CommonPaginateAdministrativeAreasLevel1Handler,
  CommonGetAdministrativeAreasLevel1Handler,
  CommonFindAdministrativeAreaLevel1ByIdHandler,
  CommonFindAdministrativeAreaLevel1Handler,
  CommonUpdateAdministrativeAreaLevel1ByIdHandler,
  CommonDeleteAdministrativeAreaLevel1ByIdHandler,
];

export const CommonAdministrativeAreaLevel1Services = [
  CommonCreateAdministrativeAreaLevel1Service,
  CommonCreateAdministrativeAreasLevel1Service,
  CommonPaginateAdministrativeAreasLevel1Service,
  CommonGetAdministrativeAreasLevel1Service,
  CommonFindAdministrativeAreaLevel1Service,
  CommonFindAdministrativeAreaLevel1ByIdService,
  CommonUpdateAdministrativeAreaLevel1ByIdService,
  CommonDeleteAdministrativeAreaLevel1ByIdService,
];
