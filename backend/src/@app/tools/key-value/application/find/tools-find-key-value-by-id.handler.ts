/**
 * @aurora-catalyst-generated
 * @source cliter/tools/key-value.aurora.yaml
 */
import { ToolsKeyValue } from '@api/graphql';
import { ToolsFindKeyValueByIdService } from '@app/tools/key-value';
import { ToolsKeyValueFieldSchema } from '@app/tools/key-value/domain';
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
    const keyValue = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!keyValue) {
      throw new NotFoundException(`ToolsKeyValue with id: ${id}, not found`);
    }

    return keyValue;
  }
}
