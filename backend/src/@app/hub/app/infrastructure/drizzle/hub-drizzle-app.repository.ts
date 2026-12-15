/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 */
import {
  HubApp,
  HubCreateAppInput,
  HubUpdateAppByIdInput,
  HubUpdateAppsInput,
} from '@api/graphql.js';
import { hubAppTable } from '@app/hub/app/infrastructure/drizzle/hub-drizzle-app.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

// MANUALLY MAINTAINED — m2m pivot-sync hooks REMOVED (mirror of the Sequelize
// incumbent, which had none): hub's launchpad pivot rows (hub_app_account) are
// created LAZILY by the dedicated toggle-favorite / save-my-launchpad-layout
// handlers (BR-HUB-APP-ACCOUNT-002), never through app create/update. The API
// inputs deliberately expose NO `accountIds` field, so the codegen's generic
// pivot-sync hooks reference a field that does not exist and are dead code.
// If a future yaml regen re-emits them, remove them again (or gate the codegen).

@Injectable()
export class HubDrizzleAppRepository extends DrizzleCatalystRepository<
  typeof hubAppTable.$inferSelect,
  HubApp,
  HubCreateAppInput,
  HubUpdateAppByIdInput,
  HubUpdateAppsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = hubAppTable;
    this.queryKey = 'hubApp';
    this.aggregateName = 'HubApp';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
