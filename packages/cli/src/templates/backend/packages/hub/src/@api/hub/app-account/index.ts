/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
// 1 - export DTOs
export { HubAppAccountDto } from './dto/hub-app-account.dto.js';
export { HubCreateAppAccountDto } from './dto/hub-create-app-account.dto.js';
export { HubUpdateAppAccountByIdDto } from './dto/hub-update-app-account-by-id.dto.js';
export { HubUpdateAppsAccountsDto } from './dto/hub-update-apps-accounts.dto.js';

// 2 - export controllers
export {
  HubCreateAppAccountController,
  HubCreateAppsAccountsController,
  HubDeleteAppAccountByIdController,
  HubDeleteAppsAccountsController,
  HubFindAppAccountByIdController,
  HubFindAppAccountController,
  HubGetAppsAccountsController,
  HubPaginateAppsAccountsController,
  HubUpdateAppAccountByIdController,
};

// 3 - export resolvers
export {
  HubCreateAppAccountResolver,
  HubCreateAppsAccountsResolver,
  HubDeleteAppAccountByIdResolver,
  HubDeleteAppsAccountsResolver,
  HubFindAppAccountByIdResolver,
  HubFindAppAccountResolver,
  HubGetAppsAccountsResolver,
  HubPaginateAppsAccountsResolver,
  HubUpdateAppAccountByIdResolver,
};

// 4 - import controllers
import { HubCreateAppAccountController } from './controllers/hub-create-app-account.controller.js';
import { HubCreateAppsAccountsController } from './controllers/hub-create-apps-accounts.controller.js';
import { HubDeleteAppAccountByIdController } from './controllers/hub-delete-app-account-by-id.controller.js';
import { HubDeleteAppsAccountsController } from './controllers/hub-delete-apps-accounts.controller.js';
import { HubFindAppAccountByIdController } from './controllers/hub-find-app-account-by-id.controller.js';
import { HubFindAppAccountController } from './controllers/hub-find-app-account.controller.js';
import { HubGetAppsAccountsController } from './controllers/hub-get-apps-accounts.controller.js';
import { HubPaginateAppsAccountsController } from './controllers/hub-paginate-apps-accounts.controller.js';
import { HubUpdateAppAccountByIdController } from './controllers/hub-update-app-account-by-id.controller.js';

// 5 - import resolvers
import { HubCreateAppAccountResolver } from './resolvers/hub-create-app-account.resolver.js';
import { HubCreateAppsAccountsResolver } from './resolvers/hub-create-apps-accounts.resolver.js';
import { HubDeleteAppAccountByIdResolver } from './resolvers/hub-delete-app-account-by-id.resolver.js';
import { HubDeleteAppsAccountsResolver } from './resolvers/hub-delete-apps-accounts.resolver.js';
import { HubFindAppAccountByIdResolver } from './resolvers/hub-find-app-account-by-id.resolver.js';
import { HubFindAppAccountResolver } from './resolvers/hub-find-app-account.resolver.js';
import { HubGetAppsAccountsResolver } from './resolvers/hub-get-apps-accounts.resolver.js';
import { HubPaginateAppsAccountsResolver } from './resolvers/hub-paginate-apps-accounts.resolver.js';
import { HubUpdateAppAccountByIdResolver } from './resolvers/hub-update-app-account-by-id.resolver.js';

export const HubAppAccountApiControllers = [
  HubCreateAppAccountController,
  HubCreateAppsAccountsController,
  HubPaginateAppsAccountsController,
  HubGetAppsAccountsController,
  HubFindAppAccountByIdController,
  HubFindAppAccountController,
  HubUpdateAppAccountByIdController,
  HubDeleteAppAccountByIdController,
  HubDeleteAppsAccountsController,
];

export const HubAppAccountApiResolvers = [
  HubCreateAppAccountResolver,
  HubCreateAppsAccountsResolver,
  HubPaginateAppsAccountsResolver,
  HubGetAppsAccountsResolver,
  HubFindAppAccountByIdResolver,
  HubFindAppAccountResolver,
  HubUpdateAppAccountByIdResolver,
  HubDeleteAppAccountByIdResolver,
  HubDeleteAppsAccountsResolver,
];
