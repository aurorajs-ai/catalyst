/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
 */
import { CommonDrizzleAdministrativeAreaLevel3Repository } from '@app/common/administrative-area-level-3/infrastructure/drizzle/common-drizzle-administrative-area-level-3.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class CommonDeleteAdministrativeAreaLevel3ByIdService {
  constructor(private readonly repository: CommonDrizzleAdministrativeAreaLevel3Repository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const administrativeAreaLevel3 = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!administrativeAreaLevel3)
      throw new NotFoundException('CommonAdministrativeAreaLevel3 not found');

    await this.repository.deleteById(id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
