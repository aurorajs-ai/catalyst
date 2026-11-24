/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
 */
import { CommonCreateAdministrativeAreaLevel2Input } from '@api/graphql.js';
import { CommonDrizzleAdministrativeAreaLevel2Repository } from '@app/common/administrative-area-level-2/infrastructure/drizzle/common-drizzle-administrative-area-level-2.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonCreateAdministrativeAreasLevel2Service {
  constructor(private readonly repository: CommonDrizzleAdministrativeAreaLevel2Repository) {}

  async main(
    payload: CommonCreateAdministrativeAreaLevel2Input[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
