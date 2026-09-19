import { StorageAccountFileManagerFileInput } from '@api/graphql.js';
import {
  StorageAccountFileManagerFile,
  StorageAccountFileManagerService,
} from '@app/storage-account/file-manager/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Body, Controller, Post } from '@nestjs/common';

// REST transport parity for `StorageAccountCopyFileManagerResolver` — same
// service call, same `@Auth` permission. See design.md D1/D2.
@Controller('storage-account/file-manager')
@Auth('storageAccount.fileManager.copy')
export class StorageAccountCopyFileManagerController {
  constructor(private readonly fileManagerService: StorageAccountFileManagerService) {}

  @Post('copy')
  async copy(
    @Body('src') src: StorageAccountFileManagerFileInput,
    @Body('dest') dest: StorageAccountFileManagerFileInput,
  ): Promise<StorageAccountFileManagerFile> {
    return this.fileManagerService.copy(src, dest);
  }
}
