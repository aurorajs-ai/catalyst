/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsFileStorage } from '@api/graphql.js';
import { ToolsDrizzleFileStorageRepository } from '@app/tools/file-storage/infrastructure/drizzle/tools-drizzle-file-storage.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindFileStorageService {
  constructor(private readonly repository: ToolsDrizzleFileStorageRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsFileStorage> {
    const fileStorage = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return fileStorage;
  }
}
