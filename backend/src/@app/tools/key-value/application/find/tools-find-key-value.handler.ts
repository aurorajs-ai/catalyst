/**
 * @aurora-catalyst-generated
 * @source cliter/tools/key-value.aurora.yaml
 */
import { ToolsKeyValue } from '@api/graphql';
import { ToolsFindKeyValueService } from '@app/tools/key-value/application/find/tools-find-key-value.service';
import { ToolsKeyValueFieldSchema } from '@app/tools/key-value/domain';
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
    const keyValue = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!keyValue) {
      throw new NotFoundException(`ToolsKeyValue not found`);
    }

    return keyValue;
  }
}
