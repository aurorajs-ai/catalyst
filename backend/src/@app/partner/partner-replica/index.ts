/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { PartnerPartnerReplicaModel } from './infrastructure/sequelize/partner-sequelize-partner-replica.model';
export { PartnerSequelizePartnerReplicaRepository } from './infrastructure/sequelize/partner-sequelize-partner-replica.repository';

// 3 - export services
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

// 4 - export handlers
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

// 5 - import services
import { PartnerCreatePartnerReplicaService } from './application/create/partner-create-partner-replica.service';
import { PartnerDeletePartnerReplicaByIdService } from './application/delete/partner-delete-partner-replica-by-id.service';
import { PartnerDeletePartnerReplicasService } from './application/delete/partner-delete-partner-replicas.service';
import { PartnerFindPartnerReplicaByIdService } from './application/find/partner-find-partner-replica-by-id.service';
import { PartnerFindPartnerReplicaService } from './application/find/partner-find-partner-replica.service';
import { PartnerGetPartnerReplicasService } from './application/get/partner-get-partner-replicas.service';
import { PartnerPaginatePartnerReplicasService } from './application/paginate/partner-paginate-partner-replicas.service';
import { PartnerUpdatePartnerReplicaByIdService } from './application/update/partner-update-partner-replica-by-id.service';
import { PartnerUpdatePartnerReplicasService } from './application/update/partner-update-partner-replicas.service';
import { PartnerUpsertPartnerReplicaService } from './application/upsert/partner-upsert-partner-replica.service';

// 6 - import handlers
import { PartnerCreatePartnerReplicaHandler } from './application/create/partner-create-partner-replica.handler';
import { PartnerDeletePartnerReplicaByIdHandler } from './application/delete/partner-delete-partner-replica-by-id.handler';
import { PartnerDeletePartnerReplicasHandler } from './application/delete/partner-delete-partner-replicas.handler';
import { PartnerFindPartnerReplicaByIdHandler } from './application/find/partner-find-partner-replica-by-id.handler';
import { PartnerFindPartnerReplicaHandler } from './application/find/partner-find-partner-replica.handler';
import { PartnerGetPartnerReplicasHandler } from './application/get/partner-get-partner-replicas.handler';
import { PartnerPaginatePartnerReplicasHandler } from './application/paginate/partner-paginate-partner-replicas.handler';
import { PartnerUpdatePartnerReplicaByIdHandler } from './application/update/partner-update-partner-replica-by-id.handler';
import { PartnerUpdatePartnerReplicasHandler } from './application/update/partner-update-partner-replicas.handler';
import { PartnerUpsertPartnerReplicaHandler } from './application/upsert/partner-upsert-partner-replica.handler';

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
