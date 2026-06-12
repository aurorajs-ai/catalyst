/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { HubAppAccountModel } from './infrastructure/sequelize/hub-sequelize-app-account.model';
export { HubSequelizeAppAccountRepository } from './infrastructure/sequelize/hub-sequelize-app-account.repository';

// 3 - export services
export {
  HubCreateAppAccountService,
  HubCreateAppsAccountsService,
  HubDeleteAppAccountByIdService,
  HubDeleteAppsAccountsService,
  HubFindAppAccountByIdService,
  HubFindAppAccountService,
  HubGetAppsAccountsService,
  HubPaginateAppsAccountsService,
  HubUpdateAppAccountByIdService,
};

// 4 - export handlers
export {
  HubCreateAppAccountHandler,
  HubCreateAppsAccountsHandler,
  HubDeleteAppAccountByIdHandler,
  HubDeleteAppsAccountsHandler,
  HubFindAppAccountByIdHandler,
  HubFindAppAccountHandler,
  HubGetAppsAccountsHandler,
  HubPaginateAppsAccountsHandler,
  HubUpdateAppAccountByIdHandler,
};

// 5 - import services
import { HubCreateAppAccountService } from './application/create/hub-create-app-account.service';
import { HubCreateAppsAccountsService } from './application/create/hub-create-apps-accounts.service';
import { HubDeleteAppAccountByIdService } from './application/delete/hub-delete-app-account-by-id.service';
import { HubDeleteAppsAccountsService } from './application/delete/hub-delete-apps-accounts.service';
import { HubFindAppAccountByIdService } from './application/find/hub-find-app-account-by-id.service';
import { HubFindAppAccountService } from './application/find/hub-find-app-account.service';
import { HubGetAppsAccountsService } from './application/get/hub-get-apps-accounts.service';
import { HubPaginateAppsAccountsService } from './application/paginate/hub-paginate-apps-accounts.service';
import { HubUpdateAppAccountByIdService } from './application/update/hub-update-app-account-by-id.service';

// 6 - import handlers
import { HubCreateAppAccountHandler } from './application/create/hub-create-app-account.handler';
import { HubCreateAppsAccountsHandler } from './application/create/hub-create-apps-accounts.handler';
import { HubDeleteAppAccountByIdHandler } from './application/delete/hub-delete-app-account-by-id.handler';
import { HubDeleteAppsAccountsHandler } from './application/delete/hub-delete-apps-accounts.handler';
import { HubFindAppAccountByIdHandler } from './application/find/hub-find-app-account-by-id.handler';
import { HubFindAppAccountHandler } from './application/find/hub-find-app-account.handler';
import { HubGetAppsAccountsHandler } from './application/get/hub-get-apps-accounts.handler';
import { HubPaginateAppsAccountsHandler } from './application/paginate/hub-paginate-apps-accounts.handler';
import { HubUpdateAppAccountByIdHandler } from './application/update/hub-update-app-account-by-id.handler';

export const HubAppAccountHandlers = [
  HubCreateAppAccountHandler,
  HubCreateAppsAccountsHandler,
  HubPaginateAppsAccountsHandler,
  HubGetAppsAccountsHandler,
  HubFindAppAccountByIdHandler,
  HubFindAppAccountHandler,
  HubUpdateAppAccountByIdHandler,
  HubDeleteAppAccountByIdHandler,
  HubDeleteAppsAccountsHandler,
];

export const HubAppAccountServices = [
  HubCreateAppAccountService,
  HubCreateAppsAccountsService,
  HubPaginateAppsAccountsService,
  HubGetAppsAccountsService,
  HubFindAppAccountService,
  HubFindAppAccountByIdService,
  HubUpdateAppAccountByIdService,
  HubDeleteAppAccountByIdService,
  HubDeleteAppsAccountsService,
];
