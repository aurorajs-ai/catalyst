/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
import {
  OAuthApplicationClient,
  OAuthCreateApplicationClientInput,
  OAuthUpdateApplicationClientByIdInput,
  OAuthUpdateApplicationsClientsInput,
} from '@api/graphql';
import { OAuthApplicationClientModel } from '@app/o-auth/application-client';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class OAuthSequelizeApplicationClientRepository extends SequelizeCatalystRepository<
  OAuthApplicationClientModel,
  OAuthApplicationClient,
  OAuthCreateApplicationClientInput,
  OAuthUpdateApplicationClientByIdInput,
  OAuthUpdateApplicationsClientsInput
> {
  constructor(
    @InjectModel(OAuthApplicationClientModel)
    public readonly repository: typeof OAuthApplicationClientModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }
}
