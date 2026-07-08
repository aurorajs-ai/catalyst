import { Fs } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';
import { resolve, sep } from 'node:path';

// Rejects a single path segment (a directory segment OR a bare filename) that an
// attacker could use to escape the public storage root. Mirrors the rejection
// approach of `storageAccountCanonicalizePrivatePath` (the private-file guard):
// no null bytes, no `..` traversal, no absolute paths, no Windows drive letters,
// and — crucially for a per-segment check — NO embedded path separators (a
// segment/filename must be a bare name, never `a/b` or `a\b`).
function assertSafeSegment(value: unknown, label: string): void {
  if (typeof value !== 'string') {
    throw new BadRequestException(`Invalid ${label}: must be a string.`);
  }
  if (value.includes('\0')) {
    throw new BadRequestException(`Invalid ${label}: null byte detected.`);
  }

  // Normalize Windows-style separators so a `\..\` bypass cannot slip past the
  // forward-slash checks below.
  const normalized = value.replace(/\\/g, '/');

  if (normalized.includes('/')) {
    throw new BadRequestException(`Invalid ${label}: path separators are not allowed.`);
  }
  if (/^[a-zA-Z]:/.test(normalized)) {
    throw new BadRequestException(`Invalid ${label}: drive letters are not allowed.`);
  }

  const trimmed = normalized.trim();
  if (trimmed.length === 0 || trimmed === '.') {
    throw new BadRequestException(`Invalid ${label}: empty or dot segments are not allowed.`);
  }
  if (trimmed === '..') {
    throw new BadRequestException(`Invalid ${label}: path traversal is not allowed.`);
  }
}

// Validates attacker-controlled path inputs for the PUBLIC storage root and
// returns the resolved absolute path, guaranteed to be contained within the
// root. Every local file-manager operation that touches the filesystem with
// caller-supplied segments/filename MUST route through this guard BEFORE any
// mkdir/read/write/unlink/copy.
//
// Two layers of defense:
//   1. Per-segment / per-filename validation (see `assertSafeSegment`).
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
    assertSafeSegment(segment, 'storage path segment');
  }
  if (filename !== undefined) {
    assertSafeSegment(filename, 'storage filename');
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
