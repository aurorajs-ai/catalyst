/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
// 1 - export DTOs
export { ToolsCreateOwnTableViewDto } from './dto/tools-create-own-table-view.dto.js';
export { ToolsSetActiveTableViewDto } from './dto/tools-set-active-table-view.dto.js';
export { ToolsTableViewDto } from './dto/tools-table-view.dto.js';
export { ToolsUpdateOwnTableViewDto } from './dto/tools-update-own-table-view.dto.js';
export { ToolsUpdateTableViewByIdDto } from './dto/tools-update-table-view-by-id.dto.js';
export { ToolsUpdateTableViewsDto } from './dto/tools-update-table-views.dto.js';

// 2 - export controllers
export {
  ToolsCreateOwnTableViewController,
  ToolsDeleteOwnTableViewController,
  ToolsGetVisibleTableViewController,
  ToolsSetActiveTableViewController,
  ToolsUpdateOwnTableViewController,
};

// 3 - export resolvers
export {
  ToolsCreateOwnTableViewResolver,
  ToolsDeleteOwnTableViewResolver,
  ToolsGetVisibleTableViewResolver,
  ToolsSetActiveTableViewResolver,
  ToolsUpdateOwnTableViewResolver,
};

// 4 - import controllers
import { ToolsCreateOwnTableViewController } from './controllers/tools-create-own-table-view.controller.js';
import { ToolsDeleteOwnTableViewController } from './controllers/tools-delete-own-table-view.controller.js';
import { ToolsGetVisibleTableViewController } from './controllers/tools-get-visible-table-view.controller.js';
import { ToolsSetActiveTableViewController } from './controllers/tools-set-active-table-view.controller.js';
import { ToolsUpdateOwnTableViewController } from './controllers/tools-update-own-table-view.controller.js';

// 5 - import resolvers
import { ToolsCreateOwnTableViewResolver } from './resolvers/tools-create-own-table-view.resolver.js';
import { ToolsDeleteOwnTableViewResolver } from './resolvers/tools-delete-own-table-view.resolver.js';
import { ToolsGetVisibleTableViewResolver } from './resolvers/tools-get-visible-table-view.resolver.js';
import { ToolsSetActiveTableViewResolver } from './resolvers/tools-set-active-table-view.resolver.js';
import { ToolsUpdateOwnTableViewResolver } from './resolvers/tools-update-own-table-view.resolver.js';

export const ToolsTableViewApiControllers = [
  ToolsGetVisibleTableViewController,
  ToolsCreateOwnTableViewController,
  ToolsUpdateOwnTableViewController,
  ToolsDeleteOwnTableViewController,
  ToolsSetActiveTableViewController,
];

export const ToolsTableViewApiResolvers = [
  ToolsGetVisibleTableViewResolver,
  ToolsCreateOwnTableViewResolver,
  ToolsUpdateOwnTableViewResolver,
  ToolsDeleteOwnTableViewResolver,
  ToolsSetActiveTableViewResolver,
];
