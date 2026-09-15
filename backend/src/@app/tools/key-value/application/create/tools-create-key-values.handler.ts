/**
 * @aurora-catalyst-generated
 * @source cliter/tools/key-value.aurora.yaml
 */
import { ToolsCreateKeyValueInput, ToolsKeyValueTypeEnum } from '@api/graphql';
import { ToolsCreateKeyValuesService } from '@app/tools/key-value/application/create/tools-create-key-values.service';
import { ToolsKeyValueFieldSchema } from '@app/tools/key-value/domain';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateKeyValuesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateKeyValuesService,
    // manually maintained — centralized encrypt/decrypt for SECRET type
    private readonly configService: ToolsKeyValueConfigService,
  ) {}

  @EmitEvent('tools.keyValue.created', { returnInputPayload: true })
  @ApplySchema({ schema: ToolsKeyValueFieldSchema, operation: 'create' })
  async main(payload: ToolsCreateKeyValueInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    // Encrypt SECRET values in-place before persistence — no plaintext ever reaches the DB.
    for (const item of payload) {
      if (item.type === ToolsKeyValueTypeEnum.SECRET && item.value != null) {
        item.value = this.configService.serializeValueByType(
          item.value,
          ToolsKeyValueTypeEnum.SECRET,
        );
      }
    }

    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
