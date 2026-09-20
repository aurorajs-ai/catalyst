/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
import { IamUser } from '@api/graphql.js';
import { IamGetUsersService } from '@app/iam/user/application/get/iam-get-users.service.js';
import { IamUserFieldSchema } from '@app/iam/user/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamGetUsersHandler {
  constructor(private readonly getService: IamGetUsersService) {}

  @Format(IamUserFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamUser[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
