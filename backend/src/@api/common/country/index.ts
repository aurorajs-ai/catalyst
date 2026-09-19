/**
 * @aurora-catalyst-generated
 * @source cliter/common/country.aurora.yaml
 */
// 1 - export DTOs
export { CommonCountryDto } from './dto/common-country.dto.js';
export { CommonCreateCountryDto } from './dto/common-create-country.dto.js';
export { CommonUpdateCountriesDto } from './dto/common-update-countries.dto.js';
export { CommonUpdateCountryByIdDto } from './dto/common-update-country-by-id.dto.js';

// 2 - export controllers
export {
  CommonAdministrativeAreasCountryController,
  CommonCreateCountriesController,
  CommonCreateCountryController,
  CommonDeleteCountriesController,
  CommonDeleteCountryByIdController,
  CommonFindCountryByIdController,
  CommonFindCountryController,
  CommonGetCountriesController,
  CommonPaginateCountriesController,
  CommonUpdateCountriesController,
  CommonUpdateCountryByIdController,
};

// 3 - export resolvers
export {
  CommonAdministrativeAreasCountryResolver,
  CommonCreateCountriesResolver,
  CommonCreateCountryResolver,
  CommonDeleteCountriesResolver,
  CommonDeleteCountryByIdResolver,
  CommonFindCountryByIdResolver,
  CommonFindCountryResolver,
  CommonGetCountriesResolver,
  CommonPaginateCountriesResolver,
  CommonUpdateCountriesResolver,
  CommonUpdateCountryByIdResolver,
};

// 4 - import controllers
import { CommonAdministrativeAreasCountryController } from './controllers/common-administrative-areas-country.controller.js';
import { CommonCreateCountriesController } from './controllers/common-create-countries.controller.js';
import { CommonCreateCountryController } from './controllers/common-create-country.controller.js';
import { CommonDeleteCountriesController } from './controllers/common-delete-countries.controller.js';
import { CommonDeleteCountryByIdController } from './controllers/common-delete-country-by-id.controller.js';
import { CommonFindCountryByIdController } from './controllers/common-find-country-by-id.controller.js';
import { CommonFindCountryController } from './controllers/common-find-country.controller.js';
import { CommonGetCountriesController } from './controllers/common-get-countries.controller.js';
import { CommonPaginateCountriesController } from './controllers/common-paginate-countries.controller.js';
import { CommonUpdateCountriesController } from './controllers/common-update-countries.controller.js';
import { CommonUpdateCountryByIdController } from './controllers/common-update-country-by-id.controller.js';

// 5 - import resolvers
import { CommonAdministrativeAreasCountryResolver } from './resolvers/common-administrative-areas-country.resolver.js';
import { CommonCreateCountriesResolver } from './resolvers/common-create-countries.resolver.js';
import { CommonCreateCountryResolver } from './resolvers/common-create-country.resolver.js';
import { CommonDeleteCountriesResolver } from './resolvers/common-delete-countries.resolver.js';
import { CommonDeleteCountryByIdResolver } from './resolvers/common-delete-country-by-id.resolver.js';
import { CommonFindCountryByIdResolver } from './resolvers/common-find-country-by-id.resolver.js';
import { CommonFindCountryResolver } from './resolvers/common-find-country.resolver.js';
import { CommonGetCountriesResolver } from './resolvers/common-get-countries.resolver.js';
import { CommonPaginateCountriesResolver } from './resolvers/common-paginate-countries.resolver.js';
import { CommonUpdateCountriesResolver } from './resolvers/common-update-countries.resolver.js';
import { CommonUpdateCountryByIdResolver } from './resolvers/common-update-country-by-id.resolver.js';

export const CommonCountryApiControllers = [
  CommonCreateCountryController,
  CommonCreateCountriesController,
  CommonPaginateCountriesController,
  CommonGetCountriesController,
  CommonFindCountryByIdController,
  CommonFindCountryController,
  CommonUpdateCountryByIdController,
  CommonUpdateCountriesController,
  CommonDeleteCountryByIdController,
  CommonDeleteCountriesController,
  CommonAdministrativeAreasCountryController,
];

export const CommonCountryApiResolvers = [
  CommonCreateCountryResolver,
  CommonCreateCountriesResolver,
  CommonPaginateCountriesResolver,
  CommonGetCountriesResolver,
  CommonFindCountryByIdResolver,
  CommonFindCountryResolver,
  CommonUpdateCountryByIdResolver,
  CommonUpdateCountriesResolver,
  CommonDeleteCountryByIdResolver,
  CommonDeleteCountriesResolver,
  CommonAdministrativeAreasCountryResolver,
];
