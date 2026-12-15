/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import {
  CommonCreateLangInput,
  CommonLang,
  CommonUpdateLangByIdInput,
  CommonUpdateLangsInput,
} from '@api/graphql.js';
import { commonLangTable } from '@app/common/lang/infrastructure/drizzle/common-drizzle-lang.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class CommonDrizzleLangRepository extends DrizzleCatalystRepository<
  typeof commonLangTable.$inferSelect,
  CommonLang,
  CommonCreateLangInput,
  CommonUpdateLangByIdInput,
  CommonUpdateLangsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = commonLangTable;
    this.queryKey = 'commonLang';
    this.aggregateName = 'CommonLang';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
