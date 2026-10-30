import { BadRequestException } from '@nestjs/common';

// Rejects a single path segment (a directory segment OR a bare filename) that an
// attacker could use to escape a storage root or container: no null bytes, no
// `..` traversal, no empty or `.` segment, no Windows drive letter, and no
// embedded path separator (a segment/filename must be a bare name, never `a/b`
// or `a\b`). The single segment rule of every provider: the Local resolvers
// call it before touching the filesystem, and the Azure provider before
// building a blob path, whose URL the SDK would otherwise normalize out of the
// container.
export function storageAccountAssertSafePathSegment(value: unknown, label: string): void {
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
