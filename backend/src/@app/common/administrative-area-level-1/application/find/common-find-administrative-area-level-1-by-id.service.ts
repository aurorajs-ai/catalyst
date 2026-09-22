/**
 * @aurora-catalyst-generated
 * @source cliter/common/administrative-area-level-1.aurora.yaml
 */
import { CommonAdministrativeAreaLevel1 } from '@api/graphql.js';
import { CommonDrizzleAdministrativeAreaLevel1Repository } from '@app/common/administrative-area-level-1/infrastructure/drizzle/common-drizzle-administrative-area-level-1.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonFindAdministrativeAreaLevel1ByIdService {
  constructor(private readonly repository: CommonDrizzleAdministrativeAreaLevel1Repository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonAdministrativeAreaLevel1> {
    const administrativeAreaLevel1 = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return administrativeAreaLevel1;
  }
}
