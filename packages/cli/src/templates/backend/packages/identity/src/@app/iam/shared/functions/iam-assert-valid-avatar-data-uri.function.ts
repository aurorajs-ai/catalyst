import { BadRequestException } from '@nestjs/common';

/** Decoded size limit of a profile photo; ample for the 256 x 256 WebP the profile dialog sends. */
export const IAM_AVATAR_MAX_BYTES = 65_536;

const DATA_URI_PATTERN = /^data:([a-z0-9.+-]+\/[a-z0-9.+-]+);base64,(.+)$/;
const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;

/** Allowed mimetypes with the signature their decoded bytes must start with. */
const SIGNATURE_CHECKS: Record<string, (bytes: Buffer) => boolean> = {
  'image/png': (bytes) =>
    bytes.length >= 8 &&
    bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/jpeg': (bytes) =>
    bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  'image/webp': (bytes) =>
    bytes.length >= 12 &&
    bytes.toString('latin1', 0, 4) === 'RIFF' &&
    bytes.toString('latin1', 8, 12) === 'WEBP',
};

// The longest `data:<allowed type>;base64,` prefix plus the base64 of the size limit: anything
// longer cannot decode to an acceptable image, so it is refused before any decoding work.
const MAX_DATA_URI_LENGTH =
  'data:image/jpeg;base64,'.length + Math.ceil(IAM_AVATAR_MAX_BYTES / 3) * 4;

const refuse = (
  translation: string,
  message: string,
  params: Record<string, unknown> = {},
): BadRequestException =>
  new BadRequestException({ statusCode: 400, message, translation, params });

/**
 * Accepts only a profile photo sent as `data:<mimetype>;base64,<payload>` with a PNG, JPEG or WebP
 * image: SVG is refused on purpose (it can carry script), the payload must be strict base64, its
 * decoded size at most `IAM_AVATAR_MAX_BYTES`, and its first bytes must match the declared type.
 * Every refusal is a 400 carrying `statusCode`, `message`, `translation` and `params`.
 */
export function iamAssertValidAvatarDataUri(value: string): void {
  if (value.length > MAX_DATA_URI_LENGTH) {
    throw value.startsWith('data:')
      ? refuse('iam.error.avatarTooLarge', 'The avatar exceeds the maximum size', {
          maxBytes: IAM_AVATAR_MAX_BYTES,
        })
      : refuse('iam.error.avatarMalformed', 'The avatar must be a base64 image data URI');
  }

  const match = DATA_URI_PATTERN.exec(value);
  if (!match) {
    throw refuse('iam.error.avatarMalformed', 'The avatar must be a base64 image data URI');
  }

  const [, mimetype, payload] = match;

  if (!Object.hasOwn(SIGNATURE_CHECKS, mimetype)) {
    throw refuse('iam.error.avatarInvalidType', `The avatar type ${mimetype} is not allowed`, {
      mimetype,
    });
  }

  const malformedPayload = () =>
    refuse('iam.error.avatarMalformed', 'The avatar payload is not valid base64');
  if (payload.length % 4 !== 0 || !BASE64_PATTERN.test(payload)) throw malformedPayload();

  // Node's decoder is lenient (it accepts non-zero trailing bits); the round trip makes it strict.
  const bytes = Buffer.from(payload, 'base64');
  if (bytes.toString('base64') !== payload) throw malformedPayload();

  if (bytes.length > IAM_AVATAR_MAX_BYTES) {
    throw refuse('iam.error.avatarTooLarge', 'The avatar exceeds the maximum size', {
      maxBytes: IAM_AVATAR_MAX_BYTES,
    });
  }

  if (!SIGNATURE_CHECKS[mimetype](bytes)) {
    throw refuse(
      'iam.error.avatarContentMismatch',
      `The avatar content does not match its declared type ${mimetype}`,
    );
  }
}
