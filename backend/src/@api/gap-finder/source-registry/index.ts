/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
// 1 - export DTOs
export { GapFinderCreateSourceRegistryDto } from './dto/gap-finder-create-source-registry.dto';
export { GapFinderSourceRegistryDto } from './dto/gap-finder-source-registry.dto';
export { GapFinderUpdateSourceRegistriesDto } from './dto/gap-finder-update-source-registries.dto';
export { GapFinderUpdateSourceRegistryByIdDto } from './dto/gap-finder-update-source-registry-by-id.dto';

// 2 - export controllers
export {
  GapFinderCreateSourceRegistriesController,
  GapFinderCreateSourceRegistryController,
  GapFinderDeleteSourceRegistriesController,
  GapFinderDeleteSourceRegistryByIdController,
  GapFinderFindSourceRegistryByIdController,
  GapFinderFindSourceRegistryController,
  GapFinderGetSourceRegistriesController,
  GapFinderPaginateSourceRegistriesController,
  GapFinderUpdateSourceRegistriesController,
  GapFinderUpdateSourceRegistryByIdController,
};

// 3 - export resolvers
export {
  GapFinderCreateSourceRegistriesResolver,
  GapFinderCreateSourceRegistryResolver,
  GapFinderDeleteSourceRegistriesResolver,
  GapFinderDeleteSourceRegistryByIdResolver,
  GapFinderFindSourceRegistryByIdResolver,
  GapFinderFindSourceRegistryResolver,
  GapFinderGetSourceRegistriesResolver,
  GapFinderPaginateSourceRegistriesResolver,
  GapFinderUpdateSourceRegistriesResolver,
  GapFinderUpdateSourceRegistryByIdResolver,
};

// 4 - import controllers
import { GapFinderCreateSourceRegistriesController } from './controllers/gap-finder-create-source-registries.controller';
import { GapFinderCreateSourceRegistryController } from './controllers/gap-finder-create-source-registry.controller';
import { GapFinderDeleteSourceRegistriesController } from './controllers/gap-finder-delete-source-registries.controller';
import { GapFinderDeleteSourceRegistryByIdController } from './controllers/gap-finder-delete-source-registry-by-id.controller';
import { GapFinderFindSourceRegistryByIdController } from './controllers/gap-finder-find-source-registry-by-id.controller';
import { GapFinderFindSourceRegistryController } from './controllers/gap-finder-find-source-registry.controller';
import { GapFinderGetSourceRegistriesController } from './controllers/gap-finder-get-source-registries.controller';
import { GapFinderPaginateSourceRegistriesController } from './controllers/gap-finder-paginate-source-registries.controller';
import { GapFinderUpdateSourceRegistriesController } from './controllers/gap-finder-update-source-registries.controller';
import { GapFinderUpdateSourceRegistryByIdController } from './controllers/gap-finder-update-source-registry-by-id.controller';

// 5 - import resolvers
import { GapFinderCreateSourceRegistriesResolver } from './resolvers/gap-finder-create-source-registries.resolver';
import { GapFinderCreateSourceRegistryResolver } from './resolvers/gap-finder-create-source-registry.resolver';
import { GapFinderDeleteSourceRegistriesResolver } from './resolvers/gap-finder-delete-source-registries.resolver';
import { GapFinderDeleteSourceRegistryByIdResolver } from './resolvers/gap-finder-delete-source-registry-by-id.resolver';
import { GapFinderFindSourceRegistryByIdResolver } from './resolvers/gap-finder-find-source-registry-by-id.resolver';
import { GapFinderFindSourceRegistryResolver } from './resolvers/gap-finder-find-source-registry.resolver';
import { GapFinderGetSourceRegistriesResolver } from './resolvers/gap-finder-get-source-registries.resolver';
import { GapFinderPaginateSourceRegistriesResolver } from './resolvers/gap-finder-paginate-source-registries.resolver';
import { GapFinderUpdateSourceRegistriesResolver } from './resolvers/gap-finder-update-source-registries.resolver';
import { GapFinderUpdateSourceRegistryByIdResolver } from './resolvers/gap-finder-update-source-registry-by-id.resolver';

export const GapFinderSourceRegistryApiControllers = [
  GapFinderCreateSourceRegistryController,
  GapFinderCreateSourceRegistriesController,
  GapFinderPaginateSourceRegistriesController,
  GapFinderGetSourceRegistriesController,
  GapFinderFindSourceRegistryByIdController,
  GapFinderFindSourceRegistryController,
  GapFinderUpdateSourceRegistryByIdController,
  GapFinderUpdateSourceRegistriesController,
  GapFinderDeleteSourceRegistryByIdController,
  GapFinderDeleteSourceRegistriesController,
];

export const GapFinderSourceRegistryApiResolvers = [
  GapFinderCreateSourceRegistryResolver,
  GapFinderCreateSourceRegistriesResolver,
  GapFinderPaginateSourceRegistriesResolver,
  GapFinderGetSourceRegistriesResolver,
  GapFinderFindSourceRegistryByIdResolver,
  GapFinderFindSourceRegistryResolver,
  GapFinderUpdateSourceRegistryByIdResolver,
  GapFinderUpdateSourceRegistriesResolver,
  GapFinderDeleteSourceRegistryByIdResolver,
  GapFinderDeleteSourceRegistriesResolver,
];
