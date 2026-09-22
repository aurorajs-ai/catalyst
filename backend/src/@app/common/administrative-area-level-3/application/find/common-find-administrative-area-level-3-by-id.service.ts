/**
 * @aurora-catalyst-generated
 * @source cliter/common/administrative-area-level-3.aurora.yaml
 */
import { CommonAdministrativeAreaLevel3 } from '@api/graphql.js';
import { CommonDrizzleAdministrativeAreaLevel3Repository } from '@app/common/administrative-area-level-3/infrastructure/drizzle/common-drizzle-administrative-area-level-3.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonFindAdministrativeAreaLevel3ByIdService {
  constructor(private readonly repository: CommonDrizzleAdministrativeAreaLevel3Repository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonAdministrativeAreaLevel3> {
    const administrativeAreaLevel3 = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return administrativeAreaLevel3;
  }
}
