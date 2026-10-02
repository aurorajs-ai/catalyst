// Canonicalizes a private-file relative path into a stable, traversal-safe form.
// This is the SINGLE canonicalization used BOTH when signing a URL and when
// serving it (D6), so the signed path and the served path can never disagree.
// It rejects absolute paths, `..` traversal, and null bytes by throwing.
export function storageAccountCanonicalizePrivatePath(relativePath: string): string {
  if (typeof relativePath !== 'string' || relativePath.length === 0) {
    throw new Error('Invalid private file path: path must be a non-empty string.');
  }

  if (relativePath.includes('\0')) {
    throw new Error('Invalid private file path: null byte detected.');
  }

  // Normalize Windows-style separators so a `\..\` traversal cannot slip past.
  const withForwardSlashes = relativePath.replace(/\\/g, '/');

  // Reject absolute paths (leading slash or a Windows drive letter).
  if (withForwardSlashes.startsWith('/') || /^[a-zA-Z]:/.test(withForwardSlashes)) {
    throw new Error('Invalid private file path: absolute paths are not allowed.');
  }

  const safeSegments: string[] = [];
  for (const segment of withForwardSlashes.split('/')) {
    if (segment === '' || segment === '.') {
      continue;
    }
    if (segment === '..') {
      throw new Error('Invalid private file path: path traversal is not allowed.');
    }
    safeSegments.push(segment);
  }

  if (safeSegments.length === 0) {
    throw new Error('Invalid private file path: empty after normalization.');
  }

  return safeSegments.join('/');
}
