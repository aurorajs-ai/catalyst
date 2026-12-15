/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
 */
import {
  CommonAdministrativeAreaLevel3,
  CommonCreateAdministrativeAreaLevel3Input,
  CommonUpdateAdministrativeAreaLevel3ByIdInput,
  CommonUpdateAdministrativeAreasLevel3Input,
} from '@api/graphql.js';
import { commonAdministrativeAreaLevel3Table } from '@app/common/administrative-area-level-3/infrastructure/drizzle/common-drizzle-administrative-area-level-3.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class CommonDrizzleAdministrativeAreaLevel3Repository extends DrizzleCatalystRepository<
  typeof commonAdministrativeAreaLevel3Table.$inferSelect,
  CommonAdministrativeAreaLevel3,
  CommonCreateAdministrativeAreaLevel3Input,
  CommonUpdateAdministrativeAreaLevel3ByIdInput,
  CommonUpdateAdministrativeAreasLevel3Input
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = commonAdministrativeAreaLevel3Table;
    this.queryKey = 'commonAdministrativeAreaLevel3';
    this.aggregateName = 'CommonAdministrativeAreaLevel3';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
