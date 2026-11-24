import {
  CommonAdministrativeAreaLevel1Handlers,
  CommonAdministrativeAreaLevel1Services,
  CommonDrizzleAdministrativeAreaLevel1Repository,
} from './administrative-area-level-1/index.js';
import {
  CommonAdministrativeAreaLevel2Handlers,
  CommonAdministrativeAreaLevel2Services,
  CommonDrizzleAdministrativeAreaLevel2Repository,
} from './administrative-area-level-2/index.js';
import {
  CommonAdministrativeAreaLevel3Handlers,
  CommonAdministrativeAreaLevel3Services,
  CommonDrizzleAdministrativeAreaLevel3Repository,
} from './administrative-area-level-3/index.js';
import {
  CommonCountryHandlers,
  CommonCountryServices,
  CommonDrizzleCountryI18nRepository,
  CommonDrizzleCountryRepository,
} from './country/index.js';
import {
  CommonDrizzleLangRepository,
  CommonLangHandlers,
  CommonLangServices,
} from './lang/index.js';

/**
 * @aurora-catalyst-generated
 * @source blueprint/common
 */
export const CommonHandlers = [
  ...CommonLangHandlers,
  ...CommonCountryHandlers,
  ...CommonAdministrativeAreaLevel1Handlers,
  ...CommonAdministrativeAreaLevel2Handlers,
  ...CommonAdministrativeAreaLevel3Handlers,
];
export const CommonServices = [
  ...CommonLangServices,
  ...CommonCountryServices,
  ...CommonAdministrativeAreaLevel1Services,
  ...CommonAdministrativeAreaLevel2Services,
  ...CommonAdministrativeAreaLevel3Services,
];
export const CommonRepositories = [
  CommonDrizzleLangRepository,
  CommonDrizzleCountryRepository,
  CommonDrizzleCountryI18nRepository,
  CommonDrizzleAdministrativeAreaLevel1Repository,
  CommonDrizzleAdministrativeAreaLevel2Repository,
  CommonDrizzleAdministrativeAreaLevel3Repository,
];
