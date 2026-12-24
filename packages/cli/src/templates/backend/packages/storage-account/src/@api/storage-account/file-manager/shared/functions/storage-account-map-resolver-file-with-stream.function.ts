import { StorageAccountFileManagerFileUploadedInput as StorageAccountGraphqlUploadInput } from '@api/graphql.js';
import { StorageAccountFileManagerFileUploadedInput } from '@app/storage-account/file-manager/index.js';
import { Readable } from 'node:stream';

// ACL: maps a GraphQL upload input (whose `file` is the graphql-upload `Upload`
// promise) into the DOMAIN upload input (whose `file` is a resolved readable
// stream). Awaits the upload promise and swaps `createReadStream()` for a
// concrete `stream`, so the file-manager service never touches the transport type.
//
// The stream opens the upload on its FIRST READ, never here: an open upload
// emits `error` when the client disconnects or the file passes the maximum
// size, and while nobody reads it nobody listens, so Node ends the process.
export async function storageAccountMapResolverFileWithStream(
  file: StorageAccountGraphqlUploadInput,
): Promise<StorageAccountFileManagerFileUploadedInput> {
  const upload = await file.file;
  const stream = Readable.from(
    (async function* () {
      yield* upload.createReadStream();
    })(),
    { objectMode: false },
  );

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
