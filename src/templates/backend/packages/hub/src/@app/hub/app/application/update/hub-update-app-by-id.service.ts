/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import { HubSequelizeAppRepository } from '@app/hub/app';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HubUpdateAppByIdService {
  constructor(private readonly repository: HubSequelizeAppRepository) {}

  async main(payload: any, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    // update by id
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
