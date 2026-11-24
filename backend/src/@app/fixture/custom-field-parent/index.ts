/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { FixtureDrizzleCustomFieldParentCustomFieldValueRepository } from './infrastructure/drizzle/fixture-drizzle-custom-field-parent-custom-field-value.repository.js';
export { fixtureCustomFieldParentCustomFieldValueTable } from './infrastructure/drizzle/fixture-drizzle-custom-field-parent-custom-field-value.schema.js';
export { FixtureDrizzleCustomFieldParentI18nRepository } from './infrastructure/drizzle/fixture-drizzle-custom-field-parent-i18n.repository.js';
export { fixtureCustomFieldParentI18nTable } from './infrastructure/drizzle/fixture-drizzle-custom-field-parent-i18n.schema.js';
export { FixtureDrizzleCustomFieldParentRepository } from './infrastructure/drizzle/fixture-drizzle-custom-field-parent.repository.js';
export { fixtureCustomFieldParentTable } from './infrastructure/drizzle/fixture-drizzle-custom-field-parent.schema.js';
import { FixtureCustomFieldParentCustomFieldEntityRegistrationProvider } from './application/custom-field-entity-registration/fixture-custom-field-parent-custom-field-entity-registration.provider.js';

// 3 - import services
import { FixtureCountCustomFieldParentService } from './application/count/fixture-count-custom-field-parent.service.js';
import { FixtureCreateCustomFieldParentService } from './application/create/fixture-create-custom-field-parent.service.js';
import { FixtureCreateCustomFieldParentsService } from './application/create/fixture-create-custom-field-parents.service.js';
import { FixtureCustomFieldParentCustomFieldValueService } from './application/custom-field-value/fixture-custom-field-parent-custom-field-value.service.js';
import { FixtureDeleteCustomFieldParentByIdService } from './application/delete/fixture-delete-custom-field-parent-by-id.service.js';
import { FixtureDeleteCustomFieldParentsService } from './application/delete/fixture-delete-custom-field-parents.service.js';
import { FixtureFindCustomFieldParentByIdService } from './application/find/fixture-find-custom-field-parent-by-id.service.js';
import { FixtureFindCustomFieldParentService } from './application/find/fixture-find-custom-field-parent.service.js';
import { FixtureGetCustomFieldParentsService } from './application/get/fixture-get-custom-field-parents.service.js';
import { FixtureMaxCustomFieldParentService } from './application/max/fixture-max-custom-field-parent.service.js';
import { FixtureMinCustomFieldParentService } from './application/min/fixture-min-custom-field-parent.service.js';
import { FixturePaginateCustomFieldParentsService } from './application/paginate/fixture-paginate-custom-field-parents.service.js';
import { FixtureSumCustomFieldParentService } from './application/sum/fixture-sum-custom-field-parent.service.js';
import { FixtureUpdateAndIncrementCustomFieldParentsService } from './application/update/fixture-update-and-increment-custom-field-parents.service.js';
import { FixtureUpdateCustomFieldParentByIdService } from './application/update/fixture-update-custom-field-parent-by-id.service.js';
import { FixtureUpdateCustomFieldParentsService } from './application/update/fixture-update-custom-field-parents.service.js';

// 4 - import handlers
import { FixtureCountCustomFieldParentHandler } from './application/count/fixture-count-custom-field-parent.handler.js';
import { FixtureCreateCustomFieldParentHandler } from './application/create/fixture-create-custom-field-parent.handler.js';
import { FixtureCreateCustomFieldParentsHandler } from './application/create/fixture-create-custom-field-parents.handler.js';
import { FixtureDeleteCustomFieldParentByIdHandler } from './application/delete/fixture-delete-custom-field-parent-by-id.handler.js';
import { FixtureDeleteCustomFieldParentsHandler } from './application/delete/fixture-delete-custom-field-parents.handler.js';
import { FixtureFindCustomFieldParentByIdHandler } from './application/find/fixture-find-custom-field-parent-by-id.handler.js';
import { FixtureFindCustomFieldParentHandler } from './application/find/fixture-find-custom-field-parent.handler.js';
import { FixtureGetCustomFieldParentsHandler } from './application/get/fixture-get-custom-field-parents.handler.js';
import { FixtureMaxCustomFieldParentHandler } from './application/max/fixture-max-custom-field-parent.handler.js';
import { FixtureMinCustomFieldParentHandler } from './application/min/fixture-min-custom-field-parent.handler.js';
import { FixturePaginateCustomFieldParentsHandler } from './application/paginate/fixture-paginate-custom-field-parents.handler.js';
import { FixtureSumCustomFieldParentHandler } from './application/sum/fixture-sum-custom-field-parent.handler.js';
import { FixtureUpdateCustomFieldParentByIdHandler } from './application/update/fixture-update-custom-field-parent-by-id.handler.js';
import { FixtureUpdateCustomFieldParentsHandler } from './application/update/fixture-update-custom-field-parents.handler.js';

// 5 - export services
export {
  FixtureCountCustomFieldParentService,
  FixtureCreateCustomFieldParentService,
  FixtureCreateCustomFieldParentsService,
  FixtureCustomFieldParentCustomFieldEntityRegistrationProvider,
  FixtureCustomFieldParentCustomFieldValueService,
  FixtureDeleteCustomFieldParentByIdService,
  FixtureDeleteCustomFieldParentsService,
  FixtureFindCustomFieldParentByIdService,
  FixtureFindCustomFieldParentService,
  FixtureGetCustomFieldParentsService,
  FixtureMaxCustomFieldParentService,
  FixtureMinCustomFieldParentService,
  FixturePaginateCustomFieldParentsService,
  FixtureSumCustomFieldParentService,
  FixtureUpdateAndIncrementCustomFieldParentsService,
  FixtureUpdateCustomFieldParentByIdService,
  FixtureUpdateCustomFieldParentsService,
};

// 6 - export handlers
export {
  FixtureCountCustomFieldParentHandler,
  FixtureCreateCustomFieldParentHandler,
  FixtureCreateCustomFieldParentsHandler,
  FixtureDeleteCustomFieldParentByIdHandler,
  FixtureDeleteCustomFieldParentsHandler,
  FixtureFindCustomFieldParentByIdHandler,
  FixtureFindCustomFieldParentHandler,
  FixtureGetCustomFieldParentsHandler,
  FixtureMaxCustomFieldParentHandler,
  FixtureMinCustomFieldParentHandler,
  FixturePaginateCustomFieldParentsHandler,
  FixtureSumCustomFieldParentHandler,
  FixtureUpdateCustomFieldParentByIdHandler,
  FixtureUpdateCustomFieldParentsHandler,
};

export const FixtureCustomFieldParentHandlers = [
  FixtureCreateCustomFieldParentHandler,
  FixtureCreateCustomFieldParentsHandler,
  FixturePaginateCustomFieldParentsHandler,
  FixtureGetCustomFieldParentsHandler,
  FixtureFindCustomFieldParentByIdHandler,
  FixtureFindCustomFieldParentHandler,
  FixtureCountCustomFieldParentHandler,
  FixtureMaxCustomFieldParentHandler,
  FixtureMinCustomFieldParentHandler,
  FixtureSumCustomFieldParentHandler,
  FixtureUpdateCustomFieldParentByIdHandler,
  FixtureUpdateCustomFieldParentsHandler,
  FixtureDeleteCustomFieldParentByIdHandler,
  FixtureDeleteCustomFieldParentsHandler,
];

export const FixtureCustomFieldParentServices = [
  FixtureCreateCustomFieldParentService,
  FixtureCreateCustomFieldParentsService,
  FixturePaginateCustomFieldParentsService,
  FixtureGetCustomFieldParentsService,
  FixtureFindCustomFieldParentService,
  FixtureFindCustomFieldParentByIdService,
  FixtureCountCustomFieldParentService,
  FixtureMaxCustomFieldParentService,
  FixtureMinCustomFieldParentService,
  FixtureSumCustomFieldParentService,
  FixtureUpdateCustomFieldParentByIdService,
  FixtureUpdateCustomFieldParentsService,
  FixtureUpdateAndIncrementCustomFieldParentsService,
  FixtureDeleteCustomFieldParentByIdService,
  FixtureDeleteCustomFieldParentsService,
  FixtureCustomFieldParentCustomFieldValueService,
  FixtureCustomFieldParentCustomFieldEntityRegistrationProvider,
];
