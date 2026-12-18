/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing
 */
import { auditingDataChangeTable } from '@app/auditing/data-change/index.js';
import { auditingHttpCommunicationTable } from '@app/auditing/http-communication/index.js';
import { defineRelations } from 'drizzle-orm';

export const auditingSchema = {
  auditingDataChange: auditingDataChangeTable,
  auditingHttpCommunication: auditingHttpCommunicationTable,
};

export const auditingRelations = defineRelations(auditingSchema, () => ({
  auditingDataChange: {},
  auditingHttpCommunication: {},
}));
