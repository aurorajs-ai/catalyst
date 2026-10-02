import {
  STORAGE_ACCOUNT_VISIBILITY,
  StorageAccountFileManagerFileInput,
} from '@app/storage-account/file-manager/domain/index.js';
import { BadRequestException } from '@nestjs/common';

// Reads and copies serve public storage only: a private file leaves the server
// only through a signed URL. The REST controllers hand their request body to
// these operations as is, so a reference that asks for the private side is
// rejected explicitly instead of being silently read from the public side.
export function storageAccountAssertPublicFileReference(
  reference: StorageAccountFileManagerFileInput,
): void {
  if (reference.visibility === STORAGE_ACCOUNT_VISIBILITY.PRIVATE) {
    throw new BadRequestException(
      'Invalid storage reference: a private file is not reachable through a public operation.',
    );
  }
}
