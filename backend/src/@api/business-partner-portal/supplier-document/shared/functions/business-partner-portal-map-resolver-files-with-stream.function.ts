import { StorageAccountFileManagerFileUploadedInput as StorageAccountGraphqlUploadInput } from '@api/graphql.js';
import { StorageAccountFileManagerFileUploadedInput } from '@bridges/storage-account/file-manager/index.js';
import { Readable } from 'node:stream';

// ACL: mirrors storageAccountMapResolverFilesWithStream (kept local to this
// BC's @api layer rather than importing storage-account's — each BC's @api
// layer stays self-contained; only @app/@bridges cross-BC wiring is shared).
// Maps the GraphQL upload inputs into DOMAIN upload inputs, resolving each
// upload promise into a readable stream in parallel, BEFORE the resolver
// calls the STORAGE_ACCOUNT_FILE_MANAGER port.
//
// Each stream opens its upload on its FIRST READ, never here: an open upload
// emits `error` when the client disconnects or the file passes the maximum
// size, and while nobody reads it nobody listens, so Node ends the process.
export async function businessPartnerPortalMapResolverFilesWithStream(
  files: StorageAccountGraphqlUploadInput[],
): Promise<StorageAccountFileManagerFileUploadedInput[]> {
  return Promise.all(
    files.map(async (file) => {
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
    }),
  );
}
