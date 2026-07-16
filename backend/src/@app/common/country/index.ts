/**
 * @aurora-catalyst-generated
 * @source cliter/common/country.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { CommonDrizzleCountryI18nRepository } from './infrastructure/drizzle/common-drizzle-country-i18n.repository';
export { commonCountryI18nTable } from './infrastructure/drizzle/common-drizzle-country-i18n.schema';
export { CommonDrizzleCountryRepository } from './infrastructure/drizzle/common-drizzle-country.repository';
export { commonCountryTable } from './infrastructure/drizzle/common-drizzle-country.schema';

// 3 - import services
import { CommonCreateCountriesService } from './application/create/common-create-countries.service';
import { CommonCreateCountryService } from './application/create/common-create-country.service';
import { CommonDeleteCountriesService } from './application/delete/common-delete-countries.service';
import { CommonDeleteCountryByIdService } from './application/delete/common-delete-country-by-id.service';
import { CommonFindCountryByIdService } from './application/find/common-find-country-by-id.service';
import { CommonFindCountryService } from './application/find/common-find-country.service';
import { CommonGetCountriesService } from './application/get/common-get-countries.service';
import { CommonPaginateCountriesService } from './application/paginate/common-paginate-countries.service';
import { CommonUpdateCountriesService } from './application/update/common-update-countries.service';
import { CommonUpdateCountryByIdService } from './application/update/common-update-country-by-id.service';

// 4 - import handlers
import { CommonAdministrativeAreasCountryHandler } from './application/administrative-areas/common-administrative-areas-country.handler';
import { CommonCreateCountriesHandler } from './application/create/common-create-countries.handler';
import { CommonCreateCountryHandler } from './application/create/common-create-country.handler';
import { CommonDeleteCountriesHandler } from './application/delete/common-delete-countries.handler';
import { CommonDeleteCountryByIdHandler } from './application/delete/common-delete-country-by-id.handler';
import { CommonFindCountryByIdHandler } from './application/find/common-find-country-by-id.handler';
import { CommonFindCountryHandler } from './application/find/common-find-country.handler';
import { CommonGetCountriesHandler } from './application/get/common-get-countries.handler';
import { CommonPaginateCountriesHandler } from './application/paginate/common-paginate-countries.handler';
import { CommonUpdateCountriesHandler } from './application/update/common-update-countries.handler';
import { CommonUpdateCountryByIdHandler } from './application/update/common-update-country-by-id.handler';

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
