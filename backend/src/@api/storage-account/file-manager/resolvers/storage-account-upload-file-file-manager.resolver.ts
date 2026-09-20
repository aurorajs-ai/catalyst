import { StorageAccountFileManagerFileUploadedInput as StorageAccountGraphqlUploadInput } from '@api/graphql.js';
import {
  StorageAccountFileManagerFile,
  StorageAccountFileManagerService,
} from '@app/storage-account/file-manager/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

import { storageAccountMapResolverFileWithStream } from '../shared/index.js';

@Resolver()
@Auth('storageAccount.fileManager.upload')
export class StorageAccountUploadFileFileManagerResolver {
  constructor(private readonly fileManagerService: StorageAccountFileManagerService) {}

  @Mutation('storageAccountUploadFileFileManager')
  async main(
    @Args('file') file: StorageAccountGraphqlUploadInput,
  ): Promise<StorageAccountFileManagerFile> {
    // Resolve the Upload promise into a readable stream before persisting.
    const fileWithStream = await storageAccountMapResolverFileWithStream(file);

    return this.fileManagerService.uploadFile(fileWithStream);
  }
}
