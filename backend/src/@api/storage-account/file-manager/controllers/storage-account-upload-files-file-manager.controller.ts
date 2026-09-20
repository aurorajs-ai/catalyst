import {
  StorageAccountFileManagerFile,
  StorageAccountFileManagerService,
} from '@app/storage-account/file-manager/index.js';
import { Auth } from '@aurora/decorators/index.js';
import {
  BadRequestException,
  Body,
  Controller,
  Post,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';

import {
  storageAccountMapMulterFileWithStream,
  StorageAccountMulterFile,
  StorageAccountUploadFilePayload,
} from '../shared/index.js';

// D5 — same env-driven limits as the single-upload controller and the
// GraphQL upload transport. See that controller's comment for the module-scope
// timing rationale.
const maxFileSize = Number(process.env.APP_MAX_FILE_SIZE_UPLOADED);
const maxFiles = Number(process.env.APP_MAX_FILES_UPLOADED);

// REST transport parity for `StorageAccountUploadFilesFileManagerResolver` —
// same service call, same `@Auth` permission, bulk multipart contract per
// D3/D6: `payload` is a JSON array correlated by index with `files[]`.
@Controller('storage-account/file-manager')
@Auth('storageAccount.fileManager.upload')
export class StorageAccountUploadFilesFileManagerController {
  constructor(private readonly fileManagerService: StorageAccountFileManagerService) {}

  @Post('upload/bulk')
  @UseInterceptors(
    FilesInterceptor('files', maxFiles, { limits: { fileSize: maxFileSize, files: maxFiles } }),
  )
  async uploadFiles(
    @UploadedFiles() files: StorageAccountMulterFile[],
    @Body('payload') payloadRaw: string,
  ): Promise<StorageAccountFileManagerFile[]> {
    const payloads = this.parsePayloads(payloadRaw);

    if (files.length !== payloads.length) {
      throw new BadRequestException('`files` and `payload` length mismatch.');
    }

    const inputs = files.map((file, index) =>
      storageAccountMapMulterFileWithStream(file, payloads[index]),
    );

    return this.fileManagerService.uploadFiles(inputs);
  }

  // Multipart text fields are never auto-deserialized by `ValidationPipe`
  // (D6) — parse explicitly and fail closed with a 400, never a 500.
  private parsePayloads(payloadRaw: string): StorageAccountUploadFilePayload[] {
    let parsed: unknown;
    try {
      parsed = JSON.parse(payloadRaw);
    } catch {
      throw new BadRequestException('Invalid JSON in the `payload` field.');
    }

    if (!Array.isArray(parsed)) {
      throw new BadRequestException('`payload` must be a JSON array for a bulk upload.');
    }

    return parsed as StorageAccountUploadFilePayload[];
  }
}
