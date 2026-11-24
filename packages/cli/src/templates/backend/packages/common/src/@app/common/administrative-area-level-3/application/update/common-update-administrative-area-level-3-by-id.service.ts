/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
 */
import { CommonUpdateAdministrativeAreaLevel3ByIdInput } from '@api/graphql.js';
import { CommonDrizzleAdministrativeAreaLevel3Repository } from '@app/common/administrative-area-level-3/infrastructure/drizzle/common-drizzle-administrative-area-level-3.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonUpdateAdministrativeAreaLevel3ByIdService {
  constructor(private readonly repository: CommonDrizzleAdministrativeAreaLevel3Repository) {}

  async main(
    payload: CommonUpdateAdministrativeAreaLevel3ByIdInput,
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
