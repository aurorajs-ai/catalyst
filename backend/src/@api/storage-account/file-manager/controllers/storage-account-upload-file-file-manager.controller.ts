import {
  StorageAccountFileManagerFile,
  StorageAccountFileManagerService,
} from '@app/storage-account/file-manager';
import { Auth } from '@aurora/decorators';
import {
  BadRequestException,
  Body,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

import {
  storageAccountMapMulterFileWithStream,
  StorageAccountMulterFile,
  StorageAccountUploadFilePayload,
} from '../shared';

// D5 — reuse the SAME env limit that already bounds the GraphQL upload
// transport (`graphqlUploadExpress` in main.ts). Read at module scope: the
// SAME timing convention `storage-account.module.ts` already uses for
// `STORAGE_ACCOUNT_PROVIDER` / `isAzureProvider` (both evaluate before
// `ConfigModule.forRoot()` runs, so `.env` MUST already be exported into the
// process environment — an existing, accepted constraint, not a new one).
const maxFileSize = Number(process.env.APP_MAX_FILE_SIZE_UPLOADED);

// REST transport parity for `StorageAccountUploadFileFileManagerResolver` —
// same service call, same `@Auth` permission, multipart contract per D3/D6.
@Controller('storage-account/file-manager')
@Auth('storageAccount.fileManager.upload')
export class StorageAccountUploadFileFileManagerController {
  constructor(private readonly fileManagerService: StorageAccountFileManagerService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: maxFileSize } }))
  async uploadFile(
    @UploadedFile() file: StorageAccountMulterFile,
    @Body('payload') payloadRaw: string,
  ): Promise<StorageAccountFileManagerFile> {
    // Fail closed (D6): a caller that sends `payload` but OMITS the binary
    // `file` part yields `file === undefined`; mapping it would dereference
    // `file.buffer` → TypeError → 500. Reject as a deterministic 400 instead,
    // alongside the malformed-payload guard below.
    if (!file) {
      throw new BadRequestException('Missing "file" multipart part.');
    }

    const payload = this.parsePayload(payloadRaw);
    const input = storageAccountMapMulterFileWithStream(file, payload);

    return this.fileManagerService.uploadFile(input);
  }

  // Multipart text fields are never auto-deserialized by `ValidationPipe`
  // (D6) — parse explicitly and fail closed with a 400, never a 500.
  private parsePayload(payloadRaw: string): StorageAccountUploadFilePayload {
    try {
      return JSON.parse(payloadRaw) as StorageAccountUploadFilePayload;
    } catch {
      throw new BadRequestException('Invalid JSON in the `payload` field.');
    }
  }
}
