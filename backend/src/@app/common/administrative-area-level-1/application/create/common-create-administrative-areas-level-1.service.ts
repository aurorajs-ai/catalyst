/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-1.module.yaml
 */
import { CommonCreateAdministrativeAreaLevel1Input } from '@api/graphql.js';
import { CommonDrizzleAdministrativeAreaLevel1Repository } from '@app/common/administrative-area-level-1/infrastructure/drizzle/common-drizzle-administrative-area-level-1.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonCreateAdministrativeAreasLevel1Service {
  constructor(private readonly repository: CommonDrizzleAdministrativeAreaLevel1Repository) {}

  async main(
    payload: CommonCreateAdministrativeAreaLevel1Input[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
