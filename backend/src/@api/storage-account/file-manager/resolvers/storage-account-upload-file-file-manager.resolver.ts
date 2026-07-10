import { StorageAccountFileManagerFileUploadedInput as StorageAccountGraphqlUploadInput } from '@api/graphql';
import {
  StorageAccountFileManagerFile,
  StorageAccountFileManagerService,
} from '@app/storage-account/file-manager';
import { Auth } from '@aurora/decorators';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

import { storageAccountMapResolverFileWithStream } from '../shared';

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
