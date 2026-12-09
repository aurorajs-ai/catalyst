/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
 */
import { CommonCreateAdministrativeAreaLevel3Input } from '@api/graphql.js';
import { CommonDrizzleAdministrativeAreaLevel3Repository } from '@app/common/administrative-area-level-3/infrastructure/drizzle/common-drizzle-administrative-area-level-3.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonCreateAdministrativeAreasLevel3Service {
  constructor(private readonly repository: CommonDrizzleAdministrativeAreaLevel3Repository) {}

  async main(
    payload: CommonCreateAdministrativeAreaLevel3Input[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
