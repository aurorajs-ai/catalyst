/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubCreateAppAccountInput } from '@api/graphql';
import { HubSequelizeAppAccountRepository } from '@app/hub/app-account';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HubCreateAppsAccountsService {
  constructor(private readonly repository: HubSequelizeAppAccountRepository) {}

  async main(payload: HubCreateAppAccountInput[], handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
