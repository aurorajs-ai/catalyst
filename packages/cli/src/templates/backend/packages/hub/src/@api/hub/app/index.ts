/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 */
// 1 - export DTOs
export { HubAppDto } from './dto/hub-app.dto.js';
export { HubCreateAppDto } from './dto/hub-create-app.dto.js';
export { HubUpdateAppByIdDto } from './dto/hub-update-app-by-id.dto.js';
export { HubUpdateAppsDto } from './dto/hub-update-apps.dto.js';

// 2 - export controllers
export {
  HubCreateAppController,
  HubDeleteAppByIdController,
  HubFindAppByIdController,
  HubFindAppController,
  HubGetAppsController,
  HubMyPreferencesAppController,
  HubPaginateAppsController,
  HubSaveMyLaunchpadLayoutAppController,
  HubToggleFavoriteAppController,
  HubUpdateAppByIdController,
};

// 3 - export resolvers
export {
  HubCreateAppResolver,
  HubDeleteAppByIdResolver,
  HubFindAppByIdResolver,
  HubFindAppResolver,
  HubGetAppsResolver,
  HubMyPreferencesAppResolver,
  HubPaginateAppsResolver,
  HubSaveMyLaunchpadLayoutAppResolver,
  HubToggleFavoriteAppResolver,
  HubUpdateAppByIdResolver,
};

// 4 - import controllers
import { HubCreateAppController } from './controllers/hub-create-app.controller.js';
import { HubDeleteAppByIdController } from './controllers/hub-delete-app-by-id.controller.js';
import { HubFindAppByIdController } from './controllers/hub-find-app-by-id.controller.js';
import { HubFindAppController } from './controllers/hub-find-app.controller.js';
import { HubGetAppsController } from './controllers/hub-get-apps.controller.js';
import { HubMyPreferencesAppController } from './controllers/hub-my-preferences-app.controller.js';
import { HubPaginateAppsController } from './controllers/hub-paginate-apps.controller.js';
import { HubSaveMyLaunchpadLayoutAppController } from './controllers/hub-save-my-launchpad-layout-app.controller.js';
import { HubToggleFavoriteAppController } from './controllers/hub-toggle-favorite-app.controller.js';
import { HubUpdateAppByIdController } from './controllers/hub-update-app-by-id.controller.js';

// 5 - import resolvers
import { HubCreateAppResolver } from './resolvers/hub-create-app.resolver.js';
import { HubDeleteAppByIdResolver } from './resolvers/hub-delete-app-by-id.resolver.js';
import { HubFindAppByIdResolver } from './resolvers/hub-find-app-by-id.resolver.js';
import { HubFindAppResolver } from './resolvers/hub-find-app.resolver.js';
import { HubGetAppsResolver } from './resolvers/hub-get-apps.resolver.js';
import { HubMyPreferencesAppResolver } from './resolvers/hub-my-preferences-app.resolver.js';
import { HubPaginateAppsResolver } from './resolvers/hub-paginate-apps.resolver.js';
import { HubSaveMyLaunchpadLayoutAppResolver } from './resolvers/hub-save-my-launchpad-layout-app.resolver.js';
import { HubToggleFavoriteAppResolver } from './resolvers/hub-toggle-favorite-app.resolver.js';
import { HubUpdateAppByIdResolver } from './resolvers/hub-update-app-by-id.resolver.js';

export const HubAppApiControllers = [
  HubCreateAppController,
  HubPaginateAppsController,
  HubGetAppsController,
  HubFindAppByIdController,
  HubFindAppController,
  HubUpdateAppByIdController,
  HubDeleteAppByIdController,
  HubToggleFavoriteAppController,
  HubSaveMyLaunchpadLayoutAppController,
  HubMyPreferencesAppController,
];

export const HubAppApiResolvers = [
  HubCreateAppResolver,
  HubPaginateAppsResolver,
  HubGetAppsResolver,
  HubFindAppByIdResolver,
  HubFindAppResolver,
  HubUpdateAppByIdResolver,
  HubDeleteAppByIdResolver,
  HubToggleFavoriteAppResolver,
  HubSaveMyLaunchpadLayoutAppResolver,
  HubMyPreferencesAppResolver,
];
