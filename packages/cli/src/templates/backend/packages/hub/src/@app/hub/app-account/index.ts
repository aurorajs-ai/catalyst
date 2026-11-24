/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { HubDrizzleAppAccountRepository } from './infrastructure/drizzle/hub-drizzle-app-account.repository.js';
export { hubAppAccountTable } from './infrastructure/drizzle/hub-drizzle-app-account.schema.js';

// 3 - import services
import { HubCreateAppAccountService } from './application/create/hub-create-app-account.service.js';
import { HubCreateAppsAccountsService } from './application/create/hub-create-apps-accounts.service.js';
import { HubDeleteAppAccountByIdService } from './application/delete/hub-delete-app-account-by-id.service.js';
import { HubDeleteAppsAccountsService } from './application/delete/hub-delete-apps-accounts.service.js';
import { HubFindAppAccountByIdService } from './application/find/hub-find-app-account-by-id.service.js';
import { HubFindAppAccountService } from './application/find/hub-find-app-account.service.js';
import { HubGetAppsAccountsService } from './application/get/hub-get-apps-accounts.service.js';
import { HubPaginateAppsAccountsService } from './application/paginate/hub-paginate-apps-accounts.service.js';
import { HubUpdateAppAccountByIdService } from './application/update/hub-update-app-account-by-id.service.js';

// 4 - import handlers
import { HubCreateAppAccountHandler } from './application/create/hub-create-app-account.handler.js';
import { HubCreateAppsAccountsHandler } from './application/create/hub-create-apps-accounts.handler.js';
import { HubDeleteAppAccountByIdHandler } from './application/delete/hub-delete-app-account-by-id.handler.js';
import { HubDeleteAppsAccountsHandler } from './application/delete/hub-delete-apps-accounts.handler.js';
import { HubFindAppAccountByIdHandler } from './application/find/hub-find-app-account-by-id.handler.js';
import { HubFindAppAccountHandler } from './application/find/hub-find-app-account.handler.js';
import { HubGetAppsAccountsHandler } from './application/get/hub-get-apps-accounts.handler.js';
import { HubPaginateAppsAccountsHandler } from './application/paginate/hub-paginate-apps-accounts.handler.js';
import { HubUpdateAppAccountByIdHandler } from './application/update/hub-update-app-account-by-id.handler.js';

// 5 - export services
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

// 6 - export handlers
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
