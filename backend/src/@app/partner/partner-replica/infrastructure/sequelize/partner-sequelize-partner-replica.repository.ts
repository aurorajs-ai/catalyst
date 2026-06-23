/**
 * @aurora-catalyst-generated
 * @source cliter/partner/partner-replica.aurora.yaml
 */
import {
  PartnerCreatePartnerReplicaInput,
  PartnerPartnerReplica,
  PartnerUpdatePartnerReplicaByIdInput,
  PartnerUpdatePartnerReplicasInput,
} from '@api/graphql';
import { PartnerPartnerReplicaModel } from '@app/partner/partner-replica';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class PartnerSequelizePartnerReplicaRepository extends SequelizeCatalystRepository<
  PartnerPartnerReplicaModel,
  PartnerPartnerReplica,
  PartnerCreatePartnerReplicaInput,
  PartnerUpdatePartnerReplicaByIdInput,
  PartnerUpdatePartnerReplicasInput
> {
  constructor(
    @InjectModel(PartnerPartnerReplicaModel)
    public readonly repository: typeof PartnerPartnerReplicaModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }
}
