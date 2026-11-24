/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration
 */
import { defineRelations } from 'drizzle-orm';

import { sapIntegrationSapEventLogTable } from '@app/sap-integration/sap-event-log/index.js';
import { sapIntegrationSapPullRecordTable } from '@app/sap-integration/sap-pull-record/index.js';
import { sapIntegrationSapPullSourceTable } from '@app/sap-integration/sap-pull-source/index.js';
import { sapIntegrationSapSyncErrorTable } from '@app/sap-integration/sap-sync-error/index.js';
import { sapIntegrationSapSyncStateTable } from '@app/sap-integration/sap-sync-state/index.js';

export const sapIntegrationSchema = {
  sapIntegrationSapEventLog: sapIntegrationSapEventLogTable,
  sapIntegrationSapSyncError: sapIntegrationSapSyncErrorTable,
  sapIntegrationSapSyncState: sapIntegrationSapSyncStateTable,
  sapIntegrationSapPullSource: sapIntegrationSapPullSourceTable,
  sapIntegrationSapPullRecord: sapIntegrationSapPullRecordTable,
};

export const sapIntegrationRelations = defineRelations(sapIntegrationSchema, () => ({
  sapIntegrationSapEventLog: {},
  sapIntegrationSapSyncError: {},
  sapIntegrationSapSyncState: {},
  sapIntegrationSapPullSource: {},
  sapIntegrationSapPullRecord: {},
}));
