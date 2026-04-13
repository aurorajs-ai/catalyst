/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamAccount } from '@api/graphql';
import { IamFindAccountByIdService } from '@app/iam/account';
import { IamAccountFieldSchema } from '@app/iam/account/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class IamFindAccountByIdHandler {
  constructor(private readonly findByIdService: IamFindAccountByIdService) {}

  @Format(IamAccountFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamAccount> {
    const account = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!account) {
      throw new NotFoundException(`IamAccount with id: ${id}, not found`);
    }

    return account;
  }
}
