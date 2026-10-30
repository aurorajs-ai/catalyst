import { StorageAccountFileManagerFileUploadedInput as StorageAccountGraphqlUploadInput } from '@api/graphql.js';
import { StorageAccountFileManagerFileUploadedInput } from '@app/storage-account/file-manager/index.js';

import { storageAccountMapResolverFileWithStream } from './storage-account-map-resolver-file-with-stream.function.js';

// ACL: maps an array of GraphQL upload inputs into DOMAIN upload inputs,
// resolving each upload promise into a readable stream in parallel.
export async function storageAccountMapResolverFilesWithStream(
  files: StorageAccountGraphqlUploadInput[],
): Promise<StorageAccountFileManagerFileUploadedInput[]> {
  return Promise.all(files.map((file) => storageAccountMapResolverFileWithStream(file)));
}
