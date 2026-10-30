import { StorageAccountFileManagerFileInput as StorageAccountGraphqlFileInput } from '@api/graphql.js';
import { StorageAccountFileManagerBase64, StorageAccountFileManagerService } from '@app/storage-account/file-manager/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('storageAccount.fileManager.get')
export class StorageAccountGetBase64FilesFileManagerResolver {
  constructor(private readonly fileManagerService: StorageAccountFileManagerService) {}

  @Query('storageAccountGetBase64FilesFileManager')
  async main(
    @Args('files') files: StorageAccountGraphqlFileInput[],
  ): Promise<StorageAccountFileManagerBase64[]> {
    return this.fileManagerService.getBase64Files(files);
  }
}
