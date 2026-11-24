/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
 */
import { CommonDrizzleAdministrativeAreaLevel3Repository } from '@app/common/administrative-area-level-3/infrastructure/drizzle/common-drizzle-administrative-area-level-3.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonDeleteAdministrativeAreaLevel3ByIdService {
  constructor(private readonly repository: CommonDrizzleAdministrativeAreaLevel3Repository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const administrativeAreaLevel3 = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(administrativeAreaLevel3.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
