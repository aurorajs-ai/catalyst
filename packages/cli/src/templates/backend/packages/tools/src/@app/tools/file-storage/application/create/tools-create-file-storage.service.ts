/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsDrizzleFileStorageRepository } from '@app/tools/file-storage/infrastructure/drizzle/tools-drizzle-file-storage.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { ToolsCreateFileStoragePayload } from '../tools-file-storage.payload-types.js';

@Injectable()
export class ToolsCreateFileStorageService {
  constructor(private readonly repository: ToolsDrizzleFileStorageRepository) {}

  async main(payload: ToolsCreateFileStoragePayload, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
