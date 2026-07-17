import {
  CommonCountryHandlers,
  CommonCountryServices,
  CommonDrizzleCountryI18nRepository,
  CommonDrizzleCountryRepository,
} from './country';
import { CommonDrizzleLangRepository, CommonLangHandlers, CommonLangServices } from './lang';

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
