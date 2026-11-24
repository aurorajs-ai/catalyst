/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
import { ToolsKeyValue } from '@api/graphql.js';
import { ToolsFindKeyValueByIdService } from '@app/tools/key-value/application/find/tools-find-key-value-by-id.service.js';
import { ToolsKeyValueFieldSchema } from '@app/tools/key-value/domain/index.js';
import {
  toolsKeyValueAssertNoSecretAggregation,
  toolsKeyValueMaskSecret,
} from '@app/tools/key-value/shared/functions/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindKeyValueByIdHandler {
  constructor(private readonly findByIdService: ToolsFindKeyValueByIdService) {}

  @Format(ToolsKeyValueFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsKeyValue> {
    // #region customizations
    toolsKeyValueAssertNoSecretAggregation(undefined, constraint);
    // #endregion customizations

    const keyValue = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!keyValue) {
      throw new NotFoundException(`ToolsKeyValue with id: ${id}, not found`);
    }

    // The API never returns a SECRET value.
    return toolsKeyValueMaskSecret(keyValue);
  }
}
