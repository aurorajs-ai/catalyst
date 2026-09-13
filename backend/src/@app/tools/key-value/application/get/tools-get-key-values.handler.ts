/**
 * @aurora-catalyst-generated
 * @source cliter/tools/key-value.aurora.yaml
 */
import { ToolsKeyValue } from '@api/graphql';
import { ToolsGetKeyValuesService } from '@app/tools/key-value/application/get/tools-get-key-values.service';
import { ToolsKeyValueFieldSchema } from '@app/tools/key-value/domain';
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
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
