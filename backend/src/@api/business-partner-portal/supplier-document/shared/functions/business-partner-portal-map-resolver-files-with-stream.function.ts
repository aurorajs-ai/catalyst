import { StorageAccountFileManagerFileUploadedInput as StorageAccountGraphqlUploadInput } from '@api/graphql.js';
import { StorageAccountFileManagerFileUploadedInput } from '@bridges/storage-account/file-manager/index.js';

// ACL: mirrors storageAccountMapResolverFilesWithStream (kept local to this
// BC's @api layer rather than importing storage-account's — each BC's @api
// layer stays self-contained; only @app/@bridges cross-BC wiring is shared).
// Maps the GraphQL upload inputs into DOMAIN upload inputs, resolving each
// upload promise into a readable stream in parallel, BEFORE the resolver
// calls the STORAGE_ACCOUNT_FILE_MANAGER port.
export async function businessPartnerPortalMapResolverFilesWithStream(
  files: StorageAccountGraphqlUploadInput[],
): Promise<StorageAccountFileManagerFileUploadedInput[]> {
  return Promise.all(
    files.map(async (file) => {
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
    }),
  );
}
