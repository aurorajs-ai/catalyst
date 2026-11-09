import { ToolsFileStorageWriterAdapter } from '@bridges/tools/file-storage/adapters/index.js';
import { TOOLS_FILE_STORAGE_WRITER } from '@bridges/tools/file-storage/ports/index.js';
import { Provider } from '@nestjs/common';

export const toolsFileStorageWriterBridge: Provider = {
  provide: TOOLS_FILE_STORAGE_WRITER,
  useExisting: ToolsFileStorageWriterAdapter,
};
