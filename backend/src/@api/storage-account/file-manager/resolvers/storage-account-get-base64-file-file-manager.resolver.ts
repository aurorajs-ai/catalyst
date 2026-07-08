import { StorageAccountFileManagerFileInput as StorageAccountGraphqlFileInput } from '@api/graphql';
import { StorageAccountFileManagerBase64, StorageAccountFileManagerService } from '@app/storage-account/file-manager';
import { Auth } from '@aurora/decorators';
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
