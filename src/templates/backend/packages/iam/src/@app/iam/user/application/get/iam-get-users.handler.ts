/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
import { IamUser } from '@api/graphql';
import { IamGetUsersService } from '@app/iam/user';
import { IamUserFieldSchema } from '@app/iam/user/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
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
