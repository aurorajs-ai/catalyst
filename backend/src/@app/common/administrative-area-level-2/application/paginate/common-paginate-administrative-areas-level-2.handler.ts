/**
 * @aurora-catalyst-generated
 * @source cliter/common/administrative-area-level-2.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { CommonPaginateAdministrativeAreasLevel2Service } from '@app/common/administrative-area-level-2/application/paginate/common-paginate-administrative-areas-level-2.service.js';
import { CommonAdministrativeAreaLevel2FieldSchema } from '@app/common/administrative-area-level-2/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonPaginateAdministrativeAreasLevel2Handler {
  constructor(private readonly paginateService: CommonPaginateAdministrativeAreasLevel2Service) {}

  @Format(CommonAdministrativeAreaLevel2FieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
