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

/**
 * @aurora-catalyst-generated
 * @source cliter/fixture
 */
export const FixtureHandlers = [
  ...FixtureCustomFieldParentHandlers,
  ...FixtureCustomFieldChildHandlers,
];
export const FixtureServices = [
  ...FixtureCustomFieldParentServices,
  ...FixtureCustomFieldChildServices,
];
export const FixtureRepositories = [
  FixtureDrizzleCustomFieldParentRepository,
  FixtureDrizzleCustomFieldParentI18nRepository,
  FixtureDrizzleCustomFieldChildRepository,
  FixtureDrizzleCustomFieldParentCustomFieldValueRepository,
  FixtureDrizzleCustomFieldChildCustomFieldValueRepository,
];
