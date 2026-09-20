/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
// 1 - export DTOs
export { PartnerCreatePartnerReplicaDto } from './dto/partner-create-partner-replica.dto.js';
export { PartnerPartnerReplicaDto } from './dto/partner-partner-replica.dto.js';
export { PartnerUpdatePartnerReplicaByIdDto } from './dto/partner-update-partner-replica-by-id.dto.js';
export { PartnerUpdatePartnerReplicasDto } from './dto/partner-update-partner-replicas.dto.js';

// 2 - export controllers
export {
  PartnerCreatePartnerReplicaController,
  PartnerDeletePartnerReplicaByIdController,
  PartnerDeletePartnerReplicasController,
  PartnerFindPartnerReplicaByIdController,
  PartnerFindPartnerReplicaController,
  PartnerGetPartnerReplicasController,
  PartnerPaginatePartnerReplicasController,
  PartnerUpdatePartnerReplicaByIdController,
  PartnerUpdatePartnerReplicasController,
  PartnerUpsertPartnerReplicaController,
};

// 3 - export resolvers
export {
  PartnerCreatePartnerReplicaResolver,
  PartnerDeletePartnerReplicaByIdResolver,
  PartnerDeletePartnerReplicasResolver,
  PartnerFindPartnerReplicaByIdResolver,
  PartnerFindPartnerReplicaResolver,
  PartnerGetPartnerReplicasResolver,
  PartnerPaginatePartnerReplicasResolver,
  PartnerUpdatePartnerReplicaByIdResolver,
  PartnerUpdatePartnerReplicasResolver,
  PartnerUpsertPartnerReplicaResolver,
};

// 4 - import controllers
import { PartnerCreatePartnerReplicaController } from './controllers/partner-create-partner-replica.controller.js';
import { PartnerDeletePartnerReplicaByIdController } from './controllers/partner-delete-partner-replica-by-id.controller.js';
import { PartnerDeletePartnerReplicasController } from './controllers/partner-delete-partner-replicas.controller.js';
import { PartnerFindPartnerReplicaByIdController } from './controllers/partner-find-partner-replica-by-id.controller.js';
import { PartnerFindPartnerReplicaController } from './controllers/partner-find-partner-replica.controller.js';
import { PartnerGetPartnerReplicasController } from './controllers/partner-get-partner-replicas.controller.js';
import { PartnerPaginatePartnerReplicasController } from './controllers/partner-paginate-partner-replicas.controller.js';
import { PartnerUpdatePartnerReplicaByIdController } from './controllers/partner-update-partner-replica-by-id.controller.js';
import { PartnerUpdatePartnerReplicasController } from './controllers/partner-update-partner-replicas.controller.js';
import { PartnerUpsertPartnerReplicaController } from './controllers/partner-upsert-partner-replica.controller.js';

// 5 - import resolvers
import { PartnerCreatePartnerReplicaResolver } from './resolvers/partner-create-partner-replica.resolver.js';
import { PartnerDeletePartnerReplicaByIdResolver } from './resolvers/partner-delete-partner-replica-by-id.resolver.js';
import { PartnerDeletePartnerReplicasResolver } from './resolvers/partner-delete-partner-replicas.resolver.js';
import { PartnerFindPartnerReplicaByIdResolver } from './resolvers/partner-find-partner-replica-by-id.resolver.js';
import { PartnerFindPartnerReplicaResolver } from './resolvers/partner-find-partner-replica.resolver.js';
import { PartnerGetPartnerReplicasResolver } from './resolvers/partner-get-partner-replicas.resolver.js';
import { PartnerPaginatePartnerReplicasResolver } from './resolvers/partner-paginate-partner-replicas.resolver.js';
import { PartnerUpdatePartnerReplicaByIdResolver } from './resolvers/partner-update-partner-replica-by-id.resolver.js';
import { PartnerUpdatePartnerReplicasResolver } from './resolvers/partner-update-partner-replicas.resolver.js';
import { PartnerUpsertPartnerReplicaResolver } from './resolvers/partner-upsert-partner-replica.resolver.js';

export const PartnerPartnerReplicaApiControllers = [
  PartnerCreatePartnerReplicaController,
  PartnerPaginatePartnerReplicasController,
  PartnerGetPartnerReplicasController,
  PartnerFindPartnerReplicaByIdController,
  PartnerFindPartnerReplicaController,
  PartnerUpdatePartnerReplicaByIdController,
  PartnerUpdatePartnerReplicasController,
  PartnerUpsertPartnerReplicaController,
  PartnerDeletePartnerReplicaByIdController,
  PartnerDeletePartnerReplicasController,
];

export const PartnerPartnerReplicaApiResolvers = [
  PartnerCreatePartnerReplicaResolver,
  PartnerPaginatePartnerReplicasResolver,
  PartnerGetPartnerReplicasResolver,
  PartnerFindPartnerReplicaByIdResolver,
  PartnerFindPartnerReplicaResolver,
  PartnerUpdatePartnerReplicaByIdResolver,
  PartnerUpdatePartnerReplicasResolver,
  PartnerUpsertPartnerReplicaResolver,
  PartnerDeletePartnerReplicaByIdResolver,
  PartnerDeletePartnerReplicasResolver,
];
