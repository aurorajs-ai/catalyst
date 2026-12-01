/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { ToolsDrizzleTableViewRepository } from './infrastructure/drizzle/tools-drizzle-table-view.repository.js';
export { toolsTableViewTable } from './infrastructure/drizzle/tools-drizzle-table-view.schema.js';

// 3 - import services
import { ToolsCountTableViewService } from './application/count/tools-count-table-view.service.js';
import { ToolsCreateOwnTableViewService } from './application/create-own/tools-create-own-table-view.service.js';
import { ToolsDeleteOwnTableViewService } from './application/delete-own/tools-delete-own-table-view.service.js';
import { ToolsFindTableViewByIdService } from './application/find/tools-find-table-view-by-id.service.js';
import { ToolsFindTableViewService } from './application/find/tools-find-table-view.service.js';
import { ToolsGetTableViewsService } from './application/get/tools-get-table-views.service.js';
import { ToolsMaxTableViewService } from './application/max/tools-max-table-view.service.js';
import { ToolsMinTableViewService } from './application/min/tools-min-table-view.service.js';
import { ToolsPaginateTableViewsService } from './application/paginate/tools-paginate-table-views.service.js';
import { ToolsSaveDefaultColumnsTableViewService } from './application/save-default-columns/tools-save-default-columns-table-view.service.js';
import { ToolsSetActiveTableViewService } from './application/set-active/tools-set-active-table-view.service.js';
import { ToolsSumTableViewService } from './application/sum/tools-sum-table-view.service.js';
import { ToolsUpdateOwnTableViewService } from './application/update-own/tools-update-own-table-view.service.js';

import { ToolsTableViewAccountDeletedListener } from './shared/services/index.js';

// 4 - import handlers
import { ToolsCountTableViewHandler } from './application/count/tools-count-table-view.handler.js';
import { ToolsCreateOwnTableViewHandler } from './application/create-own/tools-create-own-table-view.handler.js';
import { ToolsDeleteOwnTableViewHandler } from './application/delete-own/tools-delete-own-table-view.handler.js';
import { ToolsFindTableViewByIdHandler } from './application/find/tools-find-table-view-by-id.handler.js';
import { ToolsFindTableViewHandler } from './application/find/tools-find-table-view.handler.js';
import { ToolsGetVisibleTableViewHandler } from './application/get-visible/tools-get-visible-table-view.handler.js';
import { ToolsGetTableViewsHandler } from './application/get/tools-get-table-views.handler.js';
import { ToolsMaxTableViewHandler } from './application/max/tools-max-table-view.handler.js';
import { ToolsMinTableViewHandler } from './application/min/tools-min-table-view.handler.js';
import { ToolsPaginateTableViewsHandler } from './application/paginate/tools-paginate-table-views.handler.js';
import { ToolsSaveDefaultColumnsTableViewHandler } from './application/save-default-columns/tools-save-default-columns-table-view.handler.js';
import { ToolsSetActiveTableViewHandler } from './application/set-active/tools-set-active-table-view.handler.js';
import { ToolsSumTableViewHandler } from './application/sum/tools-sum-table-view.handler.js';
import { ToolsUpdateOwnTableViewHandler } from './application/update-own/tools-update-own-table-view.handler.js';

// 5 - export services
export {
  ToolsCountTableViewService,
  ToolsCreateOwnTableViewService,
  ToolsDeleteOwnTableViewService,
  ToolsFindTableViewByIdService,
  ToolsFindTableViewService,
  ToolsGetTableViewsService,
  ToolsMaxTableViewService,
  ToolsMinTableViewService,
  ToolsPaginateTableViewsService,
  ToolsSaveDefaultColumnsTableViewService,
  ToolsSetActiveTableViewService,
  ToolsSumTableViewService,
  ToolsUpdateOwnTableViewService,
};

// 6 - export handlers
export {
  ToolsCountTableViewHandler,
  ToolsCreateOwnTableViewHandler,
  ToolsDeleteOwnTableViewHandler,
  ToolsFindTableViewByIdHandler,
  ToolsFindTableViewHandler,
  ToolsGetTableViewsHandler,
  ToolsGetVisibleTableViewHandler,
  ToolsMaxTableViewHandler,
  ToolsMinTableViewHandler,
  ToolsPaginateTableViewsHandler,
  ToolsSaveDefaultColumnsTableViewHandler,
  ToolsSetActiveTableViewHandler,
  ToolsSumTableViewHandler,
  ToolsUpdateOwnTableViewHandler,
};

export const ToolsTableViewHandlers = [
  ToolsPaginateTableViewsHandler,
  ToolsGetTableViewsHandler,
  ToolsFindTableViewByIdHandler,
  ToolsFindTableViewHandler,
  ToolsCountTableViewHandler,
  ToolsMaxTableViewHandler,
  ToolsMinTableViewHandler,
  ToolsSumTableViewHandler,
  ToolsGetVisibleTableViewHandler,
  ToolsCreateOwnTableViewHandler,
  ToolsUpdateOwnTableViewHandler,
  ToolsDeleteOwnTableViewHandler,
  ToolsSaveDefaultColumnsTableViewHandler,
  ToolsSetActiveTableViewHandler,
];

export const ToolsTableViewServices = [
  ToolsPaginateTableViewsService,
  ToolsGetTableViewsService,
  ToolsFindTableViewService,
  ToolsFindTableViewByIdService,
  ToolsCountTableViewService,
  ToolsMaxTableViewService,
  ToolsMinTableViewService,
  ToolsSumTableViewService,
  ToolsCreateOwnTableViewService,
  ToolsUpdateOwnTableViewService,
  ToolsDeleteOwnTableViewService,
  ToolsSaveDefaultColumnsTableViewService,
  ToolsSetActiveTableViewService,
  ToolsTableViewAccountDeletedListener,
];
