/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
 */
import {
  CommonAdministrativeAreaLevel2,
  CommonCreateAdministrativeAreaLevel2Input,
  CommonUpdateAdministrativeAreaLevel2ByIdInput,
  CommonUpdateAdministrativeAreasLevel2Input,
} from '@api/graphql.js';
import { commonAdministrativeAreaLevel2Table } from '@app/common/administrative-area-level-2/infrastructure/drizzle/common-drizzle-administrative-area-level-2.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class CommonDrizzleAdministrativeAreaLevel2Repository extends DrizzleCatalystRepository<
  typeof commonAdministrativeAreaLevel2Table.$inferSelect,
  CommonAdministrativeAreaLevel2,
  CommonCreateAdministrativeAreaLevel2Input,
  CommonUpdateAdministrativeAreaLevel2ByIdInput,
  CommonUpdateAdministrativeAreasLevel2Input
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = commonAdministrativeAreaLevel2Table;
    this.queryKey = 'commonAdministrativeAreaLevel2';
    this.aggregateName = 'CommonAdministrativeAreaLevel2';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
