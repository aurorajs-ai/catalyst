/**
 * @aurora-catalyst-generated
 * @source cliter/tools/key-value.aurora.yaml
 */
import {
  ToolsKeyValue,
  ToolsKeyValueTypeEnum,
  ToolsUpdateKeyValueByIdInput,
} from '@api/graphql.js';
import { ToolsFindKeyValueByIdService } from '@app/tools/key-value/application/find/tools-find-key-value-by-id.service.js';
import { ToolsUpdateKeyValueByIdService } from '@app/tools/key-value/application/update/tools-update-key-value-by-id.service.js';
import { ToolsKeyValueFieldSchema } from '@app/tools/key-value/domain/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateKeyValueByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ToolsUpdateKeyValueByIdService,
    private readonly findByIdService: ToolsFindKeyValueByIdService,
    // manually maintained — centralized encrypt/decrypt for SECRET type
    private readonly configService: ToolsKeyValueConfigService,
  ) {}

  @EmitEvent('tools.keyValue.updated')
  @ApplySchema({ schema: ToolsKeyValueFieldSchema, operation: 'update' })
  async main(
    payload: ToolsUpdateKeyValueByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsKeyValue> {
    const keyValue = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!keyValue) {
      throw new NotFoundException(`ToolsKeyValue with id: ${payload.id}, not found`);
    }

    // Determine the effective type: payload may change the type, or keep the existing one.
    const effectiveType: ToolsKeyValueTypeEnum = (payload.type ??
      keyValue.type) as ToolsKeyValueTypeEnum;

    // Compute the diff to only persist changed fields.
    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, keyValue);

    // When value is present in the diff AND the effective type is SECRET, encrypt it centrally.
    // This fixes the legacy edge case where type+value changed together toward SECRET and
    // the value was stored unencrypted or double-processed.
    if (dataToUpdate.value !== undefined && effectiveType === ToolsKeyValueTypeEnum.SECRET) {
      dataToUpdate.value = this.configService.serializeValueByType(
        dataToUpdate.value,
        ToolsKeyValueTypeEnum.SECRET,
      );
    }

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    // Invalidate the OLD key's cache entry (T-207): the record may have changed
    // value/type/isCached, or been renamed — in every case the entry keyed by the
    // key it had BEFORE this update can no longer be trusted. The next
    // getKeyValue() call falls through to the DB and repopulates if isCached.
    await this.configService.invalidateCache(keyValue.key);

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
