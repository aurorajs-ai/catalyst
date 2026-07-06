/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { GapFinderDrizzleCompanyRepository } from './infrastructure/drizzle/gap-finder-drizzle-company.repository';
export { gapFinderCompanyTable } from './infrastructure/drizzle/gap-finder-drizzle-company.schema';



// 5 - import services
import { GapFinderCreateCompaniesService } from './application/create/gap-finder-create-companies.service';
import { GapFinderCreateCompanyService } from './application/create/gap-finder-create-company.service';
import { GapFinderDeleteCompaniesService } from './application/delete/gap-finder-delete-companies.service';
import { GapFinderDeleteCompanyByIdService } from './application/delete/gap-finder-delete-company-by-id.service';
import { GapFinderFindCompanyByIdService } from './application/find/gap-finder-find-company-by-id.service';
import { GapFinderFindCompanyService } from './application/find/gap-finder-find-company.service';
import { GapFinderGetCompaniesService } from './application/get/gap-finder-get-companies.service';
import { GapFinderPaginateCompaniesService } from './application/paginate/gap-finder-paginate-companies.service';
import { GapFinderUpdateCompaniesService } from './application/update/gap-finder-update-companies.service';
import { GapFinderUpdateCompanyByIdService } from './application/update/gap-finder-update-company-by-id.service';

// 6 - import handlers
import { GapFinderCreateCompaniesHandler } from './application/create/gap-finder-create-companies.handler';
import { GapFinderCreateCompanyHandler } from './application/create/gap-finder-create-company.handler';
import { GapFinderDeleteCompaniesHandler } from './application/delete/gap-finder-delete-companies.handler';
import { GapFinderDeleteCompanyByIdHandler } from './application/delete/gap-finder-delete-company-by-id.handler';
import { GapFinderFindCompanyByIdHandler } from './application/find/gap-finder-find-company-by-id.handler';
import { GapFinderFindCompanyHandler } from './application/find/gap-finder-find-company.handler';
import { GapFinderGetCompaniesHandler } from './application/get/gap-finder-get-companies.handler';
import { GapFinderPaginateCompaniesHandler } from './application/paginate/gap-finder-paginate-companies.handler';
import { GapFinderUpdateCompaniesHandler } from './application/update/gap-finder-update-companies.handler';
import { GapFinderUpdateCompanyByIdHandler } from './application/update/gap-finder-update-company-by-id.handler';

// 3 - export services
export {
  GapFinderCreateCompaniesService,
  GapFinderCreateCompanyService,
  GapFinderDeleteCompaniesService,
  GapFinderDeleteCompanyByIdService,
  GapFinderFindCompanyByIdService,
  GapFinderFindCompanyService,
  GapFinderGetCompaniesService,
  GapFinderPaginateCompaniesService,
  GapFinderUpdateCompaniesService,
  GapFinderUpdateCompanyByIdService,
};
// 4 - export handlers
export {
  GapFinderCreateCompaniesHandler,
  GapFinderCreateCompanyHandler,
  GapFinderDeleteCompaniesHandler,
  GapFinderDeleteCompanyByIdHandler,
  GapFinderFindCompanyByIdHandler,
  GapFinderFindCompanyHandler,
  GapFinderGetCompaniesHandler,
  GapFinderPaginateCompaniesHandler,
  GapFinderUpdateCompaniesHandler,
  GapFinderUpdateCompanyByIdHandler,
};

export const GapFinderCompanyHandlers = [
  GapFinderCreateCompanyHandler,
  GapFinderCreateCompaniesHandler,
  GapFinderPaginateCompaniesHandler,
  GapFinderGetCompaniesHandler,
  GapFinderFindCompanyByIdHandler,
  GapFinderFindCompanyHandler,
  GapFinderUpdateCompanyByIdHandler,
  GapFinderUpdateCompaniesHandler,
  GapFinderDeleteCompanyByIdHandler,
  GapFinderDeleteCompaniesHandler,
];

export const GapFinderCompanyServices = [
  GapFinderCreateCompanyService,
  GapFinderCreateCompaniesService,
  GapFinderPaginateCompaniesService,
  GapFinderGetCompaniesService,
  GapFinderFindCompanyService,
  GapFinderFindCompanyByIdService,
  GapFinderUpdateCompanyByIdService,
  GapFinderUpdateCompaniesService,
  GapFinderDeleteCompanyByIdService,
  GapFinderDeleteCompaniesService,
];
