/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
import { ToolsKeyValue } from '@api/graphql.js';
import { ToolsDeleteKeyValuesService } from '@app/tools/key-value/application/delete/tools-delete-key-values.service.js';
import { ToolsGetKeyValuesService } from '@app/tools/key-value/application/get/tools-get-key-values.service.js';
import { ToolsKeyValueFieldSchema } from '@app/tools/key-value/domain/index.js';
import {
  toolsKeyValueAssertNoSecretAggregation,
  toolsKeyValueMaskSecrets,
} from '@app/tools/key-value/shared/functions/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteKeyValuesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: ToolsDeleteKeyValuesService,
    private readonly getService: ToolsGetKeyValuesService,
    // manually maintained — cache invalidation on bulk delete (T-207)
    private readonly configService: ToolsKeyValueConfigService,
  ) {}

  @EmitEvent('tools.keyValue.deleted')
  @Format(ToolsKeyValueFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsKeyValue[]> {
    // #region customizations
    toolsKeyValueAssertNoSecretAggregation(queryStatement, constraint);
    // #endregion customizations

    // The DELETE removes every row matching `where` and ignores `limit`, `offset`, `order` and
    // `aggregation`: the rows returned and emitted must be those same rows. The read keeps `where`
    // and `relations` only (`relations` loads children and never removes a parent row), and sets
    // each only when present: the Query DSL validator rejects a key holding `undefined`, and a
    // bulk delete without `where` must reach the repository's 400, not that validator's 500.
    const keyValues = await this.getService.main(
      {
        ...(queryStatement?.where && { where: queryStatement.where }),
        ...(queryStatement?.relations && { relations: queryStatement.relations }),
      },
      {
        ...(constraint?.where && { where: constraint.where }),
        ...(constraint?.relations && { relations: constraint.relations }),
      },
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    // Invalidate every deleted record's cache entry (T-207).
    await Promise.all(
      keyValues.map((keyValue) => this.configService.invalidateCache(keyValue.key)),
    );

    // #region customizations
    // The API never returns a SECRET value (the delete event carries the same masked rows).
    return toolsKeyValueMaskSecrets(keyValues);
    // #endregion customizations
  }
}
