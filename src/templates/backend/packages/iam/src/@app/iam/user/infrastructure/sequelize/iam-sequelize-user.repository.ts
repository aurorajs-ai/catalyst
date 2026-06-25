/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
import {
  IamCreateUserInput,
  IamUpdateUserByIdInput,
  IamUpdateUsersInput,
  IamUser,
} from '@api/graphql';
import { IamUserModel } from '@app/iam/user';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class IamSequelizeUserRepository extends SequelizeCatalystRepository<
  IamUserModel,
  IamUser,
  IamCreateUserInput,
  IamUpdateUserByIdInput,
  IamUpdateUsersInput
> {
  constructor(
    @InjectModel(IamUserModel)
    public readonly repository: typeof IamUserModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }
}
