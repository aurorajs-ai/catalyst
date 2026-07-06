/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { GapFinderDrizzleSourceRegistryRepository } from './infrastructure/drizzle/gap-finder-drizzle-source-registry.repository';
export { gapFinderSourceRegistryTable } from './infrastructure/drizzle/gap-finder-drizzle-source-registry.schema';

// 3 - export services
export {
  GapFinderCreateSourceRegistriesService,
  GapFinderCreateSourceRegistryService,
  GapFinderDeleteSourceRegistriesService,
  GapFinderDeleteSourceRegistryByIdService,
  GapFinderFindSourceRegistryByIdService,
  GapFinderFindSourceRegistryService,
  GapFinderGetSourceRegistriesService,
  GapFinderPaginateSourceRegistriesService,
  GapFinderUpdateSourceRegistriesService,
  GapFinderUpdateSourceRegistryByIdService,
};

// 4 - export handlers
export {
  GapFinderCreateSourceRegistriesHandler,
  GapFinderCreateSourceRegistryHandler,
  GapFinderDeleteSourceRegistriesHandler,
  GapFinderDeleteSourceRegistryByIdHandler,
  GapFinderFindSourceRegistryByIdHandler,
  GapFinderFindSourceRegistryHandler,
  GapFinderGetSourceRegistriesHandler,
  GapFinderPaginateSourceRegistriesHandler,
  GapFinderUpdateSourceRegistriesHandler,
  GapFinderUpdateSourceRegistryByIdHandler,
};

// 5 - import services
import { GapFinderCreateSourceRegistriesService } from './application/create/gap-finder-create-source-registries.service';
import { GapFinderCreateSourceRegistryService } from './application/create/gap-finder-create-source-registry.service';
import { GapFinderDeleteSourceRegistriesService } from './application/delete/gap-finder-delete-source-registries.service';
import { GapFinderDeleteSourceRegistryByIdService } from './application/delete/gap-finder-delete-source-registry-by-id.service';
import { GapFinderFindSourceRegistryByIdService } from './application/find/gap-finder-find-source-registry-by-id.service';
import { GapFinderFindSourceRegistryService } from './application/find/gap-finder-find-source-registry.service';
import { GapFinderGetSourceRegistriesService } from './application/get/gap-finder-get-source-registries.service';
import { GapFinderPaginateSourceRegistriesService } from './application/paginate/gap-finder-paginate-source-registries.service';
import { GapFinderUpdateSourceRegistriesService } from './application/update/gap-finder-update-source-registries.service';
import { GapFinderUpdateSourceRegistryByIdService } from './application/update/gap-finder-update-source-registry-by-id.service';

// 6 - import handlers
import { GapFinderCreateSourceRegistriesHandler } from './application/create/gap-finder-create-source-registries.handler';
import { GapFinderCreateSourceRegistryHandler } from './application/create/gap-finder-create-source-registry.handler';
import { GapFinderDeleteSourceRegistriesHandler } from './application/delete/gap-finder-delete-source-registries.handler';
import { GapFinderDeleteSourceRegistryByIdHandler } from './application/delete/gap-finder-delete-source-registry-by-id.handler';
import { GapFinderFindSourceRegistryByIdHandler } from './application/find/gap-finder-find-source-registry-by-id.handler';
import { GapFinderFindSourceRegistryHandler } from './application/find/gap-finder-find-source-registry.handler';
import { GapFinderGetSourceRegistriesHandler } from './application/get/gap-finder-get-source-registries.handler';
import { GapFinderPaginateSourceRegistriesHandler } from './application/paginate/gap-finder-paginate-source-registries.handler';
import { GapFinderUpdateSourceRegistriesHandler } from './application/update/gap-finder-update-source-registries.handler';
import { GapFinderUpdateSourceRegistryByIdHandler } from './application/update/gap-finder-update-source-registry-by-id.handler';

export const GapFinderSourceRegistryHandlers = [
  GapFinderCreateSourceRegistryHandler,
  GapFinderCreateSourceRegistriesHandler,
  GapFinderPaginateSourceRegistriesHandler,
  GapFinderGetSourceRegistriesHandler,
  GapFinderFindSourceRegistryByIdHandler,
  GapFinderFindSourceRegistryHandler,
  GapFinderUpdateSourceRegistryByIdHandler,
  GapFinderUpdateSourceRegistriesHandler,
  GapFinderDeleteSourceRegistryByIdHandler,
  GapFinderDeleteSourceRegistriesHandler,
];

export const GapFinderSourceRegistryServices = [
  GapFinderCreateSourceRegistryService,
  GapFinderCreateSourceRegistriesService,
  GapFinderPaginateSourceRegistriesService,
  GapFinderGetSourceRegistriesService,
  GapFinderFindSourceRegistryService,
  GapFinderFindSourceRegistryByIdService,
  GapFinderUpdateSourceRegistryByIdService,
  GapFinderUpdateSourceRegistriesService,
  GapFinderDeleteSourceRegistryByIdService,
  GapFinderDeleteSourceRegistriesService,
];
