import { Fs } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';
import { resolve, sep } from 'node:path';

import { storageAccountAssertSafePathSegment } from './storage-account-assert-safe-path-segment.function.js';

// Validates attacker-controlled path inputs for the PUBLIC storage root and
// returns the resolved absolute path, guaranteed to be contained within the
// root. Every local file-manager operation that touches the filesystem with
// caller-supplied segments/filename MUST route through this guard BEFORE any
// mkdir/read/write/unlink/copy.
//
// Two layers of defense:
//   1. Per-segment / per-filename validation (see `storageAccountAssertSafePathSegment`).
//   2. Containment: after building the absolute path, assert it is the public
//      base itself or lives under `base + sep` — the SAME check the private-file
//      controller uses (`resolveWithinPrivateRoot`).
//
// When `filename` is omitted the guard resolves and contains the DIRECTORY path.
// The error message never interpolates the resolved absolute path (no info leak).
export function storageAccountResolvePublicPathWithinRoot(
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

  const publicBasePath = resolve(Fs.storagePublicBasePath());
  const absolutePath =
    filename === undefined
      ? resolve(Fs.storagePublicAbsoluteDirectoryPath(relativePathSegments))
      : resolve(Fs.storagePublicAbsolutePath(relativePathSegments, filename));

  if (absolutePath !== publicBasePath && !absolutePath.startsWith(publicBasePath + sep)) {
    throw new BadRequestException('Invalid storage path: resolved path escapes the storage root.');
  }

  return absolutePath;
}
