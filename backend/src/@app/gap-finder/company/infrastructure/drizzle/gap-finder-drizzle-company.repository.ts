/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import {
  GapFinderCompany,
  GapFinderCreateCompanyInput,
  GapFinderUpdateCompaniesInput,
  GapFinderUpdateCompanyByIdInput,
} from '@api/graphql';
import { gapFinderCompanyTable } from '@app/gap-finder/company';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzleCompanyRepository extends DrizzleCatalystRepository<
  typeof gapFinderCompanyTable.$inferSelect,
  GapFinderCompany,
  GapFinderCreateCompanyInput,
  GapFinderUpdateCompanyByIdInput,
  GapFinderUpdateCompaniesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderCompanyTable;
    this.queryKey = 'gapFinderCompany';
    this.aggregateName = 'GapFinderCompany';
  }
}
