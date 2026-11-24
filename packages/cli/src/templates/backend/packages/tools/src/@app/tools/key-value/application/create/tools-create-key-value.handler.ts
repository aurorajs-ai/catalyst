/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
import { ToolsCreateKeyValueInput, ToolsKeyValue, ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { ToolsCreateKeyValueService } from '@app/tools/key-value/application/create/tools-create-key-value.service.js';
import { ToolsFindKeyValueByIdService } from '@app/tools/key-value/application/find/tools-find-key-value-by-id.service.js';
import { ToolsKeyValueFieldSchema } from '@app/tools/key-value/domain/index.js';
import { toolsKeyValueMaskSecret } from '@app/tools/key-value/shared/functions/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateKeyValueHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateKeyValueService,
    private readonly findByIdService: ToolsFindKeyValueByIdService,
    // manually maintained — centralized encrypt/decrypt for SECRET type
    private readonly configService: ToolsKeyValueConfigService,
  ) {}

  @EmitEvent('tools.keyValue.created')
  @ApplySchema({ schema: ToolsKeyValueFieldSchema, operation: 'create' })
  async main(payload: ToolsCreateKeyValueInput, handlerMeta?: HandlerMeta): Promise<ToolsKeyValue> {
    // Encrypt SECRET values before persistence — no plaintext ever reaches the DB.
    if (payload.type === ToolsKeyValueTypeEnum.SECRET && payload.value != null) {
      payload.value = this.configService.serializeValueByType(
        payload.value,
        ToolsKeyValueTypeEnum.SECRET,
      );
    }

    await this.createService.main(payload, handlerMeta);

    // The API never returns a SECRET value.
    return toolsKeyValueMaskSecret(await this.findByIdService.main(payload.id, {}, handlerMeta));
  }
}
