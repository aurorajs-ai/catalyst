import {
  FixtureCustomFieldChildHandlers,
  FixtureCustomFieldChildServices,
  FixtureDrizzleCustomFieldChildCustomFieldValueRepository,
  FixtureDrizzleCustomFieldChildRepository,
} from './custom-field-child/index.js';
import {
  FixtureCustomFieldParentHandlers,
  FixtureCustomFieldParentServices,
  FixtureDrizzleCustomFieldParentCustomFieldValueRepository,
  FixtureDrizzleCustomFieldParentI18nRepository,
  FixtureDrizzleCustomFieldParentRepository,
} from './custom-field-parent/index.js';
import {
  FixtureDrizzleStatefulItemRepository,
  FixtureStatefulItemHandlers,
  FixtureStatefulItemServices,
} from './stateful-item/index.js';

/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture
 */
export const FixtureHandlers = [
  ...FixtureCustomFieldParentHandlers,
  ...FixtureCustomFieldChildHandlers,
  ...FixtureStatefulItemHandlers,
];
export const FixtureServices = [
  ...FixtureCustomFieldParentServices,
  ...FixtureCustomFieldChildServices,
  ...FixtureStatefulItemServices,
];
export const FixtureRepositories = [
  FixtureDrizzleCustomFieldParentRepository,
  FixtureDrizzleCustomFieldParentI18nRepository,
  FixtureDrizzleCustomFieldChildRepository,
  FixtureDrizzleCustomFieldParentCustomFieldValueRepository,
  FixtureDrizzleCustomFieldChildCustomFieldValueRepository,
  FixtureDrizzleStatefulItemRepository,
];
