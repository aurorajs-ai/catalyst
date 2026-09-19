/**
 * @aurora-catalyst-generated
 * @source cliter/common/country.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { CommonDrizzleCountryI18nRepository } from './infrastructure/drizzle/common-drizzle-country-i18n.repository.js';
export { commonCountryI18nTable } from './infrastructure/drizzle/common-drizzle-country-i18n.schema.js';
export { CommonDrizzleCountryRepository } from './infrastructure/drizzle/common-drizzle-country.repository.js';
export { commonCountryTable } from './infrastructure/drizzle/common-drizzle-country.schema.js';

// 3 - import services
import { CommonCreateCountriesService } from './application/create/common-create-countries.service.js';
import { CommonCreateCountryService } from './application/create/common-create-country.service.js';
import { CommonDeleteCountriesService } from './application/delete/common-delete-countries.service.js';
import { CommonDeleteCountryByIdService } from './application/delete/common-delete-country-by-id.service.js';
import { CommonFindCountryByIdService } from './application/find/common-find-country-by-id.service.js';
import { CommonFindCountryService } from './application/find/common-find-country.service.js';
import { CommonGetCountriesService } from './application/get/common-get-countries.service.js';
import { CommonPaginateCountriesService } from './application/paginate/common-paginate-countries.service.js';
import { CommonUpdateCountriesService } from './application/update/common-update-countries.service.js';
import { CommonUpdateCountryByIdService } from './application/update/common-update-country-by-id.service.js';

// 4 - import handlers
import { CommonAdministrativeAreasCountryHandler } from './application/administrative-areas/common-administrative-areas-country.handler.js';
import { CommonCreateCountriesHandler } from './application/create/common-create-countries.handler.js';
import { CommonCreateCountryHandler } from './application/create/common-create-country.handler.js';
import { CommonDeleteCountriesHandler } from './application/delete/common-delete-countries.handler.js';
import { CommonDeleteCountryByIdHandler } from './application/delete/common-delete-country-by-id.handler.js';
import { CommonFindCountryByIdHandler } from './application/find/common-find-country-by-id.handler.js';
import { CommonFindCountryHandler } from './application/find/common-find-country.handler.js';
import { CommonGetCountriesHandler } from './application/get/common-get-countries.handler.js';
import { CommonPaginateCountriesHandler } from './application/paginate/common-paginate-countries.handler.js';
import { CommonUpdateCountriesHandler } from './application/update/common-update-countries.handler.js';
import { CommonUpdateCountryByIdHandler } from './application/update/common-update-country-by-id.handler.js';

// 5 - export services
export {
  CommonCreateCountriesService,
  CommonCreateCountryService,
  CommonDeleteCountriesService,
  CommonDeleteCountryByIdService,
  CommonFindCountryByIdService,
  CommonFindCountryService,
  CommonGetCountriesService,
  CommonPaginateCountriesService,
  CommonUpdateCountriesService,
  CommonUpdateCountryByIdService,
};

// 6 - export handlers
export {
  CommonAdministrativeAreasCountryHandler,
  CommonCreateCountriesHandler,
  CommonCreateCountryHandler,
  CommonDeleteCountriesHandler,
  CommonDeleteCountryByIdHandler,
  CommonFindCountryByIdHandler,
  CommonFindCountryHandler,
  CommonGetCountriesHandler,
  CommonPaginateCountriesHandler,
  CommonUpdateCountriesHandler,
  CommonUpdateCountryByIdHandler,
};

export const CommonCountryHandlers = [
  CommonCreateCountryHandler,
  CommonCreateCountriesHandler,
  CommonPaginateCountriesHandler,
  CommonGetCountriesHandler,
  CommonFindCountryByIdHandler,
  CommonFindCountryHandler,
  CommonUpdateCountryByIdHandler,
  CommonUpdateCountriesHandler,
  CommonDeleteCountryByIdHandler,
  CommonDeleteCountriesHandler,
  CommonAdministrativeAreasCountryHandler,
];

export const CommonCountryServices = [
  CommonCreateCountryService,
  CommonCreateCountriesService,
  CommonPaginateCountriesService,
  CommonGetCountriesService,
  CommonFindCountryService,
  CommonFindCountryByIdService,
  CommonUpdateCountryByIdService,
  CommonUpdateCountriesService,
  CommonDeleteCountryByIdService,
  CommonDeleteCountriesService,
];
