import type { PackageManifest } from './package-manifest.js';

/**
 * The packages of `manifests`, in set order, with a changed file under one of their backend copy
 * paths. `changedFiles` are project-relative (`backend/...`) paths the merge touched. Only the
 * backend half counts: it is the one that owns the Drizzle schema a `db:generate` reads.
 */
export function packagesWithChangedBackend(
  manifests: PackageManifest[],
  changedFiles: string[],
): string[] {
  return manifests
    .filter((manifest) =>
      manifest.backend.paths.some((declared) =>
        changedFiles.some(
          (file) => file === `backend/${declared}` || file.startsWith(`backend/${declared}/`),
        ),
      ),
    )
    .map((manifest) => manifest.name);
}
