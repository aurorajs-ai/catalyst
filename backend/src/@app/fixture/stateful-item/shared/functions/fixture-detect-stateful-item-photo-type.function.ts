export interface FixtureStatefulItemPhotoType {
  mimetype: 'image/jpeg' | 'image/png' | 'image/webp';
  extension: '.jpg' | '.png' | '.webp';
}

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/**
 * Identifies a JPEG, PNG or WebP image from its first bytes and returns `null` for anything else.
 * The type the client declares is never an input: it only tells what the client believes.
 */
export function fixtureDetectStatefulItemPhotoType(
  bytes: Buffer,
): FixtureStatefulItemPhotoType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mimetype: 'image/jpeg', extension: '.jpg' };
  }

  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return { mimetype: 'image/png', extension: '.png' };
  }

  if (
    bytes.length >= 12 &&
    bytes.toString('latin1', 0, 4) === 'RIFF' &&
    bytes.toString('latin1', 8, 12) === 'WEBP'
  ) {
    return { mimetype: 'image/webp', extension: '.webp' };
  }

  return null;
}
