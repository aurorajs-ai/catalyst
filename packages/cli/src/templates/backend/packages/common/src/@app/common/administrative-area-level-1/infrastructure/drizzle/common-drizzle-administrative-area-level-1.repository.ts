/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-1.module.yaml
 */
import {
  CommonAdministrativeAreaLevel1,
  CommonCreateAdministrativeAreaLevel1Input,
  CommonUpdateAdministrativeAreaLevel1ByIdInput,
  CommonUpdateAdministrativeAreasLevel1Input,
} from '@api/graphql.js';
import { commonAdministrativeAreaLevel1Table } from '@app/common/administrative-area-level-1/infrastructure/drizzle/common-drizzle-administrative-area-level-1.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class CommonDrizzleAdministrativeAreaLevel1Repository extends DrizzleCatalystRepository<
  typeof commonAdministrativeAreaLevel1Table.$inferSelect,
  CommonAdministrativeAreaLevel1,
  CommonCreateAdministrativeAreaLevel1Input,
  CommonUpdateAdministrativeAreaLevel1ByIdInput,
  CommonUpdateAdministrativeAreasLevel1Input
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = commonAdministrativeAreaLevel1Table;
    this.queryKey = 'commonAdministrativeAreaLevel1';
    this.aggregateName = 'CommonAdministrativeAreaLevel1';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
