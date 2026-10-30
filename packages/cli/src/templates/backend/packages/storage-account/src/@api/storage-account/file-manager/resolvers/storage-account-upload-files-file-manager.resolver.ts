import { StorageAccountFileManagerFileUploadedInput as StorageAccountGraphqlUploadInput } from '@api/graphql.js';
import { StorageAccountFileManagerFile, StorageAccountFileManagerService } from '@app/storage-account/file-manager/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

import { storageAccountMapResolverFilesWithStream } from '../shared/index.js';

@Resolver()
@Auth('storageAccount.fileManager.upload')
export class StorageAccountUploadFilesFileManagerResolver {
  constructor(private readonly fileManagerService: StorageAccountFileManagerService) {}

  @Mutation('storageAccountUploadFilesFileManager')
  async main(
    @Args('files') files: StorageAccountGraphqlUploadInput[],
  ): Promise<StorageAccountFileManagerFile[]> {
    // Resolve each Upload promise into a readable stream before persisting.
    const filesWithStream = await storageAccountMapResolverFilesWithStream(files);

    return this.fileManagerService.uploadFiles(filesWithStream);
  }
}
