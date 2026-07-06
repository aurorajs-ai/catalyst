/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderCompanyDto } from './dto/gap-finder-company.dto';
export { GapFinderCreateCompanyDto } from './dto/gap-finder-create-company.dto';
export { GapFinderUpdateCompaniesDto } from './dto/gap-finder-update-companies.dto';
export { GapFinderUpdateCompanyByIdDto } from './dto/gap-finder-update-company-by-id.dto';

// 2 - export controllers
export {
  GapFinderCreateCompaniesController,
  GapFinderCreateCompanyController,
  GapFinderDeleteCompaniesController,
  GapFinderDeleteCompanyByIdController,
  GapFinderFindCompanyByIdController,
  GapFinderFindCompanyController,
  GapFinderGetCompaniesController,
  GapFinderPaginateCompaniesController,
  GapFinderUpdateCompaniesController,
  GapFinderUpdateCompanyByIdController,
};

// 3 - export resolvers
export {
  GapFinderCreateCompaniesResolver,
  GapFinderCreateCompanyResolver,
  GapFinderDeleteCompaniesResolver,
  GapFinderDeleteCompanyByIdResolver,
  GapFinderFindCompanyByIdResolver,
  GapFinderFindCompanyResolver,
  GapFinderGetCompaniesResolver,
  GapFinderPaginateCompaniesResolver,
  GapFinderUpdateCompaniesResolver,
  GapFinderUpdateCompanyByIdResolver,
};

// 4 - import controllers
import { GapFinderCreateCompaniesController } from './controllers/gap-finder-create-companies.controller';
import { GapFinderCreateCompanyController } from './controllers/gap-finder-create-company.controller';
import { GapFinderDeleteCompaniesController } from './controllers/gap-finder-delete-companies.controller';
import { GapFinderDeleteCompanyByIdController } from './controllers/gap-finder-delete-company-by-id.controller';
import { GapFinderFindCompanyByIdController } from './controllers/gap-finder-find-company-by-id.controller';
import { GapFinderFindCompanyController } from './controllers/gap-finder-find-company.controller';
import { GapFinderGetCompaniesController } from './controllers/gap-finder-get-companies.controller';
import { GapFinderPaginateCompaniesController } from './controllers/gap-finder-paginate-companies.controller';
import { GapFinderUpdateCompaniesController } from './controllers/gap-finder-update-companies.controller';
import { GapFinderUpdateCompanyByIdController } from './controllers/gap-finder-update-company-by-id.controller';

// 5 - import resolvers
import { GapFinderCreateCompaniesResolver } from './resolvers/gap-finder-create-companies.resolver';
import { GapFinderCreateCompanyResolver } from './resolvers/gap-finder-create-company.resolver';
import { GapFinderDeleteCompaniesResolver } from './resolvers/gap-finder-delete-companies.resolver';
import { GapFinderDeleteCompanyByIdResolver } from './resolvers/gap-finder-delete-company-by-id.resolver';
import { GapFinderFindCompanyByIdResolver } from './resolvers/gap-finder-find-company-by-id.resolver';
import { GapFinderFindCompanyResolver } from './resolvers/gap-finder-find-company.resolver';
import { GapFinderGetCompaniesResolver } from './resolvers/gap-finder-get-companies.resolver';
import { GapFinderPaginateCompaniesResolver } from './resolvers/gap-finder-paginate-companies.resolver';
import { GapFinderUpdateCompaniesResolver } from './resolvers/gap-finder-update-companies.resolver';
import { GapFinderUpdateCompanyByIdResolver } from './resolvers/gap-finder-update-company-by-id.resolver';

export const GapFinderCompanyApiControllers = [
  GapFinderCreateCompanyController,
  GapFinderCreateCompaniesController,
  GapFinderPaginateCompaniesController,
  GapFinderGetCompaniesController,
  GapFinderFindCompanyByIdController,
  GapFinderFindCompanyController,
  GapFinderUpdateCompanyByIdController,
  GapFinderUpdateCompaniesController,
  GapFinderDeleteCompanyByIdController,
  GapFinderDeleteCompaniesController,
];

export const GapFinderCompanyApiResolvers = [
  GapFinderCreateCompanyResolver,
  GapFinderCreateCompaniesResolver,
  GapFinderPaginateCompaniesResolver,
  GapFinderGetCompaniesResolver,
  GapFinderFindCompanyByIdResolver,
  GapFinderFindCompanyResolver,
  GapFinderUpdateCompanyByIdResolver,
  GapFinderUpdateCompaniesResolver,
  GapFinderDeleteCompanyByIdResolver,
  GapFinderDeleteCompaniesResolver,
];
