/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamDrizzleAccountRepository } from '@app/iam/account/infrastructure/drizzle/iam-drizzle-account.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { IamCreateAccountPayload } from '../iam-account.payload-types.js';

@Injectable()
export class IamCreateAccountService {
  constructor(private readonly repository: IamDrizzleAccountRepository) {}

  async main(payload: IamCreateAccountPayload, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
