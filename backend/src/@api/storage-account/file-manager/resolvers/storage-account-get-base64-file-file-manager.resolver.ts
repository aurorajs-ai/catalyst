import { StorageAccountFileManagerFileInput as StorageAccountGraphqlFileInput } from '@api/graphql.js';
import { StorageAccountFileManagerBase64, StorageAccountFileManagerService } from '@app/storage-account/file-manager/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('storageAccount.fileManager.get')
export class StorageAccountGetBase64FileFileManagerResolver {
  constructor(private readonly fileManagerService: StorageAccountFileManagerService) {}

  @Query('storageAccountGetBase64FileFileManager')
  async main(
    @Args('file') file: StorageAccountGraphqlFileInput,
  ): Promise<StorageAccountFileManagerBase64> {
    return this.fileManagerService.getBase64File(file);
  }
}
