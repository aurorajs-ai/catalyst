/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 */
import { HubUpdateAppByIdInput } from '@api/graphql.js';
import { HubDrizzleAppRepository } from '@app/hub/app/infrastructure/drizzle/hub-drizzle-app.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HubUpdateAppByIdService {
  constructor(private readonly repository: HubDrizzleAppRepository) {}

  async main(
    payload: HubUpdateAppByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
