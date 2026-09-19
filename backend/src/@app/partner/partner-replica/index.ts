/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { PartnerDrizzlePartnerReplicaRepository } from './infrastructure/drizzle/partner-drizzle-partner-replica.repository.js';
export { partnerPartnerReplicaTable } from './infrastructure/drizzle/partner-drizzle-partner-replica.schema.js';

// 3 - import services
import { PartnerCreatePartnerReplicaService } from './application/create/partner-create-partner-replica.service.js';
import { PartnerDeletePartnerReplicaByIdService } from './application/delete/partner-delete-partner-replica-by-id.service.js';
import { PartnerDeletePartnerReplicasService } from './application/delete/partner-delete-partner-replicas.service.js';
import { PartnerFindPartnerReplicaByIdService } from './application/find/partner-find-partner-replica-by-id.service.js';
import { PartnerFindPartnerReplicaService } from './application/find/partner-find-partner-replica.service.js';
import { PartnerGetPartnerReplicasService } from './application/get/partner-get-partner-replicas.service.js';
import { PartnerPaginatePartnerReplicasService } from './application/paginate/partner-paginate-partner-replicas.service.js';
import { PartnerUpdatePartnerReplicaByIdService } from './application/update/partner-update-partner-replica-by-id.service.js';
import { PartnerUpdatePartnerReplicasService } from './application/update/partner-update-partner-replicas.service.js';
import { PartnerUpsertPartnerReplicaService } from './application/upsert/partner-upsert-partner-replica.service.js';

// 4 - import handlers
import { PartnerCreatePartnerReplicaHandler } from './application/create/partner-create-partner-replica.handler.js';
import { PartnerDeletePartnerReplicaByIdHandler } from './application/delete/partner-delete-partner-replica-by-id.handler.js';
import { PartnerDeletePartnerReplicasHandler } from './application/delete/partner-delete-partner-replicas.handler.js';
import { PartnerFindPartnerReplicaByIdHandler } from './application/find/partner-find-partner-replica-by-id.handler.js';
import { PartnerFindPartnerReplicaHandler } from './application/find/partner-find-partner-replica.handler.js';
import { PartnerGetPartnerReplicasHandler } from './application/get/partner-get-partner-replicas.handler.js';
import { PartnerPaginatePartnerReplicasHandler } from './application/paginate/partner-paginate-partner-replicas.handler.js';
import { PartnerUpdatePartnerReplicaByIdHandler } from './application/update/partner-update-partner-replica-by-id.handler.js';
import { PartnerUpdatePartnerReplicasHandler } from './application/update/partner-update-partner-replicas.handler.js';
import { PartnerUpsertPartnerReplicaHandler } from './application/upsert/partner-upsert-partner-replica.handler.js';

export const PartnerPartnerReplicaHandlers = [
  PartnerCreatePartnerReplicaHandler,
  PartnerPaginatePartnerReplicasHandler,
  PartnerGetPartnerReplicasHandler,
  PartnerFindPartnerReplicaByIdHandler,
  PartnerFindPartnerReplicaHandler,
  PartnerUpdatePartnerReplicaByIdHandler,
  PartnerUpdatePartnerReplicasHandler,
  PartnerUpsertPartnerReplicaHandler,
  PartnerDeletePartnerReplicaByIdHandler,
  PartnerDeletePartnerReplicasHandler,
];

export const PartnerPartnerReplicaServices = [
  PartnerCreatePartnerReplicaService,
  PartnerPaginatePartnerReplicasService,
  PartnerGetPartnerReplicasService,
  PartnerFindPartnerReplicaService,
  PartnerFindPartnerReplicaByIdService,
  PartnerUpdatePartnerReplicaByIdService,
  PartnerUpdatePartnerReplicasService,
  PartnerUpsertPartnerReplicaService,
  PartnerDeletePartnerReplicaByIdService,
  PartnerDeletePartnerReplicasService,
];
// 5 - export services
export {
  PartnerCreatePartnerReplicaService,
  PartnerDeletePartnerReplicaByIdService,
  PartnerDeletePartnerReplicasService,
  PartnerFindPartnerReplicaByIdService,
  PartnerFindPartnerReplicaService,
  PartnerGetPartnerReplicasService,
  PartnerPaginatePartnerReplicasService,
  PartnerUpdatePartnerReplicaByIdService,
  PartnerUpdatePartnerReplicasService,
  PartnerUpsertPartnerReplicaService,
};

// 6 - export handlers
export {
  PartnerCreatePartnerReplicaHandler,
  PartnerDeletePartnerReplicaByIdHandler,
  PartnerDeletePartnerReplicasHandler,
  PartnerFindPartnerReplicaByIdHandler,
  PartnerFindPartnerReplicaHandler,
  PartnerGetPartnerReplicasHandler,
  PartnerPaginatePartnerReplicasHandler,
  PartnerUpdatePartnerReplicaByIdHandler,
  PartnerUpdatePartnerReplicasHandler,
  PartnerUpsertPartnerReplicaHandler,
};

