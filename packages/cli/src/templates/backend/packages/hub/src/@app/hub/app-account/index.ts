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
import { HubFindAppAccountByIdService } from './application/find/hub-find-app-account-by-id.service.js';
import { HubGetAppsAccountsService } from './application/get/hub-get-apps-accounts.service.js';
import { HubUpdateAppAccountByIdService } from './application/update/hub-update-app-account-by-id.service.js';

// 4 - import handlers
import { HubCreateAppAccountHandler } from './application/create/hub-create-app-account.handler.js';
import { HubFindAppAccountByIdHandler } from './application/find/hub-find-app-account-by-id.handler.js';
import { HubGetAppsAccountsHandler } from './application/get/hub-get-apps-accounts.handler.js';
import { HubUpdateAppAccountByIdHandler } from './application/update/hub-update-app-account-by-id.handler.js';

// 5 - export services
export {
  HubCreateAppAccountService,
  HubFindAppAccountByIdService,
  HubGetAppsAccountsService,
  HubUpdateAppAccountByIdService,
};

// 6 - export handlers
export {
  HubCreateAppAccountHandler,
  HubFindAppAccountByIdHandler,
  HubGetAppsAccountsHandler,
  HubUpdateAppAccountByIdHandler,
};

export const HubAppAccountHandlers = [
  HubCreateAppAccountHandler,
  HubGetAppsAccountsHandler,
  HubFindAppAccountByIdHandler,
  HubUpdateAppAccountByIdHandler,
];

export const HubAppAccountServices = [
  HubCreateAppAccountService,
  HubGetAppsAccountsService,
  HubFindAppAccountByIdService,
  HubUpdateAppAccountByIdService,
];
