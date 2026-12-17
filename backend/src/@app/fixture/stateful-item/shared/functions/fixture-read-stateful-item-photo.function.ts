import { BadRequestException } from '@nestjs/common';
import type { Readable } from 'node:stream';

/** Largest photo `resolve` accepts, in bytes. */
export const FIXTURE_STATEFUL_ITEM_PHOTO_MAX_BYTES = 10 * 1024 * 1024;

/**
 * Buffers an upload stream, giving up as soon as it passes the size limit: the transports accept
 * larger files than this operation does, so the limit is enforced here and not after reading it all.
 */
export async function fixtureReadStatefulItemPhoto(stream: Readable): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;

  for await (const chunk of stream) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;

    if (size > FIXTURE_STATEFUL_ITEM_PHOTO_MAX_BYTES) {
      stream.destroy();
      throw new BadRequestException(
        `The photo exceeds the maximum size of ${FIXTURE_STATEFUL_ITEM_PHOTO_MAX_BYTES} bytes.`,
      );
    }

    chunks.push(buffer);
  }

  return Buffer.concat(chunks);
}
