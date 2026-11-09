import { ToolsFileStorageWriterService } from '@app/tools/file-storage/shared/services/index.js';
import { Injectable } from '@nestjs/common';
import type {
  IToolsFileStorageWriter,
  ToolsFileStorageConnectionTestResult,
  ToolsFileStorageWriteRequest,
  ToolsFileStorageWriteResult,
} from '../ports/index.js';

/**
 * ToolsFileStorageWriterAdapter
 *
 * Supplier-side adapter for the `tools/file-storage` write port. Registered in `ToolsModule`
 * (zero-leak variant) — not in `BridgesModule`. Pure delegation: the secret, the provider and the
 * status all stay inside `ToolsFileStorageWriterService`.
 */
@Injectable()
export class ToolsFileStorageWriterAdapter implements IToolsFileStorageWriter {
  constructor(private readonly writerService: ToolsFileStorageWriterService) {}

  async write(
    fileStorageId: string,
    request: ToolsFileStorageWriteRequest,
  ): Promise<ToolsFileStorageWriteResult> {
    return await this.writerService.write(fileStorageId, request);
  }

  async testConnection(fileStorageId: string): Promise<ToolsFileStorageConnectionTestResult> {
    return await this.writerService.testConnection(fileStorageId);
  }
}
