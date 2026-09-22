/**
 * @aurora-catalyst-generated
 * @source cliter/common/administrative-area-level-2.aurora.yaml
 */
import { CommonAdministrativeAreaLevel2 } from '@api/graphql.js';
import { CommonDrizzleAdministrativeAreaLevel2Repository } from '@app/common/administrative-area-level-2/infrastructure/drizzle/common-drizzle-administrative-area-level-2.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonPaginateAdministrativeAreasLevel2Service {
  constructor(private readonly repository: CommonDrizzleAdministrativeAreaLevel2Repository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<CommonAdministrativeAreaLevel2>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
