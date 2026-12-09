/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsDrizzleFileStorageRepository } from '@app/tools/file-storage/infrastructure/drizzle/tools-drizzle-file-storage.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDeleteFileStoragesService {
  constructor(private readonly repository: ToolsDrizzleFileStorageRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const fileStorages = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (fileStorages.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
