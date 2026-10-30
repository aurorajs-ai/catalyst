import type { Readable } from 'node:stream';

import {
  StorageAccountFileManagerBase64,
  StorageAccountFileManagerFile,
  StorageAccountFileManagerFileInput,
  StorageAccountFileManagerFileUploadedInput,
  StorageAccountFileManagerUploadProps,
} from './storage-account-file-manager.types.js';

// Abstract file-manager contract. Injected by this class as its own DI token
// (`{ provide: StorageAccountFileManagerService, useClass: <Local|Azure> }`),
// mirroring the hand-written module pattern of `@aurora/modules/authentication`.
// The dead-code `getNextAvailableFilename` / `getNextAvailableFoldername`
// operations from the legacy service are NOT part of the contract.
export abstract class StorageAccountFileManagerService {
  abstract copy(
    src: StorageAccountFileManagerFileInput,
    dest: StorageAccountFileManagerFileInput,
  ): Promise<StorageAccountFileManagerFile>;

  abstract deleteFile(filePayload: StorageAccountFileManagerFileInput): Promise<void>;

  abstract getBase64File(
    filePayload: StorageAccountFileManagerFileInput,
  ): Promise<StorageAccountFileManagerBase64>;

  abstract getBase64Files(
    filePayloads: StorageAccountFileManagerFileInput[],
  ): Promise<StorageAccountFileManagerBase64[]>;

  abstract getStreamFile(filePayload: StorageAccountFileManagerFileInput): Promise<Readable>;

  // Server-side read for internal consumers (e.g. OCR): returns the bytes to the
  // calling process only. Like `deleteFile`, it honours the `visibility` of the
  // descriptor the consumer stored; no HTTP route exposes it.
  abstract readFile(filePayload: StorageAccountFileManagerFileInput): Promise<Buffer>;

  abstract uploadFile(
    filePayload: StorageAccountFileManagerFileUploadedInput,
    props?: StorageAccountFileManagerUploadProps,
  ): Promise<StorageAccountFileManagerFile>;

  abstract uploadFiles(
    filePayloads: StorageAccountFileManagerFileUploadedInput[],
    props?: StorageAccountFileManagerUploadProps,
  ): Promise<StorageAccountFileManagerFile[]>;
}
