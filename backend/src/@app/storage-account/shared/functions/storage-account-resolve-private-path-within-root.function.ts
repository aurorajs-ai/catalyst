import { BadRequestException } from '@nestjs/common';
import { join, resolve, sep } from 'node:path';

import { storageAccountAssertSafePathSegment } from './storage-account-assert-safe-path-segment.function.js';

// Fail-closed resolution of the PRIVATE storage root. Unlike `Fs.storagePublicBasePath()`
// (which joins `process.cwd()` with a possibly-undefined env var and never
// throws), the private root has no core-back helper — it is read directly
// from `STORAGE_ACCOUNT_PRIVATE_PATH` — so this resolver must throw when the
// env is unset/blank rather than silently resolving under `process.cwd()`.
function resolvePrivateBasePath(): string {
  const configuredPrivatePath = process.env.STORAGE_ACCOUNT_PRIVATE_PATH;

  if (typeof configuredPrivatePath !== 'string' || configuredPrivatePath.length === 0) {
    throw new BadRequestException(
      'Invalid storage path: STORAGE_ACCOUNT_PRIVATE_PATH is not configured.',
    );
  }

  return resolve(process.cwd(), configuredPrivatePath);
}

// Validates attacker-controlled path inputs for the PRIVATE storage root and
// returns the resolved absolute path, guaranteed to be contained within the
// root. Mirror of `storageAccountResolvePublicPathWithinRoot` (D5) — every
// operation that touches the private root with caller-supplied
// segments/filename MUST route through this guard BEFORE any filesystem
// access, on BOTH the write side (local provider private branch) and the
// serve side (`StorageAccountGetPrivateFileController`), so the two can never
// disagree about what is "inside" the private root.
//
// Two layers of defense:
//   1. Per-segment / per-filename validation (see `storageAccountAssertSafePathSegment`).
//   2. Containment: after building the absolute path, assert it is the
//      private base itself or lives under `base + sep`.
//
// When `filename` is omitted the guard resolves and contains the DIRECTORY path.
// The error message never interpolates the resolved absolute path (no info leak).
export function storageAccountResolvePrivatePathWithinRoot(
  relativePathSegments: string[],
  filename?: string,
): string {
  if (!Array.isArray(relativePathSegments)) {
    throw new BadRequestException('Invalid storage path: relativePathSegments must be an array.');
  }

  for (const segment of relativePathSegments) {
    storageAccountAssertSafePathSegment(segment, 'storage path segment');
  }
  if (filename !== undefined) {
    storageAccountAssertSafePathSegment(filename, 'storage filename');
  }

  const privateBasePath = resolvePrivateBasePath();
  const absolutePath = resolve(
    filename === undefined
      ? join(privateBasePath, ...relativePathSegments)
      : join(privateBasePath, ...relativePathSegments, filename),
  );

  if (absolutePath !== privateBasePath && !absolutePath.startsWith(privateBasePath + sep)) {
    throw new BadRequestException('Invalid storage path: resolved path escapes the storage root.');
  }

  return absolutePath;
}
