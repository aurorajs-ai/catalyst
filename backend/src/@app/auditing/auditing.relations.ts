/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing
 */
import { auditingDataChangeTable } from '@app/auditing/data-change/index.js';
import { defineRelations } from 'drizzle-orm';

export const auditingSchema = {
  auditingDataChange: auditingDataChangeTable,
};

export const auditingRelations = defineRelations(auditingSchema, () => ({
  auditingDataChange: {},
}));
