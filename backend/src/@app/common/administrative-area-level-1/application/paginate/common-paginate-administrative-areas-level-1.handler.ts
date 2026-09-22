/**
 * @aurora-catalyst-generated
 * @source cliter/common/administrative-area-level-1.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { CommonPaginateAdministrativeAreasLevel1Service } from '@app/common/administrative-area-level-1/application/paginate/common-paginate-administrative-areas-level-1.service.js';
import { CommonAdministrativeAreaLevel1FieldSchema } from '@app/common/administrative-area-level-1/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CommonPaginateAdministrativeAreasLevel1Handler {
  constructor(private readonly paginateService: CommonPaginateAdministrativeAreasLevel1Service) {}

  @Format(CommonAdministrativeAreaLevel1FieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
