/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { HubDrizzleAppRepository } from './infrastructure/drizzle/hub-drizzle-app.repository.js';
export { hubAppTable } from './infrastructure/drizzle/hub-drizzle-app.schema.js';

// 3 - import services
import { HubCreateAppService } from './application/create/hub-create-app.service.js';
import { HubDeleteAppByIdService } from './application/delete/hub-delete-app-by-id.service.js';
import { HubFindAppByIdService } from './application/find/hub-find-app-by-id.service.js';
import { HubFindAppService } from './application/find/hub-find-app.service.js';
import { HubGetAppsService } from './application/get/hub-get-apps.service.js';
import { HubPaginateAppsService } from './application/paginate/hub-paginate-apps.service.js';
import { HubUpdateAppByIdService } from './application/update/hub-update-app-by-id.service.js';

// 4 - import handlers
import { HubCreateAppHandler } from './application/create/hub-create-app.handler.js';
import { HubDeleteAppByIdHandler } from './application/delete/hub-delete-app-by-id.handler.js';
import { HubFindAppByIdHandler } from './application/find/hub-find-app-by-id.handler.js';
import { HubFindAppHandler } from './application/find/hub-find-app.handler.js';
import { HubGetAppsHandler } from './application/get/hub-get-apps.handler.js';
import { HubMyPreferencesAppHandler } from './application/my-preferences/hub-my-preferences-app.handler.js';
import { HubPaginateAppsHandler } from './application/paginate/hub-paginate-apps.handler.js';
import { HubSaveMyLaunchpadLayoutAppHandler } from './application/save-my-launchpad-layout/hub-save-my-launchpad-layout-app.handler.js';
import { HubToggleFavoriteAppHandler } from './application/toggle-favorite/hub-toggle-favorite-app.handler.js';
import { HubUpdateAppByIdHandler } from './application/update/hub-update-app-by-id.handler.js';

// 5 - export services
export {
  HubCreateAppService,
  HubDeleteAppByIdService,
  HubFindAppByIdService,
  HubFindAppService,
  HubGetAppsService,
  HubPaginateAppsService,
  HubUpdateAppByIdService,
};

// 6 - export handlers
export {
  HubCreateAppHandler,
  HubDeleteAppByIdHandler,
  HubFindAppByIdHandler,
  HubFindAppHandler,
  HubGetAppsHandler,
  HubMyPreferencesAppHandler,
  HubPaginateAppsHandler,
  HubSaveMyLaunchpadLayoutAppHandler,
  HubToggleFavoriteAppHandler,
  HubUpdateAppByIdHandler,
};

export const HubAppHandlers = [
  HubCreateAppHandler,
  HubPaginateAppsHandler,
  HubGetAppsHandler,
  HubFindAppByIdHandler,
  HubFindAppHandler,
  HubUpdateAppByIdHandler,
  HubDeleteAppByIdHandler,
  HubToggleFavoriteAppHandler,
  HubSaveMyLaunchpadLayoutAppHandler,
  HubMyPreferencesAppHandler,
];

export const HubAppServices = [
  HubCreateAppService,
  HubPaginateAppsService,
  HubGetAppsService,
  HubFindAppService,
  HubFindAppByIdService,
  HubUpdateAppByIdService,
  HubDeleteAppByIdService,
];
