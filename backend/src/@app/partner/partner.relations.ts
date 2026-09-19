/**
 * @aurora-catalyst-generated
 * @source cliter/partner
 */
import { defineRelations } from 'drizzle-orm';

import { partnerPartnerReplicaTable } from '@app/partner/partner-replica/index.js';

export const partnerSchema = {
  partnerPartnerReplica: partnerPartnerReplicaTable,
};

export const partnerRelations = defineRelations(partnerSchema, (r) => ({
  partnerPartnerReplica: {},
}));
