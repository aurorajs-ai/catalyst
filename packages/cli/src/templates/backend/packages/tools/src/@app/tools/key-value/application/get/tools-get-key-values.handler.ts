/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
import { ToolsKeyValue } from '@api/graphql.js';
import { ToolsGetKeyValuesService } from '@app/tools/key-value/application/get/tools-get-key-values.service.js';
import { ToolsKeyValueFieldSchema } from '@app/tools/key-value/domain/index.js';
import {
  toolsKeyValueAssertNoSecretAggregation,
  toolsKeyValueMaskSecrets,
} from '@app/tools/key-value/shared/functions/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetKeyValuesHandler {
  constructor(private readonly getService: ToolsGetKeyValuesService) {}

  @Format(ToolsKeyValueFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsKeyValue[]> {
    // #region customizations
    toolsKeyValueAssertNoSecretAggregation(queryStatement, constraint);
    // #endregion customizations

    // The API never returns a SECRET value.
    return toolsKeyValueMaskSecrets(
      await this.getService.main(queryStatement, constraint, handlerMeta),
    );
  }
}
