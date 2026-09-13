/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { HubDrizzleAppRepository } from './infrastructure/drizzle/hub-drizzle-app.repository';
export { hubAppTable } from './infrastructure/drizzle/hub-drizzle-app.schema';

// 3 - import services
import { HubCreateAppService } from './application/create/hub-create-app.service';
import { HubDeleteAppByIdService } from './application/delete/hub-delete-app-by-id.service';
import { HubFindAppByIdService } from './application/find/hub-find-app-by-id.service';
import { HubFindAppService } from './application/find/hub-find-app.service';
import { HubGetAppsService } from './application/get/hub-get-apps.service';
import { HubPaginateAppsService } from './application/paginate/hub-paginate-apps.service';
import { HubUpdateAppByIdService } from './application/update/hub-update-app-by-id.service';

// 4 - import handlers
import { HubCreateAppHandler } from './application/create/hub-create-app.handler';
import { HubDeleteAppByIdHandler } from './application/delete/hub-delete-app-by-id.handler';
import { HubFindAppByIdHandler } from './application/find/hub-find-app-by-id.handler';
import { HubFindAppHandler } from './application/find/hub-find-app.handler';
import { HubGetAppsHandler } from './application/get/hub-get-apps.handler';
import { HubMyPreferencesAppHandler } from './application/my-preferences/hub-my-preferences-app.handler';
import { HubPaginateAppsHandler } from './application/paginate/hub-paginate-apps.handler';
import { HubSaveMyLaunchpadLayoutAppHandler } from './application/save-my-launchpad-layout/hub-save-my-launchpad-layout-app.handler';
import { HubToggleFavoriteAppHandler } from './application/toggle-favorite/hub-toggle-favorite-app.handler';
import { HubUpdateAppByIdHandler } from './application/update/hub-update-app-by-id.handler';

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
