/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration
 */
import { defineRelations } from 'drizzle-orm';

import { sapIntegrationSapEventLogTable } from '@app/sap-integration/sap-event-log';
import { sapIntegrationSapSyncErrorTable } from '@app/sap-integration/sap-sync-error';
import { sapIntegrationSapSyncStateTable } from '@app/sap-integration/sap-sync-state';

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
