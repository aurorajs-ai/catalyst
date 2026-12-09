/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { CommonDrizzleAdministrativeAreaLevel2Repository } from './infrastructure/drizzle/common-drizzle-administrative-area-level-2.repository.js';
export { commonAdministrativeAreaLevel2Table } from './infrastructure/drizzle/common-drizzle-administrative-area-level-2.schema.js';

// 3 - import services
import { CommonCreateAdministrativeAreaLevel2Service } from './application/create/common-create-administrative-area-level-2.service.js';
import { CommonCreateAdministrativeAreasLevel2Service } from './application/create/common-create-administrative-areas-level-2.service.js';
import { CommonDeleteAdministrativeAreaLevel2ByIdService } from './application/delete/common-delete-administrative-area-level-2-by-id.service.js';
import { CommonFindAdministrativeAreaLevel2ByIdService } from './application/find/common-find-administrative-area-level-2-by-id.service.js';
import { CommonFindAdministrativeAreaLevel2Service } from './application/find/common-find-administrative-area-level-2.service.js';
import { CommonGetAdministrativeAreasLevel2Service } from './application/get/common-get-administrative-areas-level-2.service.js';
import { CommonPaginateAdministrativeAreasLevel2Service } from './application/paginate/common-paginate-administrative-areas-level-2.service.js';
import { CommonUpdateAdministrativeAreaLevel2ByIdService } from './application/update/common-update-administrative-area-level-2-by-id.service.js';

// 4 - import handlers
import { CommonCreateAdministrativeAreaLevel2Handler } from './application/create/common-create-administrative-area-level-2.handler.js';
import { CommonCreateAdministrativeAreasLevel2Handler } from './application/create/common-create-administrative-areas-level-2.handler.js';
import { CommonDeleteAdministrativeAreaLevel2ByIdHandler } from './application/delete/common-delete-administrative-area-level-2-by-id.handler.js';
import { CommonFindAdministrativeAreaLevel2ByIdHandler } from './application/find/common-find-administrative-area-level-2-by-id.handler.js';
import { CommonFindAdministrativeAreaLevel2Handler } from './application/find/common-find-administrative-area-level-2.handler.js';
import { CommonGetAdministrativeAreasLevel2Handler } from './application/get/common-get-administrative-areas-level-2.handler.js';
import { CommonPaginateAdministrativeAreasLevel2Handler } from './application/paginate/common-paginate-administrative-areas-level-2.handler.js';
import { CommonUpdateAdministrativeAreaLevel2ByIdHandler } from './application/update/common-update-administrative-area-level-2-by-id.handler.js';

// 5 - export services
export {
  CommonCreateAdministrativeAreaLevel2Service,
  CommonCreateAdministrativeAreasLevel2Service,
  CommonDeleteAdministrativeAreaLevel2ByIdService,
  CommonFindAdministrativeAreaLevel2ByIdService,
  CommonFindAdministrativeAreaLevel2Service,
  CommonGetAdministrativeAreasLevel2Service,
  CommonPaginateAdministrativeAreasLevel2Service,
  CommonUpdateAdministrativeAreaLevel2ByIdService,
};

// 6 - export handlers
export {
  CommonCreateAdministrativeAreaLevel2Handler,
  CommonCreateAdministrativeAreasLevel2Handler,
  CommonDeleteAdministrativeAreaLevel2ByIdHandler,
  CommonFindAdministrativeAreaLevel2ByIdHandler,
  CommonFindAdministrativeAreaLevel2Handler,
  CommonGetAdministrativeAreasLevel2Handler,
  CommonPaginateAdministrativeAreasLevel2Handler,
  CommonUpdateAdministrativeAreaLevel2ByIdHandler,
};

export const CommonAdministrativeAreaLevel2Handlers = [
  CommonCreateAdministrativeAreaLevel2Handler,
  CommonCreateAdministrativeAreasLevel2Handler,
  CommonPaginateAdministrativeAreasLevel2Handler,
  CommonGetAdministrativeAreasLevel2Handler,
  CommonFindAdministrativeAreaLevel2ByIdHandler,
  CommonFindAdministrativeAreaLevel2Handler,
  CommonUpdateAdministrativeAreaLevel2ByIdHandler,
  CommonDeleteAdministrativeAreaLevel2ByIdHandler,
];

export const CommonAdministrativeAreaLevel2Services = [
  CommonCreateAdministrativeAreaLevel2Service,
  CommonCreateAdministrativeAreasLevel2Service,
  CommonPaginateAdministrativeAreasLevel2Service,
  CommonGetAdministrativeAreasLevel2Service,
  CommonFindAdministrativeAreaLevel2Service,
  CommonFindAdministrativeAreaLevel2ByIdService,
  CommonUpdateAdministrativeAreaLevel2ByIdService,
  CommonDeleteAdministrativeAreaLevel2ByIdService,
];
