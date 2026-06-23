import {
  PartnerPartnerReplicaHandlers,
  PartnerPartnerReplicaModel,
  PartnerPartnerReplicaServices,
  PartnerSequelizePartnerReplicaRepository,
} from './partner-replica';

/**
 * @aurora-catalyst-generated
 * @source cliter/partner
 */
export const PartnerHandlers = [...PartnerPartnerReplicaHandlers];
export const PartnerServices = [...PartnerPartnerReplicaServices];
export const PartnerModels = [PartnerPartnerReplicaModel];
export const PartnerRepositories = [PartnerSequelizePartnerReplicaRepository];
