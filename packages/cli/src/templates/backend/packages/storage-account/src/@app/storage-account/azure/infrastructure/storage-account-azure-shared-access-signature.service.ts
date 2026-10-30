import {
  STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION,
  STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_PERMISSION,
  StorageAccountSharedAccessSignatureService,
} from '@app/storage-account/shared-access-signature/domain/index.js';
import {
  BlobSASPermissions,
  generateBlobSASQueryParameters,
  SASProtocol,
  StorageSharedKeyCredential,
} from '@azure/storage-blob';
import { Injectable } from '@nestjs/common';

import { storageAccountResolveAzureSharedKeyCredential } from '../shared/index.js';

// Azure rejects a SAS whose start time is still in the future on its own clock:
// signing with `startsOn: now` from a server running ahead of the storage service
// yields intermittent 403s, worst with the short default TTL. Back-dating absorbs it.
const CLOCK_SKEW_TOLERANCE_MS = 5 * 60 * 1000;

interface ParsedBlobUrl {
  containerName: string;
  blobName: string;
}

// Azure Blob shared-access-signature service. Generates a REAL read SAS URL with
// `@azure/storage-blob`. The shared-key credential is derived from the SAME
// unified connection string the file-manager uses (D3) — it never reads the
// legacy `AZURE_STORAGE_ACCOUNT_NAME` / `AZURE_STORAGE_ACCOUNT_KEY` pair.
@Injectable()
export class StorageAccountAzureSharedAccessSignatureService extends StorageAccountSharedAccessSignatureService {
  private readonly credential: StorageSharedKeyCredential;

  constructor() {
    super();
    // Fail-closed: a missing/blank connection string throws here.
    this.credential = storageAccountResolveAzureSharedKeyCredential();
  }

  generateReadSharedAccessSignature(
    url: string,
    expiration: number = STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.THIRTY_SECONDS,
  ): string {
    const { containerName, blobName } = this.parseBlobStorageUrl(url);

    const sasQueryParameters = generateBlobSASQueryParameters(
      {
        containerName,
        blobName,
        permissions: BlobSASPermissions.parse(
          STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_PERMISSION.READ,
        ),
        startsOn: new Date(Date.now() - CLOCK_SKEW_TOLERANCE_MS),
        expiresOn: new Date(Date.now() + expiration),
        protocol: SASProtocol.Https,
      },
      this.credential,
    ).toString();

    const baseUrl = url.split('?')[0];
    return `${baseUrl}?${sasQueryParameters}`;
  }

  private parseBlobStorageUrl(url: string): ParsedBlobUrl {
    const parsedUrl = new URL(url);
    const pathParts = parsedUrl.pathname.split('/').filter(Boolean);
    const containerName = pathParts[0];
    const blobName = decodeURIComponent(pathParts.slice(1).join('/'));

    return { containerName, blobName };
  }
}
