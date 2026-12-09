/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsDrizzleFileStorageRepository } from '@app/tools/file-storage/infrastructure/drizzle/tools-drizzle-file-storage.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDeleteFileStorageByIdService {
  constructor(private readonly repository: ToolsDrizzleFileStorageRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const fileStorage = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(fileStorage.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
