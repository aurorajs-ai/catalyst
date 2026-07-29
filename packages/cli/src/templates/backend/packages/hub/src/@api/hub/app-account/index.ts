/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
// 1 - export DTOs
export { HubAppAccountDto } from './dto/hub-app-account.dto';
export { HubCreateAppAccountDto } from './dto/hub-create-app-account.dto';
export { HubUpdateAppAccountByIdDto } from './dto/hub-update-app-account-by-id.dto';
export { HubUpdateAppsAccountsDto } from './dto/hub-update-apps-accounts.dto';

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
import { HubCreateAppAccountController } from './controllers/hub-create-app-account.controller';
import { HubCreateAppsAccountsController } from './controllers/hub-create-apps-accounts.controller';
import { HubDeleteAppAccountByIdController } from './controllers/hub-delete-app-account-by-id.controller';
import { HubDeleteAppsAccountsController } from './controllers/hub-delete-apps-accounts.controller';
import { HubFindAppAccountByIdController } from './controllers/hub-find-app-account-by-id.controller';
import { HubFindAppAccountController } from './controllers/hub-find-app-account.controller';
import { HubGetAppsAccountsController } from './controllers/hub-get-apps-accounts.controller';
import { HubPaginateAppsAccountsController } from './controllers/hub-paginate-apps-accounts.controller';
import { HubUpdateAppAccountByIdController } from './controllers/hub-update-app-account-by-id.controller';

// 5 - import resolvers
import { HubCreateAppAccountResolver } from './resolvers/hub-create-app-account.resolver';
import { HubCreateAppsAccountsResolver } from './resolvers/hub-create-apps-accounts.resolver';
import { HubDeleteAppAccountByIdResolver } from './resolvers/hub-delete-app-account-by-id.resolver';
import { HubDeleteAppsAccountsResolver } from './resolvers/hub-delete-apps-accounts.resolver';
import { HubFindAppAccountByIdResolver } from './resolvers/hub-find-app-account-by-id.resolver';
import { HubFindAppAccountResolver } from './resolvers/hub-find-app-account.resolver';
import { HubGetAppsAccountsResolver } from './resolvers/hub-get-apps-accounts.resolver';
import { HubPaginateAppsAccountsResolver } from './resolvers/hub-paginate-apps-accounts.resolver';
import { HubUpdateAppAccountByIdResolver } from './resolvers/hub-update-app-account-by-id.resolver';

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
