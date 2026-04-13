/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application.aurora.yaml
 */
import { OAuthApplication } from '@api/graphql';
import { OAuthApplicationModel } from '@app/o-auth/application';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { LiteralObject } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class OAuthSequelizeApplicationRepository extends SequelizeCatalystRepository<
  OAuthApplicationModel,
  OAuthApplication
> {
  constructor(
    @InjectModel(OAuthApplicationModel)
    public readonly repository: typeof OAuthApplicationModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }

  // hook called after create aggregate
  async createdAggregateHook(
    aggregate: OAuthApplication,
    model: OAuthApplicationModel,
    createOptions: LiteralObject,
  ): Promise<void> {
    // add many to many relation
    if (aggregate?.clientIds.length > 0) {
      try {
        await model.$add('clients', aggregate.clientIds.value, createOptions);
      } catch (error) {
        console.error('[Error] OAuthSequelizeApplicationRepository:', error);
      }
    }
  }

  // hook called after create aggregate
  async updatedByIdAggregateHook(
    aggregate: OAuthApplication,
    model: OAuthApplicationModel,
    updateByIdOptions: LiteralObject,
  ): Promise<void> {
    // set many to many relation
    if (aggregate?.clientIds.isArray()) {
      try {
        await model.$set('clients', aggregate.clientIds.value, updateByIdOptions);
      } catch (error) {
        console.error('[Error] OAuthSequelizeApplicationRepository:', error);
      }
    }
  }
}
