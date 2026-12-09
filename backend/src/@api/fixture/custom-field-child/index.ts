/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
// 1 - export DTOs
export { FixtureCreateCustomFieldChildDto } from './dto/fixture-create-custom-field-child.dto.js';
export { FixtureCustomFieldChildDto } from './dto/fixture-custom-field-child.dto.js';
export { FixtureUpdateCustomFieldChildByIdDto } from './dto/fixture-update-custom-field-child-by-id.dto.js';
export { FixtureUpdateCustomFieldChildrenDto } from './dto/fixture-update-custom-field-children.dto.js';

// 2 - export controllers
export {
  FixtureCountCustomFieldChildController,
  FixtureCreateCustomFieldChildController,
  FixtureCreateCustomFieldChildrenController,
  FixtureDeleteCustomFieldChildByIdController,
  FixtureDeleteCustomFieldChildrenController,
  FixtureFindCustomFieldChildByIdController,
  FixtureFindCustomFieldChildController,
  FixtureGetCustomFieldChildrenController,
  FixtureMaxCustomFieldChildController,
  FixtureMinCustomFieldChildController,
  FixturePaginateCustomFieldChildrenController,
  FixtureSumCustomFieldChildController,
  FixtureUpdateCustomFieldChildByIdController,
  FixtureUpdateCustomFieldChildrenController,
  FixtureUpsertCustomFieldChildController,
};

// 3 - export resolvers
export {
  FixtureCountCustomFieldChildResolver,
  FixtureCreateCustomFieldChildrenResolver,
  FixtureCreateCustomFieldChildResolver,
  FixtureDeleteCustomFieldChildByIdResolver,
  FixtureDeleteCustomFieldChildrenResolver,
  FixtureFindCustomFieldChildByIdResolver,
  FixtureFindCustomFieldChildResolver,
  FixtureGetCustomFieldChildrenResolver,
  FixtureMaxCustomFieldChildResolver,
  FixtureMinCustomFieldChildResolver,
  FixturePaginateCustomFieldChildrenResolver,
  FixtureSumCustomFieldChildResolver,
  FixtureUpdateCustomFieldChildByIdResolver,
  FixtureUpdateCustomFieldChildrenResolver,
  FixtureUpsertCustomFieldChildResolver,
};

// 4 - import controllers
import { FixtureCountCustomFieldChildController } from './controllers/fixture-count-custom-field-child.controller.js';
import { FixtureCreateCustomFieldChildController } from './controllers/fixture-create-custom-field-child.controller.js';
import { FixtureCreateCustomFieldChildrenController } from './controllers/fixture-create-custom-field-children.controller.js';
import { FixtureDeleteCustomFieldChildByIdController } from './controllers/fixture-delete-custom-field-child-by-id.controller.js';
import { FixtureDeleteCustomFieldChildrenController } from './controllers/fixture-delete-custom-field-children.controller.js';
import { FixtureFindCustomFieldChildByIdController } from './controllers/fixture-find-custom-field-child-by-id.controller.js';
import { FixtureFindCustomFieldChildController } from './controllers/fixture-find-custom-field-child.controller.js';
import { FixtureGetCustomFieldChildrenController } from './controllers/fixture-get-custom-field-children.controller.js';
import { FixtureMaxCustomFieldChildController } from './controllers/fixture-max-custom-field-child.controller.js';
import { FixtureMinCustomFieldChildController } from './controllers/fixture-min-custom-field-child.controller.js';
import { FixturePaginateCustomFieldChildrenController } from './controllers/fixture-paginate-custom-field-children.controller.js';
import { FixtureSumCustomFieldChildController } from './controllers/fixture-sum-custom-field-child.controller.js';
import { FixtureUpdateCustomFieldChildByIdController } from './controllers/fixture-update-custom-field-child-by-id.controller.js';
import { FixtureUpdateCustomFieldChildrenController } from './controllers/fixture-update-custom-field-children.controller.js';
import { FixtureUpsertCustomFieldChildController } from './controllers/fixture-upsert-custom-field-child.controller.js';

// 5 - import resolvers
import { FixtureCountCustomFieldChildResolver } from './resolvers/fixture-count-custom-field-child.resolver.js';
import { FixtureCreateCustomFieldChildResolver } from './resolvers/fixture-create-custom-field-child.resolver.js';
import { FixtureCreateCustomFieldChildrenResolver } from './resolvers/fixture-create-custom-field-children.resolver.js';
import { FixtureDeleteCustomFieldChildByIdResolver } from './resolvers/fixture-delete-custom-field-child-by-id.resolver.js';
import { FixtureDeleteCustomFieldChildrenResolver } from './resolvers/fixture-delete-custom-field-children.resolver.js';
import { FixtureFindCustomFieldChildByIdResolver } from './resolvers/fixture-find-custom-field-child-by-id.resolver.js';
import { FixtureFindCustomFieldChildResolver } from './resolvers/fixture-find-custom-field-child.resolver.js';
import { FixtureGetCustomFieldChildrenResolver } from './resolvers/fixture-get-custom-field-children.resolver.js';
import { FixtureMaxCustomFieldChildResolver } from './resolvers/fixture-max-custom-field-child.resolver.js';
import { FixtureMinCustomFieldChildResolver } from './resolvers/fixture-min-custom-field-child.resolver.js';
import { FixturePaginateCustomFieldChildrenResolver } from './resolvers/fixture-paginate-custom-field-children.resolver.js';
import { FixtureSumCustomFieldChildResolver } from './resolvers/fixture-sum-custom-field-child.resolver.js';
import { FixtureUpdateCustomFieldChildByIdResolver } from './resolvers/fixture-update-custom-field-child-by-id.resolver.js';
import { FixtureUpdateCustomFieldChildrenResolver } from './resolvers/fixture-update-custom-field-children.resolver.js';
import { FixtureUpsertCustomFieldChildResolver } from './resolvers/fixture-upsert-custom-field-child.resolver.js';

export const FixtureCustomFieldChildApiControllers = [
  FixtureCreateCustomFieldChildController,
  FixtureCreateCustomFieldChildrenController,
  FixturePaginateCustomFieldChildrenController,
  FixtureGetCustomFieldChildrenController,
  FixtureFindCustomFieldChildByIdController,
  FixtureFindCustomFieldChildController,
  FixtureUpdateCustomFieldChildByIdController,
  FixtureUpdateCustomFieldChildrenController,
  FixtureUpsertCustomFieldChildController,
  FixtureDeleteCustomFieldChildByIdController,
  FixtureDeleteCustomFieldChildrenController,
  FixtureCountCustomFieldChildController,
  FixtureSumCustomFieldChildController,
  FixtureMaxCustomFieldChildController,
  FixtureMinCustomFieldChildController,
];

export const FixtureCustomFieldChildApiResolvers = [
  FixtureCreateCustomFieldChildResolver,
  FixtureCreateCustomFieldChildrenResolver,
  FixturePaginateCustomFieldChildrenResolver,
  FixtureGetCustomFieldChildrenResolver,
  FixtureFindCustomFieldChildByIdResolver,
  FixtureFindCustomFieldChildResolver,
  FixtureUpdateCustomFieldChildByIdResolver,
  FixtureUpdateCustomFieldChildrenResolver,
  FixtureUpsertCustomFieldChildResolver,
  FixtureDeleteCustomFieldChildByIdResolver,
  FixtureDeleteCustomFieldChildrenResolver,
  FixtureCountCustomFieldChildResolver,
  FixtureSumCustomFieldChildResolver,
  FixtureMaxCustomFieldChildResolver,
  FixtureMinCustomFieldChildResolver,
];
