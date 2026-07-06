/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderCreateIngestionQuarantineDto } from './dto/gap-finder-create-ingestion-quarantine.dto';
export { GapFinderIngestionQuarantineDto } from './dto/gap-finder-ingestion-quarantine.dto';
export { GapFinderUpdateIngestionQuarantineByIdDto } from './dto/gap-finder-update-ingestion-quarantine-by-id.dto';
export { GapFinderUpdateIngestionQuarantinesDto } from './dto/gap-finder-update-ingestion-quarantines.dto';

// 2 - export controllers
export {
  GapFinderCreateIngestionQuarantineController,
  GapFinderCreateIngestionQuarantinesController,
  GapFinderDeleteIngestionQuarantineByIdController,
  GapFinderDeleteIngestionQuarantinesController,
  GapFinderFindIngestionQuarantineByIdController,
  GapFinderFindIngestionQuarantineController,
  GapFinderGetIngestionQuarantinesController,
  GapFinderPaginateIngestionQuarantinesController,
  GapFinderUpdateIngestionQuarantineByIdController,
  GapFinderUpdateIngestionQuarantinesController,
};

// 3 - export resolvers
export {
  GapFinderCreateIngestionQuarantineResolver,
  GapFinderCreateIngestionQuarantinesResolver,
  GapFinderDeleteIngestionQuarantineByIdResolver,
  GapFinderDeleteIngestionQuarantinesResolver,
  GapFinderFindIngestionQuarantineByIdResolver,
  GapFinderFindIngestionQuarantineResolver,
  GapFinderGetIngestionQuarantinesResolver,
  GapFinderPaginateIngestionQuarantinesResolver,
  GapFinderUpdateIngestionQuarantineByIdResolver,
  GapFinderUpdateIngestionQuarantinesResolver,
};

// 4 - import controllers
import { GapFinderCreateIngestionQuarantineController } from './controllers/gap-finder-create-ingestion-quarantine.controller';
import { GapFinderCreateIngestionQuarantinesController } from './controllers/gap-finder-create-ingestion-quarantines.controller';
import { GapFinderDeleteIngestionQuarantineByIdController } from './controllers/gap-finder-delete-ingestion-quarantine-by-id.controller';
import { GapFinderDeleteIngestionQuarantinesController } from './controllers/gap-finder-delete-ingestion-quarantines.controller';
import { GapFinderFindIngestionQuarantineByIdController } from './controllers/gap-finder-find-ingestion-quarantine-by-id.controller';
import { GapFinderFindIngestionQuarantineController } from './controllers/gap-finder-find-ingestion-quarantine.controller';
import { GapFinderGetIngestionQuarantinesController } from './controllers/gap-finder-get-ingestion-quarantines.controller';
import { GapFinderPaginateIngestionQuarantinesController } from './controllers/gap-finder-paginate-ingestion-quarantines.controller';
import { GapFinderUpdateIngestionQuarantineByIdController } from './controllers/gap-finder-update-ingestion-quarantine-by-id.controller';
import { GapFinderUpdateIngestionQuarantinesController } from './controllers/gap-finder-update-ingestion-quarantines.controller';

// 5 - import resolvers
import { GapFinderCreateIngestionQuarantineResolver } from './resolvers/gap-finder-create-ingestion-quarantine.resolver';
import { GapFinderCreateIngestionQuarantinesResolver } from './resolvers/gap-finder-create-ingestion-quarantines.resolver';
import { GapFinderDeleteIngestionQuarantineByIdResolver } from './resolvers/gap-finder-delete-ingestion-quarantine-by-id.resolver';
import { GapFinderDeleteIngestionQuarantinesResolver } from './resolvers/gap-finder-delete-ingestion-quarantines.resolver';
import { GapFinderFindIngestionQuarantineByIdResolver } from './resolvers/gap-finder-find-ingestion-quarantine-by-id.resolver';
import { GapFinderFindIngestionQuarantineResolver } from './resolvers/gap-finder-find-ingestion-quarantine.resolver';
import { GapFinderGetIngestionQuarantinesResolver } from './resolvers/gap-finder-get-ingestion-quarantines.resolver';
import { GapFinderPaginateIngestionQuarantinesResolver } from './resolvers/gap-finder-paginate-ingestion-quarantines.resolver';
import { GapFinderUpdateIngestionQuarantineByIdResolver } from './resolvers/gap-finder-update-ingestion-quarantine-by-id.resolver';
import { GapFinderUpdateIngestionQuarantinesResolver } from './resolvers/gap-finder-update-ingestion-quarantines.resolver';

export const GapFinderIngestionQuarantineApiControllers = [
  GapFinderCreateIngestionQuarantineController,
  GapFinderCreateIngestionQuarantinesController,
  GapFinderPaginateIngestionQuarantinesController,
  GapFinderGetIngestionQuarantinesController,
  GapFinderFindIngestionQuarantineByIdController,
  GapFinderFindIngestionQuarantineController,
  GapFinderUpdateIngestionQuarantineByIdController,
  GapFinderUpdateIngestionQuarantinesController,
  GapFinderDeleteIngestionQuarantineByIdController,
  GapFinderDeleteIngestionQuarantinesController,
];

export const GapFinderIngestionQuarantineApiResolvers = [
  GapFinderCreateIngestionQuarantineResolver,
  GapFinderCreateIngestionQuarantinesResolver,
  GapFinderPaginateIngestionQuarantinesResolver,
  GapFinderGetIngestionQuarantinesResolver,
  GapFinderFindIngestionQuarantineByIdResolver,
  GapFinderFindIngestionQuarantineResolver,
  GapFinderUpdateIngestionQuarantineByIdResolver,
  GapFinderUpdateIngestionQuarantinesResolver,
  GapFinderDeleteIngestionQuarantineByIdResolver,
  GapFinderDeleteIngestionQuarantinesResolver,
];
