/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import { HubSequelizeAppRepository } from '@app/hub/app';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HubDeleteAppByIdService {
  constructor(private readonly repository: HubSequelizeAppRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const app = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(app.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
