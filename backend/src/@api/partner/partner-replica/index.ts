/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
// 1 - export DTOs
export { PartnerCreatePartnerReplicaDto } from './dto/partner-create-partner-replica.dto';
export { PartnerPartnerReplicaDto } from './dto/partner-partner-replica.dto';
export { PartnerUpdatePartnerReplicaByIdDto } from './dto/partner-update-partner-replica-by-id.dto';
export { PartnerUpdatePartnerReplicasDto } from './dto/partner-update-partner-replicas.dto';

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
import { PartnerCreatePartnerReplicaController } from './controllers/partner-create-partner-replica.controller';
import { PartnerDeletePartnerReplicaByIdController } from './controllers/partner-delete-partner-replica-by-id.controller';
import { PartnerDeletePartnerReplicasController } from './controllers/partner-delete-partner-replicas.controller';
import { PartnerFindPartnerReplicaByIdController } from './controllers/partner-find-partner-replica-by-id.controller';
import { PartnerFindPartnerReplicaController } from './controllers/partner-find-partner-replica.controller';
import { PartnerGetPartnerReplicasController } from './controllers/partner-get-partner-replicas.controller';
import { PartnerPaginatePartnerReplicasController } from './controllers/partner-paginate-partner-replicas.controller';
import { PartnerUpdatePartnerReplicaByIdController } from './controllers/partner-update-partner-replica-by-id.controller';
import { PartnerUpdatePartnerReplicasController } from './controllers/partner-update-partner-replicas.controller';
import { PartnerUpsertPartnerReplicaController } from './controllers/partner-upsert-partner-replica.controller';

// 5 - import resolvers
import { PartnerCreatePartnerReplicaResolver } from './resolvers/partner-create-partner-replica.resolver';
import { PartnerDeletePartnerReplicaByIdResolver } from './resolvers/partner-delete-partner-replica-by-id.resolver';
import { PartnerDeletePartnerReplicasResolver } from './resolvers/partner-delete-partner-replicas.resolver';
import { PartnerFindPartnerReplicaByIdResolver } from './resolvers/partner-find-partner-replica-by-id.resolver';
import { PartnerFindPartnerReplicaResolver } from './resolvers/partner-find-partner-replica.resolver';
import { PartnerGetPartnerReplicasResolver } from './resolvers/partner-get-partner-replicas.resolver';
import { PartnerPaginatePartnerReplicasResolver } from './resolvers/partner-paginate-partner-replicas.resolver';
import { PartnerUpdatePartnerReplicaByIdResolver } from './resolvers/partner-update-partner-replica-by-id.resolver';
import { PartnerUpdatePartnerReplicasResolver } from './resolvers/partner-update-partner-replicas.resolver';
import { PartnerUpsertPartnerReplicaResolver } from './resolvers/partner-upsert-partner-replica.resolver';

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
