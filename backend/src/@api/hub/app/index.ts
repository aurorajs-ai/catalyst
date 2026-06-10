/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
// 1 - export DTOs
export { HubAppDto } from './dto/hub-app.dto';
export { HubCreateAppDto } from './dto/hub-create-app.dto';
export { HubUpdateAppByIdDto } from './dto/hub-update-app-by-id.dto';
export { HubUpdateAppsDto } from './dto/hub-update-apps.dto';

// 2 - export controllers
export {
  HubCreateAppController,
  HubDeleteAppByIdController,
  HubFindAppByIdController,
  HubFindAppController,
  HubGetAppsController,
  HubPaginateAppsController,
  HubUpdateAppByIdController,
};

// 3 - export resolvers
export {
  HubCreateAppResolver,
  HubDeleteAppByIdResolver,
  HubFindAppByIdResolver,
  HubFindAppResolver,
  HubGetAppsResolver,
  HubPaginateAppsResolver,
  HubUpdateAppByIdResolver,
};

// 4 - import controllers
import { HubCreateAppController } from './controllers/hub-create-app.controller';
import { HubDeleteAppByIdController } from './controllers/hub-delete-app-by-id.controller';
import { HubFindAppByIdController } from './controllers/hub-find-app-by-id.controller';
import { HubFindAppController } from './controllers/hub-find-app.controller';
import { HubGetAppsController } from './controllers/hub-get-apps.controller';
import { HubPaginateAppsController } from './controllers/hub-paginate-apps.controller';
import { HubUpdateAppByIdController } from './controllers/hub-update-app-by-id.controller';

// 5 - import resolvers
import { HubCreateAppResolver } from './resolvers/hub-create-app.resolver';
import { HubDeleteAppByIdResolver } from './resolvers/hub-delete-app-by-id.resolver';
import { HubFindAppByIdResolver } from './resolvers/hub-find-app-by-id.resolver';
import { HubFindAppResolver } from './resolvers/hub-find-app.resolver';
import { HubGetAppsResolver } from './resolvers/hub-get-apps.resolver';
import { HubPaginateAppsResolver } from './resolvers/hub-paginate-apps.resolver';
import { HubUpdateAppByIdResolver } from './resolvers/hub-update-app-by-id.resolver';

export const HubAppApiControllers = [
  HubCreateAppController,
  HubPaginateAppsController,
  HubGetAppsController,
  HubFindAppByIdController,
  HubFindAppController,
  HubUpdateAppByIdController,
  HubDeleteAppByIdController,
];

export const HubAppApiResolvers = [
  HubCreateAppResolver,
  HubPaginateAppsResolver,
  HubGetAppsResolver,
  HubFindAppByIdResolver,
  HubFindAppResolver,
  HubUpdateAppByIdResolver,
  HubDeleteAppByIdResolver,
];
