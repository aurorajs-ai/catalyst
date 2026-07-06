/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderAnnualFinancialDto } from './dto/gap-finder-annual-financial.dto';
export { GapFinderCreateAnnualFinancialDto } from './dto/gap-finder-create-annual-financial.dto';
export { GapFinderUpdateAnnualFinancialByIdDto } from './dto/gap-finder-update-annual-financial-by-id.dto';
export { GapFinderUpdateAnnualFinancialsDto } from './dto/gap-finder-update-annual-financials.dto';

// 2 - export controllers
export {
  GapFinderCreateAnnualFinancialController,
  GapFinderCreateAnnualFinancialsController,
  GapFinderDeleteAnnualFinancialByIdController,
  GapFinderDeleteAnnualFinancialsController,
  GapFinderFindAnnualFinancialByIdController,
  GapFinderFindAnnualFinancialController,
  GapFinderGetAnnualFinancialsController,
  GapFinderPaginateAnnualFinancialsController,
  GapFinderUpdateAnnualFinancialByIdController,
  GapFinderUpdateAnnualFinancialsController,
};

// 3 - export resolvers
export {
  GapFinderCreateAnnualFinancialResolver,
  GapFinderCreateAnnualFinancialsResolver,
  GapFinderDeleteAnnualFinancialByIdResolver,
  GapFinderDeleteAnnualFinancialsResolver,
  GapFinderFindAnnualFinancialByIdResolver,
  GapFinderFindAnnualFinancialResolver,
  GapFinderGetAnnualFinancialsResolver,
  GapFinderPaginateAnnualFinancialsResolver,
  GapFinderUpdateAnnualFinancialByIdResolver,
  GapFinderUpdateAnnualFinancialsResolver,
};

// 4 - import controllers
import { GapFinderCreateAnnualFinancialController } from './controllers/gap-finder-create-annual-financial.controller';
import { GapFinderCreateAnnualFinancialsController } from './controllers/gap-finder-create-annual-financials.controller';
import { GapFinderDeleteAnnualFinancialByIdController } from './controllers/gap-finder-delete-annual-financial-by-id.controller';
import { GapFinderDeleteAnnualFinancialsController } from './controllers/gap-finder-delete-annual-financials.controller';
import { GapFinderFindAnnualFinancialByIdController } from './controllers/gap-finder-find-annual-financial-by-id.controller';
import { GapFinderFindAnnualFinancialController } from './controllers/gap-finder-find-annual-financial.controller';
import { GapFinderGetAnnualFinancialsController } from './controllers/gap-finder-get-annual-financials.controller';
import { GapFinderPaginateAnnualFinancialsController } from './controllers/gap-finder-paginate-annual-financials.controller';
import { GapFinderUpdateAnnualFinancialByIdController } from './controllers/gap-finder-update-annual-financial-by-id.controller';
import { GapFinderUpdateAnnualFinancialsController } from './controllers/gap-finder-update-annual-financials.controller';

// 5 - import resolvers
import { GapFinderCreateAnnualFinancialResolver } from './resolvers/gap-finder-create-annual-financial.resolver';
import { GapFinderCreateAnnualFinancialsResolver } from './resolvers/gap-finder-create-annual-financials.resolver';
import { GapFinderDeleteAnnualFinancialByIdResolver } from './resolvers/gap-finder-delete-annual-financial-by-id.resolver';
import { GapFinderDeleteAnnualFinancialsResolver } from './resolvers/gap-finder-delete-annual-financials.resolver';
import { GapFinderFindAnnualFinancialByIdResolver } from './resolvers/gap-finder-find-annual-financial-by-id.resolver';
import { GapFinderFindAnnualFinancialResolver } from './resolvers/gap-finder-find-annual-financial.resolver';
import { GapFinderGetAnnualFinancialsResolver } from './resolvers/gap-finder-get-annual-financials.resolver';
import { GapFinderPaginateAnnualFinancialsResolver } from './resolvers/gap-finder-paginate-annual-financials.resolver';
import { GapFinderUpdateAnnualFinancialByIdResolver } from './resolvers/gap-finder-update-annual-financial-by-id.resolver';
import { GapFinderUpdateAnnualFinancialsResolver } from './resolvers/gap-finder-update-annual-financials.resolver';

export const GapFinderAnnualFinancialApiControllers = [
  GapFinderCreateAnnualFinancialController,
  GapFinderCreateAnnualFinancialsController,
  GapFinderPaginateAnnualFinancialsController,
  GapFinderGetAnnualFinancialsController,
  GapFinderFindAnnualFinancialByIdController,
  GapFinderFindAnnualFinancialController,
  GapFinderUpdateAnnualFinancialByIdController,
  GapFinderUpdateAnnualFinancialsController,
  GapFinderDeleteAnnualFinancialByIdController,
  GapFinderDeleteAnnualFinancialsController,
];

export const GapFinderAnnualFinancialApiResolvers = [
  GapFinderCreateAnnualFinancialResolver,
  GapFinderCreateAnnualFinancialsResolver,
  GapFinderPaginateAnnualFinancialsResolver,
  GapFinderGetAnnualFinancialsResolver,
  GapFinderFindAnnualFinancialByIdResolver,
  GapFinderFindAnnualFinancialResolver,
  GapFinderUpdateAnnualFinancialByIdResolver,
  GapFinderUpdateAnnualFinancialsResolver,
  GapFinderDeleteAnnualFinancialByIdResolver,
  GapFinderDeleteAnnualFinancialsResolver,
];
