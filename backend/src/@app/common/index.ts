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
 * @source cliter/common
 */
export const CommonHandlers = [...CommonLangHandlers, ...CommonCountryHandlers];
export const CommonServices = [...CommonLangServices, ...CommonCountryServices];
export const CommonRepositories = [
  CommonDrizzleLangRepository,
  CommonDrizzleCountryRepository,
  CommonDrizzleCountryI18nRepository,
];
