/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import {
  ToolsFileStorageConnectionTestResult,
  ToolsTestConnectionFileStorageInput,
} from '@api/graphql.js';
import { ToolsTestConnectionFileStorageDto } from '@api/tools/file-storage/index.js';
import { ToolsFileStorageConnectionTestService } from '@app/tools/file-storage/shared/services/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsTestConnectionFileStorageHandler {
  // #region customizations
  constructor(private readonly connectionTestService: ToolsFileStorageConnectionTestService) {}
  // #endregion

  // No @ApplySchema on purpose: only `payload.id` is read, and the decorator would reject a status
  // this flow writes through the service, not through the payload.
  async main(
    payload: ToolsTestConnectionFileStorageInput | ToolsTestConnectionFileStorageDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsFileStorageConnectionTestResult> {
    // #region customizations
    // A refused credential or an unreachable server is the ANSWER of the test; the service records it.
    return await this.connectionTestService.main(payload.id, constraint, handlerMeta);
    // #endregion
  }
}
