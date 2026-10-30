import { StorageAccountFileManagerFileUploadedInput as StorageAccountGraphqlUploadInput } from '@api/graphql.js';
import { StorageAccountFileManagerFileUploadedInput } from '@app/storage-account/file-manager/index.js';

// ACL: maps a GraphQL upload input (whose `file` is the graphql-upload `Upload`
// promise) into the DOMAIN upload input (whose `file` is a resolved readable
// stream). Awaits the upload promise and swaps `createReadStream()` for a
// concrete `stream`, so the file-manager service never touches the transport type.
export async function storageAccountMapResolverFileWithStream(
  file: StorageAccountGraphqlUploadInput,
): Promise<StorageAccountFileManagerFileUploadedInput> {
  const upload = await file.file;
  const stream = upload.createReadStream();

  return {
    id: file.id,
    file: {
      stream,
      filename: upload.filename,
      mimetype: upload.mimetype,
    },
    relativePathSegments: file.relativePathSegments,
    containerName: file.containerName ?? undefined,
  };
}
