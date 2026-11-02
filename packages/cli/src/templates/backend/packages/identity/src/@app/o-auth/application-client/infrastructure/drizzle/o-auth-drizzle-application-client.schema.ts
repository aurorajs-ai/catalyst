/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

export const oAuthApplicationClientTable = pgTable(
  'o_auth_application_client',
  {
    applicationId: uuid('application_id').notNull(),
    clientId: uuid('client_id').notNull(),
  },
  (table) => [primaryKey({ columns: [table.applicationId, table.clientId] })],
);
