/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
import { ToolsKeyValue } from '@api/graphql.js';
import { ToolsFindKeyValueService } from '@app/tools/key-value/application/find/tools-find-key-value.service.js';
import { ToolsKeyValueFieldSchema } from '@app/tools/key-value/domain/index.js';
import {
  toolsKeyValueAssertNoSecretAggregation,
  toolsKeyValueMaskSecret,
} from '@app/tools/key-value/shared/functions/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindKeyValueHandler {
  constructor(private readonly findService: ToolsFindKeyValueService) {}

  @Format(ToolsKeyValueFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsKeyValue> {
    // #region customizations
    toolsKeyValueAssertNoSecretAggregation(queryStatement, constraint);
    // #endregion customizations

    const keyValue = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!keyValue) {
      throw new NotFoundException(`ToolsKeyValue not found`);
    }

    // The API never returns a SECRET value.
    return toolsKeyValueMaskSecret(keyValue);
  }
}
