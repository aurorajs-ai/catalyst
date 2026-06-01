/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/authorization-code.aurora.yaml
 */
import { OAuthAuthorizationCode } from '@api/graphql';
import { OAuthAuthorizationCodeModel } from '@app/o-auth/authorization-code';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class OAuthSequelizeAuthorizationCodeRepository extends SequelizeCatalystRepository<
  OAuthAuthorizationCodeModel,
  OAuthAuthorizationCode
> {
  constructor(
    @InjectModel(OAuthAuthorizationCodeModel)
    public readonly repository: typeof OAuthAuthorizationCodeModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }
}
