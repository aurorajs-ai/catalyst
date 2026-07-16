/**
 * @aurora-catalyst-generated
 * @source cliter/common/country.aurora.yaml
 */
// 1 - export DTOs
export { CommonCountryDto } from './dto/common-country.dto';
export { CommonCreateCountryDto } from './dto/common-create-country.dto';
export { CommonUpdateCountriesDto } from './dto/common-update-countries.dto';
export { CommonUpdateCountryByIdDto } from './dto/common-update-country-by-id.dto';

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
import { CommonAdministrativeAreasCountryController } from './controllers/common-administrative-areas-country.controller';
import { CommonCreateCountriesController } from './controllers/common-create-countries.controller';
import { CommonCreateCountryController } from './controllers/common-create-country.controller';
import { CommonDeleteCountriesController } from './controllers/common-delete-countries.controller';
import { CommonDeleteCountryByIdController } from './controllers/common-delete-country-by-id.controller';
import { CommonFindCountryByIdController } from './controllers/common-find-country-by-id.controller';
import { CommonFindCountryController } from './controllers/common-find-country.controller';
import { CommonGetCountriesController } from './controllers/common-get-countries.controller';
import { CommonPaginateCountriesController } from './controllers/common-paginate-countries.controller';
import { CommonUpdateCountriesController } from './controllers/common-update-countries.controller';
import { CommonUpdateCountryByIdController } from './controllers/common-update-country-by-id.controller';

// 5 - import resolvers
import { CommonAdministrativeAreasCountryResolver } from './resolvers/common-administrative-areas-country.resolver';
import { CommonCreateCountriesResolver } from './resolvers/common-create-countries.resolver';
import { CommonCreateCountryResolver } from './resolvers/common-create-country.resolver';
import { CommonDeleteCountriesResolver } from './resolvers/common-delete-countries.resolver';
import { CommonDeleteCountryByIdResolver } from './resolvers/common-delete-country-by-id.resolver';
import { CommonFindCountryByIdResolver } from './resolvers/common-find-country-by-id.resolver';
import { CommonFindCountryResolver } from './resolvers/common-find-country.resolver';
import { CommonGetCountriesResolver } from './resolvers/common-get-countries.resolver';
import { CommonPaginateCountriesResolver } from './resolvers/common-paginate-countries.resolver';
import { CommonUpdateCountriesResolver } from './resolvers/common-update-countries.resolver';
import { CommonUpdateCountryByIdResolver } from './resolvers/common-update-country-by-id.resolver';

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
