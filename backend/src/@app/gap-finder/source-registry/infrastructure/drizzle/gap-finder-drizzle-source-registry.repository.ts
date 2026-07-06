/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import {
  GapFinderCreateSourceRegistryInput,
  GapFinderSourceRegistry,
  GapFinderUpdateSourceRegistriesInput,
  GapFinderUpdateSourceRegistryByIdInput,
} from '@api/graphql';
import { gapFinderSourceRegistryTable } from '@app/gap-finder/source-registry';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzleSourceRegistryRepository extends DrizzleCatalystRepository<
  typeof gapFinderSourceRegistryTable.$inferSelect,
  GapFinderSourceRegistry,
  GapFinderCreateSourceRegistryInput,
  GapFinderUpdateSourceRegistryByIdInput,
  GapFinderUpdateSourceRegistriesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderSourceRegistryTable;
    this.queryKey = 'gapFinderSourceRegistry';
    this.aggregateName = 'GapFinderSourceRegistry';
  }
}
