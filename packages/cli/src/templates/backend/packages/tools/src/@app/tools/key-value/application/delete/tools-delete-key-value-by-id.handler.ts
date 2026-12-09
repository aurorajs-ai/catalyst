/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
import { ToolsKeyValue } from '@api/graphql.js';
import { ToolsDeleteKeyValueByIdService } from '@app/tools/key-value/application/delete/tools-delete-key-value-by-id.service.js';
import { ToolsFindKeyValueByIdService } from '@app/tools/key-value/application/find/tools-find-key-value-by-id.service.js';
import { ToolsKeyValueFieldSchema } from '@app/tools/key-value/domain/index.js';
import {
  toolsKeyValueAssertNoSecretAggregation,
  toolsKeyValueMaskSecret,
} from '@app/tools/key-value/shared/functions/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteKeyValueByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ToolsDeleteKeyValueByIdService,
    private readonly findByIdService: ToolsFindKeyValueByIdService,
    // manually maintained — cache invalidation on delete (T-207)
    private readonly configService: ToolsKeyValueConfigService,
  ) {}

  @EmitEvent('tools.keyValue.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    // Invalidate the deleted record's cache entry (T-207) — a stale HIT must
    // not survive the row it was cached from.
    await this.configService.invalidateCache(keyValue.key);

    // #region customizations
    // The API never returns a SECRET value (the delete event carries the same masked row).
    return toolsKeyValueMaskSecret(keyValue);
    // #endregion customizations
  }
}
