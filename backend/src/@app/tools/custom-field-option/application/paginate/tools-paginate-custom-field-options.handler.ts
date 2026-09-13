/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { ToolsPaginateCustomFieldOptionsService } from '@app/tools/custom-field-option/application/paginate/tools-paginate-custom-field-options.service';
import { ToolsCustomFieldOptionFieldSchema } from '@app/tools/custom-field-option/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateCustomFieldOptionsHandler {
  constructor(private readonly paginateService: ToolsPaginateCustomFieldOptionsService) {}

  @Format(ToolsCustomFieldOptionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
