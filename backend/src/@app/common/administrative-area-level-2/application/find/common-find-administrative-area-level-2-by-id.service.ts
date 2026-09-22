/**
 * @aurora-catalyst-generated
 * @source cliter/common/administrative-area-level-2.aurora.yaml
 */
import { CommonAdministrativeAreaLevel2 } from '@api/graphql.js';
import { CommonDrizzleAdministrativeAreaLevel2Repository } from '@app/common/administrative-area-level-2/infrastructure/drizzle/common-drizzle-administrative-area-level-2.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonFindAdministrativeAreaLevel2ByIdService {
  constructor(private readonly repository: CommonDrizzleAdministrativeAreaLevel2Repository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonAdministrativeAreaLevel2> {
    const administrativeAreaLevel2 = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return administrativeAreaLevel2;
  }
}
