import {
  STORAGE_ACCOUNT_FILENAME_FORMAT,
  STORAGE_ACCOUNT_VISIBILITY,
  StorageAccountFileManagerBase64,
  StorageAccountFileManagerFile,
  StorageAccountFileManagerFileInput,
  StorageAccountFileManagerFileUploadedInput,
  StorageAccountFileManagerService,
  StorageAccountFileManagerUploadProps,
} from '@app/storage-account/file-manager/domain/index.js';
import {
  storageAccountAssertPublicFileReference,
  storageAccountAssertSafePathSegment,
} from '@app/storage-account/shared/index.js';
import { Fs } from '@aurorajs.dev/core-back';
import { BlobServiceClient } from '@azure/storage-blob';
import { BadRequestException, Injectable } from '@nestjs/common';
import { basename, extname } from 'node:path';
import type { Readable } from 'node:stream';

import {
  AZURE_STORAGE_ACCOUNT_PRIVATE_CONTAINER_NAME_ENV_KEY,
  storageAccountResolveAzureConnectionString,
  storageAccountResolveAzureContainerName,
  storageAccountResolveAzurePrivateContainerName,
} from '../shared/index.js';

const DEFAULT_CONTAINER_NAME = 'default';
const DEFAULT_COPY_MIMETYPE = 'application/octet-stream';
// Azure Blob upload tuning (migrated from legacy): 4 MB buffer, 5-way concurrency.
const UPLOAD_BUFFER_SIZE_BYTES = 4 * 1024 * 1024;
const UPLOAD_MAX_CONCURRENCY = 5;

// Azure Blob Storage file manager. Built from the UNIFIED connection string
// (D3) via `BlobServiceClient.fromConnectionString`. The legacy library/crop
// branch (D8) and the dead `getNextAvailable*` operations are dropped, and
// `copy` returns the DESTINATION descriptor (D7 — legacy returned void).
@Injectable()
export class StorageAccountAzureFileManagerService extends StorageAccountFileManagerService {
  private readonly blobServiceClient: BlobServiceClient;
  private readonly defaultContainerName: string | undefined;

  constructor() {
    super();
    // Fail-closed: a missing connection string throws here.
    const connectionString = storageAccountResolveAzureConnectionString();
    this.defaultContainerName = storageAccountResolveAzureContainerName();
    this.blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
  }

  async copy(
    src: StorageAccountFileManagerFileInput,
    dest: StorageAccountFileManagerFileInput,
  ): Promise<StorageAccountFileManagerFile> {
    storageAccountAssertPublicFileReference(src);
    storageAccountAssertPublicFileReference(dest);

    if (src.containerName !== dest.containerName) {
      throw new BadRequestException(
        `The names of the source and destination containers must be the same, src: ${src.containerName} dest: ${dest.containerName}`,
      );
    }

    const containerName = this.resolvePublicContainerName(src.containerName);
    const containerClient = this.blobServiceClient.getContainerClient(containerName);

    const srcBlobPath = this.toBlobPath(src.relativePathSegments, src.filename);
    const destBlobPath = this.toBlobPath(dest.relativePathSegments, dest.filename);

    const srcBlobClient = containerClient.getBlobClient(srcBlobPath);
    const destBlobClient = containerClient.getBlobClient(destBlobPath);

    const copyPoller = await destBlobClient.beginCopyFromURL(srcBlobClient.url);
    await copyPoller.pollUntilDone();

    // Copy input carries no mimetype; build the destination descriptor best-effort.
    return {
      id: dest.filename,
      originFilename: dest.filename,
      filename: dest.filename,
      containerName,
      mimetype: DEFAULT_COPY_MIMETYPE,
      extension: this.resolveExtension(dest.filename),
      relativePathSegments: dest.relativePathSegments,
      url: this.sanitizeBlobUrl(destBlobClient.url),
      isUploaded: true,
      meta: {},
    };
  }

  // With `readFile`, the only operations that honour `visibility: 'private'`: a consumer deletes
  // a private file it stored by passing back its descriptor's visibility. The
  // private container is resolved fail-closed, as in the private upload, and a
  // caller-supplied containerName is ignored on that branch.
  async deleteFile(filePayload: StorageAccountFileManagerFileInput): Promise<void> {
    const containerName =
      filePayload.visibility === STORAGE_ACCOUNT_VISIBILITY.PRIVATE
        ? storageAccountResolveAzurePrivateContainerName()
        : this.resolvePublicContainerName(filePayload.containerName);
    const containerClient = this.blobServiceClient.getContainerClient(containerName);
    const blobPath = this.toBlobPath(filePayload.relativePathSegments, filePayload.filename);

    await containerClient.getBlockBlobClient(blobPath).deleteIfExists();
  }

  async getBase64File(
    filePayload: StorageAccountFileManagerFileInput,
  ): Promise<StorageAccountFileManagerBase64> {
    const stream = await this.downloadStream(filePayload);

    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }

    return { base64: Buffer.concat(chunks).toString('base64') };
  }

  async getBase64Files(
    filePayloads: StorageAccountFileManagerFileInput[],
  ): Promise<StorageAccountFileManagerBase64[]> {
    return Promise.all(filePayloads.map((filePayload) => this.getBase64File(filePayload)));
  }

  async getStreamFile(filePayload: StorageAccountFileManagerFileInput): Promise<Readable> {
    this.assertReadableReference(filePayload);
    return this.downloadStream(filePayload);
  }

  // Server-side read that honours `visibility: 'private'`, like `deleteFile`: the
  // private container is resolved fail-closed and a caller-supplied containerName
  // is ignored on that branch. The bytes go to the calling process only.
  async readFile(filePayload: StorageAccountFileManagerFileInput): Promise<Buffer> {
    this.assertReadableReference(filePayload);
    const stream =
      filePayload.visibility === STORAGE_ACCOUNT_VISIBILITY.PRIVATE
        ? await this.downloadPrivateStream(filePayload)
        : await this.downloadStream(filePayload);

    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }

    return Buffer.concat(chunks);
  }

  async uploadFile(
    filePayload: StorageAccountFileManagerFileUploadedInput,
    {
      filenameFormat = STORAGE_ACCOUNT_FILENAME_FORMAT.UUID,
      visibility = STORAGE_ACCOUNT_VISIBILITY.PUBLIC,
    }: StorageAccountFileManagerUploadProps = {},
  ): Promise<StorageAccountFileManagerFile> {
    const relativePathSegments = Fs.getRelativePathSegments(filePayload.relativePathSegments);
    // Private branch (D3): FAIL-CLOSED on the required
    // AZURE_STORAGE_ACCOUNT_PRIVATE_CONTAINER_NAME env — never silently falls
    // back to the public/default container.
    const containerName =
      visibility === STORAGE_ACCOUNT_VISIBILITY.PRIVATE
        ? storageAccountResolveAzurePrivateContainerName()
        : this.resolvePublicContainerName(filePayload.containerName);

    const { stream, filename: originFilename, mimetype } = filePayload.file;
    const extension = this.resolveExtension(originFilename);
    const filename =
      filenameFormat === STORAGE_ACCOUNT_FILENAME_FORMAT.FILENAME
        ? basename(originFilename)
        : `${filePayload.id}${extension}`;
    const blobPath = this.toBlobPath(relativePathSegments, filename);

    const containerClient = this.blobServiceClient.getContainerClient(containerName);
    const blockBlobClient = containerClient.getBlockBlobClient(blobPath);

    await blockBlobClient.uploadStream(stream, UPLOAD_BUFFER_SIZE_BYTES, UPLOAD_MAX_CONCURRENCY, {
      blobHTTPHeaders: { blobContentType: mimetype },
    });

    // `size` is intentionally not populated for Azure uploads: obtaining it would
    // require an extra `getProperties` round-trip. It stays optional; the local
    // provider fills it from a `stat`. See report — deferred to consumers if needed.
    return {
      id: filePayload.id,
      originFilename,
      filename,
      containerName,
      mimetype,
      extension,
      relativePathSegments,
      // The Azure SAS impl signs the BLOB URL itself (parses container+blob
      // name from it), so — unlike the local provider — the private branch's
      // `url` stays the real blob URL, not the `/private/...` route path.
      url: this.sanitizeBlobUrl(blockBlobClient.url),
      isUploaded: true,
      ...(visibility === STORAGE_ACCOUNT_VISIBILITY.PRIVATE
        ? { visibility: STORAGE_ACCOUNT_VISIBILITY.PRIVATE }
        : {}),
      meta: {},
    };
  }

  async uploadFiles(
    filePayloads: StorageAccountFileManagerFileUploadedInput[],
    props?: StorageAccountFileManagerUploadProps,
  ): Promise<StorageAccountFileManagerFile[]> {
    return Promise.all(filePayloads.map((filePayload) => this.uploadFile(filePayload, props)));
  }

  private async downloadStream(filePayload: StorageAccountFileManagerFileInput): Promise<Readable> {
    storageAccountAssertPublicFileReference(filePayload);
    return this.downloadFromContainer(
      this.resolvePublicContainerName(filePayload.containerName),
      filePayload,
    );
  }

  private async downloadPrivateStream(
    filePayload: StorageAccountFileManagerFileInput,
  ): Promise<Readable> {
    return this.downloadFromContainer(
      storageAccountResolveAzurePrivateContainerName(),
      filePayload,
    );
  }

  private async downloadFromContainer(
    containerName: string,
    filePayload: StorageAccountFileManagerFileInput,
  ): Promise<Readable> {
    const containerClient = this.blobServiceClient.getContainerClient(containerName);
    const blobPath = this.toBlobPath(filePayload.relativePathSegments, filePayload.filename);

    const downloadResponse = await containerClient.getBlockBlobClient(blobPath).download();

    if (!downloadResponse.readableStreamBody) {
      throw new BadRequestException('Not found attachment stream for ' + blobPath);
    }

    return downloadResponse.readableStreamBody as Readable;
  }

  // Container for every PUBLIC operation (read, copy, delete, public upload).
  // The private container is reachable only through the private-upload branch
  // and a signed blob URL; a caller naming it here would bypass the signed-URL
  // gate, so it is rejected the way the local provider rejects a path outside
  // its public root.
  private resolvePublicContainerName(payloadContainerName?: string): string {
    const containerName =
      payloadContainerName || this.defaultContainerName || DEFAULT_CONTAINER_NAME;

    if (this.isPrivateContainer(containerName)) {
      throw new BadRequestException(
        'Invalid storage container: the private container is not reachable through a public operation.',
      );
    }

    return containerName;
  }

  // Reads the private container name without failing: a public-only deployment
  // never configures it, and then there is no private container to protect.
  private isPrivateContainer(containerName: string): boolean {
    const privateContainerName =
      process.env[AZURE_STORAGE_ACCOUNT_PRIVATE_CONTAINER_NAME_ENV_KEY]?.trim();

    return Boolean(privateContainerName) && containerName.trim() === privateContainerName;
  }

  // The single place every operation (read, stream, copy src and dest, delete,
  // both upload branches) builds a blob path. The SDK collapses dot segments
  // when it builds the blob URL, so `../<private-container>/x` from a public
  // container would address the private one with a shared-key signature: each
  // segment and the filename (also the id-derived one) must be a bare name.
  private toBlobPath(relativePathSegments: string[], filename: string): string {
    if (!Array.isArray(relativePathSegments)) {
      throw new BadRequestException('Invalid storage path: relativePathSegments must be an array.');
    }
    for (const segment of relativePathSegments) {
      storageAccountAssertSafePathSegment(segment, 'storage path segment');
    }
    storageAccountAssertSafePathSegment(filename, 'storage filename');

    return [...relativePathSegments, filename].join('/');
  }

  private sanitizeBlobUrl(url: string): string {
    return url.split('?')[0];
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
