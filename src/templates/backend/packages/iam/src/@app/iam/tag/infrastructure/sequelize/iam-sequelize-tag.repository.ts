/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { IamCreateTagInput, IamTag, IamUpdateTagByIdInput, IamUpdateTagsInput } from '@api/graphql';
import { IamTagModel } from '@app/iam/tag';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class IamSequelizeTagRepository extends SequelizeCatalystRepository<
  IamTagModel,
  IamTag,
  IamCreateTagInput,
  IamUpdateTagByIdInput,
  IamUpdateTagsInput
> {
  constructor(
    @InjectModel(IamTagModel)
    public readonly repository: typeof IamTagModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }
}
