/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
 */
import { CommonDrizzleAdministrativeAreaLevel2Repository } from '@app/common/administrative-area-level-2/infrastructure/drizzle/common-drizzle-administrative-area-level-2.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonDeleteAdministrativeAreaLevel2ByIdService {
  constructor(private readonly repository: CommonDrizzleAdministrativeAreaLevel2Repository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const administrativeAreaLevel2 = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(administrativeAreaLevel2.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
