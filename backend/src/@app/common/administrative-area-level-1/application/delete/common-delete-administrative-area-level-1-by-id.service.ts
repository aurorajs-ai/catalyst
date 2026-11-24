/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-1.module.yaml
 */
import { CommonDrizzleAdministrativeAreaLevel1Repository } from '@app/common/administrative-area-level-1/infrastructure/drizzle/common-drizzle-administrative-area-level-1.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonDeleteAdministrativeAreaLevel1ByIdService {
  constructor(private readonly repository: CommonDrizzleAdministrativeAreaLevel1Repository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const administrativeAreaLevel1 = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(administrativeAreaLevel1.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
