/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration
 */
import { defineRelations } from 'drizzle-orm';

import { sapIntegrationSapEventLogTable } from '@app/sap-integration/sap-event-log/index.js';
import { sapIntegrationSapSyncErrorTable } from '@app/sap-integration/sap-sync-error/index.js';
import { sapIntegrationSapSyncStateTable } from '@app/sap-integration/sap-sync-state/index.js';

export const sapIntegrationSchema = {
  sapIntegrationSapEventLog: sapIntegrationSapEventLogTable,
  sapIntegrationSapSyncError: sapIntegrationSapSyncErrorTable,
  sapIntegrationSapSyncState: sapIntegrationSapSyncStateTable,
};

export const sapIntegrationRelations = defineRelations(sapIntegrationSchema, (r) => ({
  sapIntegrationSapEventLog: {},
  sapIntegrationSapSyncError: {},
  sapIntegrationSapSyncState: {},
}));
