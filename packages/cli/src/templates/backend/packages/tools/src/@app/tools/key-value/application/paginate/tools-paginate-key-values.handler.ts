/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateKeyValuesService } from '@app/tools/key-value/application/paginate/tools-paginate-key-values.service.js';
import { ToolsKeyValueFieldSchema } from '@app/tools/key-value/domain/index.js';
import {
  toolsKeyValueAssertNoSecretAggregation,
  toolsKeyValueMaskSecretPagination,
} from '@app/tools/key-value/shared/functions/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateKeyValuesHandler {
  constructor(private readonly paginateService: ToolsPaginateKeyValuesService) {}

  @Format(ToolsKeyValueFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    // #region customizations
    toolsKeyValueAssertNoSecretAggregation(queryStatement, constraint);
    // #endregion customizations

    // The API never returns a SECRET value.
    return toolsKeyValueMaskSecretPagination(
      await this.paginateService.main(queryStatement, constraint, handlerMeta),
    );
  }
}
