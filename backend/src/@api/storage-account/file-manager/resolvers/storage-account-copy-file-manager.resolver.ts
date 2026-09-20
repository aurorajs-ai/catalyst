import { StorageAccountFileManagerFileInput as StorageAccountGraphqlFileInput } from '@api/graphql.js';
import { StorageAccountFileManagerFile, StorageAccountFileManagerService } from '@app/storage-account/file-manager/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('storageAccount.fileManager.copy')
export class StorageAccountCopyFileManagerResolver {
  constructor(private readonly fileManagerService: StorageAccountFileManagerService) {}

  @Mutation('storageAccountCopyFileManager')
  async main(
    @Args('src') src: StorageAccountGraphqlFileInput,
    @Args('dest') dest: StorageAccountGraphqlFileInput,
  ): Promise<StorageAccountFileManagerFile> {
    // Returns the DESTINATION descriptor (D7 — legacy returned void).
    return this.fileManagerService.copy(src, dest);
  }
}
