import { BadRequestException } from '@nestjs/common';
import {
  IAM_AVATAR_MAX_BYTES,
  iamAssertValidAvatarDataUri,
} from './iam-assert-valid-avatar-data-uri.function.js';

// Real 8x8 images (encoded by sips / cwebp), not hand-forged magic numbers.
const PNG_B64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR4nGM4YWSEFTEMLQkAc/tLAZi7j8gAAAAASUVORK5CYII=';
const JPEG_B64 =
  '/9j/4AAQSkZJRgABAQAASABIAAD/4QBMRXhpZgAATU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAAACKADAAQAAAABAAAACAAAAAD/7QA4UGhvdG9zaG9wIDMuMAA4QklNBAQAAAAAAAA4QklNBCUAAAAAABDUHYzZjwCyBOmACZjs+EJ+/8AAEQgACAAIAwEiAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAECdwABAgMRBAUhMQYSQVEHYXETIjKBCBRCkaGxwQkjM1LwFWJy0QoWJDThJfEXGBkaJicoKSo1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoKDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uLj5OXm5+jp6vLz9PX29/j5+v/bAEMAAgICAgICAwICAwUDAwMFBgUFBQUGCAYGBgYGCAoICAgICAgKCgoKCgoKCgwMDAwMDA4ODg4ODw8PDw8PDw8PD//bAEMBAgICBAQEBwQEBxALCQsQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEP/dAAQAAf/aAAwDAQACEQMRAD8A+e6KKK/Gz/Sw/9k=';
const WEBP_B64 =
  'UklGRjgAAABXRUJQVlA4ICwAAACQAQCdASoIAAgAAgA0JaACdLoAA5gA/u3O39ahGHM5v/rgP/nAf/OA/lYAAA==';

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const dataUri = (mimetype: string, base64: string): string => `data:${mimetype};base64,${base64}`;

/** A buffer of exactly `size` bytes that starts with the PNG signature (content past it is filler). */
const pngOfSize = (size: number): string =>
  dataUri('image/png', Buffer.concat([PNG_SIGNATURE, Buffer.alloc(size - 8)]).toString('base64'));

/** Runs `fn` and returns the thrown value, failing the test when nothing is thrown. */
const refusal = (fn: () => void): BadRequestException => {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(BadRequestException);
    return error as BadRequestException;
  }
  throw new Error('expected the avatar to be refused, but it was accepted');
};

const expectRefused = (
  value: string,
  translation: string,
  params: Record<string, unknown> = {},
) => {
  const error = refusal(() => iamAssertValidAvatarDataUri(value));

  expect(error.getStatus()).toBe(400);
  expect(error.getResponse()).toEqual({
    statusCode: 400,
    message: expect.any(String),
    translation,
    params,
  });
};

describe('iamAssertValidAvatarDataUri', () => {
  describe('accepted images', () => {
    it.each([
      ['image/png', PNG_B64],
      ['image/jpeg', JPEG_B64],
      ['image/webp', WEBP_B64],
    ])('accepts a real %s image', (mimetype, base64) => {
      expect(() => iamAssertValidAvatarDataUri(dataUri(mimetype, base64))).not.toThrow();
    });
  });

  describe('type allowlist', () => {
    it('refuses SVG, which can carry script, and reports the mimetype', () => {
      const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>').toString('base64');

      expectRefused(dataUri('image/svg+xml', svg), 'iam.error.avatarInvalidType', {
        mimetype: 'image/svg+xml',
      });
    });

    it.each(['image/gif', 'application/pdf', 'text/plain', 'image/x-unknown'])(
      'refuses %s',
      (mimetype) => {
        expectRefused(dataUri(mimetype, PNG_B64), 'iam.error.avatarInvalidType', { mimetype });
      },
    );
  });

  describe('content must match the declared type', () => {
    it('refuses a PNG label on JPEG bytes', () => {
      expectRefused(dataUri('image/png', JPEG_B64), 'iam.error.avatarContentMismatch');
    });

    it('refuses a JPEG label on WebP bytes', () => {
      expectRefused(dataUri('image/jpeg', WEBP_B64), 'iam.error.avatarContentMismatch');
    });

    it('refuses a WebP label on PNG bytes', () => {
      expectRefused(dataUri('image/webp', PNG_B64), 'iam.error.avatarContentMismatch');
    });

    it('refuses a WebP label on a RIFF container that is not WEBP (offset 8 is checked)', () => {
      const wave = Buffer.from('RIFF\x24\x00\x00\x00WAVEfmt ', 'latin1').toString('base64');

      expectRefused(dataUri('image/webp', wave), 'iam.error.avatarContentMismatch');
    });
  });

  describe('size limit', () => {
    it('accepts exactly 65 536 decoded bytes', () => {
      expect(IAM_AVATAR_MAX_BYTES).toBe(65_536);
      expect(() => iamAssertValidAvatarDataUri(pngOfSize(65_536))).not.toThrow();
    });

    it('refuses 65 537 decoded bytes and reports the limit', () => {
      expectRefused(pngOfSize(65_537), 'iam.error.avatarTooLarge', { maxBytes: 65_536 });
    });

    it('refuses an oversized string without decoding it', () => {
      const decode = vi.spyOn(Buffer, 'from');
      const huge = `data:image/png;base64,${'A'.repeat(300_000)}`;

      expectRefused(huge, 'iam.error.avatarTooLarge', { maxBytes: 65_536 });
      expect(decode).not.toHaveBeenCalled();
    });
  });

  describe('malformed input', () => {
    it.each([
      ['a URL', 'https://example.com/a.png'],
      ['an empty string', ''],
      ['a data URI that is not base64', 'data:image/png,iVBORw0KGgo='],
      ['an empty payload', 'data:image/png;base64,'],
      ['characters outside the base64 alphabet', dataUri('image/png', 'iVBO@@@@')],
      ['a payload whose length is not a multiple of four', dataUri('image/png', 'iVBORw0KGgo')],
      ['misplaced padding', dataUri('image/png', 'iVBO=w0K')],
      ['excess padding', dataUri('image/png', 'iVBORw0KG===')],
      ['whitespace inside the payload', dataUri('image/png', 'iVBO Rw0K')],
      ['non-canonical base64 (does not round-trip)', dataUri('image/png', 'iVBORw0KGgp=')],
    ])('refuses %s', (_label, value) => {
      expectRefused(value, 'iam.error.avatarMalformed');
    });
  });
});
