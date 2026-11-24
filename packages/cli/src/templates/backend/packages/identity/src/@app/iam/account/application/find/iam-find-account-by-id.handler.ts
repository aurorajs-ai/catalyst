/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamFindAccountByIdService } from '@app/iam/account/application/find/iam-find-account-by-id.service.js';
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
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
