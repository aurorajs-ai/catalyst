/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { FixtureDrizzleCustomFieldChildCustomFieldValueRepository } from './infrastructure/drizzle/fixture-drizzle-custom-field-child-custom-field-value.repository.js';
export { fixtureCustomFieldChildCustomFieldValueTable } from './infrastructure/drizzle/fixture-drizzle-custom-field-child-custom-field-value.schema.js';
export { FixtureDrizzleCustomFieldChildRepository } from './infrastructure/drizzle/fixture-drizzle-custom-field-child.repository.js';
export { fixtureCustomFieldChildTable } from './infrastructure/drizzle/fixture-drizzle-custom-field-child.schema.js';
import { FixtureCustomFieldChildCustomFieldEntityRegistrationProvider } from './application/custom-field-entity-registration/fixture-custom-field-child-custom-field-entity-registration.provider.js';

// 3 - import services
import { FixtureCountCustomFieldChildService } from './application/count/fixture-count-custom-field-child.service.js';
import { FixtureCreateCustomFieldChildService } from './application/create/fixture-create-custom-field-child.service.js';
import { FixtureCreateCustomFieldChildrenService } from './application/create/fixture-create-custom-field-children.service.js';
import { FixtureCustomFieldChildCustomFieldValueService } from './application/custom-field-value/fixture-custom-field-child-custom-field-value.service.js';
import { FixtureDeleteCustomFieldChildByIdService } from './application/delete/fixture-delete-custom-field-child-by-id.service.js';
import { FixtureDeleteCustomFieldChildrenService } from './application/delete/fixture-delete-custom-field-children.service.js';
import { FixtureFindCustomFieldChildByIdService } from './application/find/fixture-find-custom-field-child-by-id.service.js';
import { FixtureFindCustomFieldChildService } from './application/find/fixture-find-custom-field-child.service.js';
import { FixtureGetCustomFieldChildrenService } from './application/get/fixture-get-custom-field-children.service.js';
import { FixtureMaxCustomFieldChildService } from './application/max/fixture-max-custom-field-child.service.js';
import { FixtureMinCustomFieldChildService } from './application/min/fixture-min-custom-field-child.service.js';
import { FixturePaginateCustomFieldChildrenService } from './application/paginate/fixture-paginate-custom-field-children.service.js';
import { FixtureSumCustomFieldChildService } from './application/sum/fixture-sum-custom-field-child.service.js';
import { FixtureUpdateAndIncrementCustomFieldChildrenService } from './application/update/fixture-update-and-increment-custom-field-children.service.js';
import { FixtureUpdateCustomFieldChildByIdService } from './application/update/fixture-update-custom-field-child-by-id.service.js';
import { FixtureUpdateCustomFieldChildrenService } from './application/update/fixture-update-custom-field-children.service.js';
import { FixtureUpsertCustomFieldChildService } from './application/upsert/fixture-upsert-custom-field-child.service.js';

// 4 - import handlers
import { FixtureCountCustomFieldChildHandler } from './application/count/fixture-count-custom-field-child.handler.js';
import { FixtureCreateCustomFieldChildHandler } from './application/create/fixture-create-custom-field-child.handler.js';
import { FixtureCreateCustomFieldChildrenHandler } from './application/create/fixture-create-custom-field-children.handler.js';
import { FixtureDeleteCustomFieldChildByIdHandler } from './application/delete/fixture-delete-custom-field-child-by-id.handler.js';
import { FixtureDeleteCustomFieldChildrenHandler } from './application/delete/fixture-delete-custom-field-children.handler.js';
import { FixtureFindCustomFieldChildByIdHandler } from './application/find/fixture-find-custom-field-child-by-id.handler.js';
import { FixtureFindCustomFieldChildHandler } from './application/find/fixture-find-custom-field-child.handler.js';
import { FixtureGetCustomFieldChildrenHandler } from './application/get/fixture-get-custom-field-children.handler.js';
import { FixtureMaxCustomFieldChildHandler } from './application/max/fixture-max-custom-field-child.handler.js';
import { FixtureMinCustomFieldChildHandler } from './application/min/fixture-min-custom-field-child.handler.js';
import { FixturePaginateCustomFieldChildrenHandler } from './application/paginate/fixture-paginate-custom-field-children.handler.js';
import { FixtureSumCustomFieldChildHandler } from './application/sum/fixture-sum-custom-field-child.handler.js';
import { FixtureUpdateCustomFieldChildByIdHandler } from './application/update/fixture-update-custom-field-child-by-id.handler.js';
import { FixtureUpdateCustomFieldChildrenHandler } from './application/update/fixture-update-custom-field-children.handler.js';
import { FixtureUpsertCustomFieldChildHandler } from './application/upsert/fixture-upsert-custom-field-child.handler.js';

// 5 - export services
export {
  FixtureCountCustomFieldChildService,
  FixtureCreateCustomFieldChildrenService,
  FixtureCreateCustomFieldChildService,
  FixtureCustomFieldChildCustomFieldEntityRegistrationProvider,
  FixtureCustomFieldChildCustomFieldValueService,
  FixtureDeleteCustomFieldChildByIdService,
  FixtureDeleteCustomFieldChildrenService,
  FixtureFindCustomFieldChildByIdService,
  FixtureFindCustomFieldChildService,
  FixtureGetCustomFieldChildrenService,
  FixtureMaxCustomFieldChildService,
  FixtureMinCustomFieldChildService,
  FixturePaginateCustomFieldChildrenService,
  FixtureSumCustomFieldChildService,
  FixtureUpdateAndIncrementCustomFieldChildrenService,
  FixtureUpdateCustomFieldChildByIdService,
  FixtureUpdateCustomFieldChildrenService,
  FixtureUpsertCustomFieldChildService,
};

// 6 - export handlers
export {
  FixtureCountCustomFieldChildHandler,
  FixtureCreateCustomFieldChildHandler,
  FixtureCreateCustomFieldChildrenHandler,
  FixtureDeleteCustomFieldChildByIdHandler,
  FixtureDeleteCustomFieldChildrenHandler,
  FixtureFindCustomFieldChildByIdHandler,
  FixtureFindCustomFieldChildHandler,
  FixtureGetCustomFieldChildrenHandler,
  FixtureMaxCustomFieldChildHandler,
  FixtureMinCustomFieldChildHandler,
  FixturePaginateCustomFieldChildrenHandler,
  FixtureSumCustomFieldChildHandler,
  FixtureUpdateCustomFieldChildByIdHandler,
  FixtureUpdateCustomFieldChildrenHandler,
  FixtureUpsertCustomFieldChildHandler,
};

export const FixtureCustomFieldChildHandlers = [
  FixtureCreateCustomFieldChildHandler,
  FixtureCreateCustomFieldChildrenHandler,
  FixturePaginateCustomFieldChildrenHandler,
  FixtureGetCustomFieldChildrenHandler,
  FixtureFindCustomFieldChildByIdHandler,
  FixtureFindCustomFieldChildHandler,
  FixtureCountCustomFieldChildHandler,
  FixtureMaxCustomFieldChildHandler,
  FixtureMinCustomFieldChildHandler,
  FixtureSumCustomFieldChildHandler,
  FixtureUpdateCustomFieldChildByIdHandler,
  FixtureUpdateCustomFieldChildrenHandler,
  FixtureUpsertCustomFieldChildHandler,
  FixtureDeleteCustomFieldChildByIdHandler,
  FixtureDeleteCustomFieldChildrenHandler,
];

export const FixtureCustomFieldChildServices = [
  FixtureCreateCustomFieldChildService,
  FixtureCreateCustomFieldChildrenService,
  FixturePaginateCustomFieldChildrenService,
  FixtureGetCustomFieldChildrenService,
  FixtureFindCustomFieldChildService,
  FixtureFindCustomFieldChildByIdService,
  FixtureCountCustomFieldChildService,
  FixtureMaxCustomFieldChildService,
  FixtureMinCustomFieldChildService,
  FixtureSumCustomFieldChildService,
  FixtureUpdateCustomFieldChildByIdService,
  FixtureUpdateCustomFieldChildrenService,
  FixtureUpdateAndIncrementCustomFieldChildrenService,
  FixtureUpsertCustomFieldChildService,
  FixtureDeleteCustomFieldChildByIdService,
  FixtureDeleteCustomFieldChildrenService,
  FixtureCustomFieldChildCustomFieldValueService,
  FixtureCustomFieldChildCustomFieldEntityRegistrationProvider,
];
