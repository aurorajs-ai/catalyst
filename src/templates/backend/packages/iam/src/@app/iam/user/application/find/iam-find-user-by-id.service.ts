/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
import { IamUser } from '@api/graphql';
import { IamSequelizeUserRepository } from '@app/iam/user';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamFindUserByIdService {
  constructor(private readonly repository: IamSequelizeUserRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<IamUser> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
