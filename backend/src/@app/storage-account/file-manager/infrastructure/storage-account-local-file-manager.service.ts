import { storageAccountResolvePublicPathWithinRoot } from '@app/storage-account/shared';
import { Fs } from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable } from '@nestjs/common';
import { constants, createReadStream } from 'node:fs';
import { access, copyFile, mkdir, readFile, stat, unlink } from 'node:fs/promises';
import { basename, extname } from 'node:path';
import type { Readable } from 'node:stream';

import {
  StorageAccountFileManagerBase64,
  StorageAccountFileManagerFile,
  StorageAccountFileManagerFileInput,
  StorageAccountFileManagerFileUploadedInput,
  StorageAccountFileManagerService,
  StorageAccountFileManagerUploadProps,
  STORAGE_ACCOUNT_FILENAME_FORMAT,
} from '../domain';

const DEFAULT_COPY_MIMETYPE = 'application/octet-stream';

// Filesystem-backed file manager. Persists to and reads from the PUBLIC storage
// root via core-back `Fs`. Mutating operations (`deleteFile`, `copy`) use
// `fs/promises` (async), never the synchronous calls of the legacy service.
@Injectable()
export class StorageAccountLocalFileManagerService extends StorageAccountFileManagerService {
  async copy(
    src: StorageAccountFileManagerFileInput,
    dest: StorageAccountFileManagerFileInput,
  ): Promise<StorageAccountFileManagerFile> {
    // Validate + contain BOTH endpoints before any filesystem access.
    const srcAbsolutePath = storageAccountResolvePublicPathWithinRoot(
      src.relativePathSegments,
      src.filename,
    );
    const destAbsolutePath = storageAccountResolvePublicPathWithinRoot(
      dest.relativePathSegments,
      dest.filename,
    );
    const destDirectoryPath = Fs.storagePublicAbsoluteDirectoryPath(dest.relativePathSegments);

    await mkdir(destDirectoryPath, { recursive: true });
    await copyFile(srcAbsolutePath, destAbsolutePath);

    const stats = await stat(destAbsolutePath);
    const extension = this.resolveExtension(dest.filename);

    // The copy source input carries no mimetype; the destination descriptor is
    // built best-effort from what the destination reference provides.
    return {
      id: dest.filename,
      originFilename: dest.filename,
      filename: dest.filename,
      containerName: dest.containerName,
      mimetype: DEFAULT_COPY_MIMETYPE,
      extension,
      relativePathSegments: dest.relativePathSegments,
      size: stats.size,
      url: Fs.storagePublicAbsoluteURL(dest.relativePathSegments, dest.filename),
      isUploaded: true,
      meta: {},
    };
  }

  async deleteFile(filePayload: StorageAccountFileManagerFileInput): Promise<void> {
    const absoluteFilePath = storageAccountResolvePublicPathWithinRoot(
      filePayload.relativePathSegments,
      filePayload.filename,
    );

    try {
      await unlink(absoluteFilePath);
    } catch (error) {
      // Deleting a non-existent file is a no-op, not an error.
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
      throw error;
    }
  }

  async getBase64File(
    filePayload: StorageAccountFileManagerFileInput,
  ): Promise<StorageAccountFileManagerBase64> {
    this.assertReadableReference(filePayload);

    const absoluteAttachmentPath = storageAccountResolvePublicPathWithinRoot(
      filePayload.relativePathSegments,
      filePayload.filename,
    );

    try {
      const fileData = await readFile(absoluteAttachmentPath);
      return { base64: fileData.toString('base64') };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        // Generic message — never leak the resolved absolute path to the client.
        throw new BadRequestException('Attachment file not found');
      }
      throw error;
    }
  }

  async getBase64Files(
    filePayloads: StorageAccountFileManagerFileInput[],
  ): Promise<StorageAccountFileManagerBase64[]> {
    return Promise.all(filePayloads.map((filePayload) => this.getBase64File(filePayload)));
  }

  async getStreamFile(filePayload: StorageAccountFileManagerFileInput): Promise<Readable> {
    this.assertReadableReference(filePayload);

    const absoluteAttachmentPath = storageAccountResolvePublicPathWithinRoot(
      filePayload.relativePathSegments,
      filePayload.filename,
    );

    try {
      await access(absoluteAttachmentPath, constants.F_OK);
    } catch {
      // Generic message — never leak the resolved absolute path to the client.
      throw new BadRequestException('Attachment file not found');
    }

    return createReadStream(absoluteAttachmentPath);
  }

  async uploadFile(
    filePayload: StorageAccountFileManagerFileUploadedInput,
    { filenameFormat = STORAGE_ACCOUNT_FILENAME_FORMAT.UUID }: StorageAccountFileManagerUploadProps = {},
  ): Promise<StorageAccountFileManagerFile> {
    // Default relative path is the `tmp` folder so files can be moved after
    // manipulation; callers that need no manipulation pass the final segments.
    const relativePathSegments = Fs.getRelativePathSegments(filePayload.relativePathSegments);

    const { stream, filename: originFilename, mimetype } = filePayload.file;
    const extension = this.resolveExtension(originFilename);
    const filename =
      filenameFormat === STORAGE_ACCOUNT_FILENAME_FORMAT.FILENAME
        ? basename(originFilename)
        : `${filePayload.id}${extension}`;

    // Validate + contain the resolved segments AND the final filename (the UUID
    // format derives it from caller-controlled `filePayload.id`) before writing.
    const absolutePath = storageAccountResolvePublicPathWithinRoot(relativePathSegments, filename);
    const absoluteDirectoryPath = Fs.storagePublicAbsoluteDirectoryPath(relativePathSegments);

    await mkdir(absoluteDirectoryPath, { recursive: true });
    await Fs.storageStream(absolutePath, stream);

    const stats = await stat(absolutePath);

    return {
      id: filePayload.id,
      originFilename,
      filename,
      containerName: filePayload.containerName,
      mimetype,
      extension,
      relativePathSegments,
      size: stats.size,
      url: Fs.storagePublicAbsoluteURL(relativePathSegments, filename),
      isUploaded: true,
      meta: {},
    };
  }

  async uploadFiles(
    filePayloads: StorageAccountFileManagerFileUploadedInput[],
    props?: StorageAccountFileManagerUploadProps,
  ): Promise<StorageAccountFileManagerFile[]> {
    return Promise.all(filePayloads.map((filePayload) => this.uploadFile(filePayload, props)));
  }

  private resolveExtension(filename: string): string {
    const extension = extname(filename).toLowerCase();
    return extension === '.jpeg' ? '.jpg' : extension;
  }

  private assertReadableReference(filePayload: StorageAccountFileManagerFileInput): void {
    if (!filePayload.filename) {
      throw new BadRequestException('Filename to create blob must be defined');
    }
    if (!Array.isArray(filePayload.relativePathSegments)) {
      throw new BadRequestException(
        'RelativePathSegments to create blob must be defined and must be an array, current value: ' +
          JSON.stringify(filePayload.relativePathSegments),
      );
    }
  }
}
