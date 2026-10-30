import { StorageAccountFileManagerFileInput } from '@api/graphql.js';
import {
  StorageAccountFileManagerBase64,
  StorageAccountFileManagerService,
} from '@app/storage-account/file-manager/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Body, Controller, Post } from '@nestjs/common';

// REST transport parity for `StorageAccountGetBase64FileFileManagerResolver`
// — same service call, same `@Auth` permission. See design.md D1/D2.
@Controller('storage-account/file-manager')
@Auth('storageAccount.fileManager.get')
export class StorageAccountGetBase64FileFileManagerController {
  constructor(private readonly fileManagerService: StorageAccountFileManagerService) {}

  @Post('base64')
  async getBase64File(
    @Body() file: StorageAccountFileManagerFileInput,
  ): Promise<StorageAccountFileManagerBase64> {
    return this.fileManagerService.getBase64File(file);
  }
}
