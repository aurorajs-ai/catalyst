import {
  PartnerDrizzlePartnerReplicaRepository,
  PartnerPartnerReplicaHandlers,
  PartnerPartnerReplicaServices,
} from './partner-replica/index.js';

/**
 * @aurora-catalyst-generated
 * @source cliter/partner
 */
export const PartnerHandlers = [...PartnerPartnerReplicaHandlers];
export const PartnerServices = [...PartnerPartnerReplicaServices];
export const PartnerRepositories = [PartnerDrizzlePartnerReplicaRepository];
