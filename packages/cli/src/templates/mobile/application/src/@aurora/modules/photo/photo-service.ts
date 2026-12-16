import { ImageCodec, PhotoSize } from './ports/image-codec';
import { PhotoSource } from './ports/photo-source';

export const MAX_PHOTO_SIDE = 1920;
const JPEG_QUALITY = 0.85;

export type PhotoOutcome =
  | { kind: 'photo'; file: File }
  | { kind: 'cancelled' }
  | { kind: 'denied'; source: 'camera' | 'gallery' }
  | { kind: 'unavailable' }
  /** The device gave a file this platform cannot read as an image. */
  | { kind: 'unreadable' };

/** Scales `size` down so its longest side is at most `max`. It never enlarges. */
export function fitWithin(size: PhotoSize, max: number): PhotoSize {
  const longest = Math.max(size.width, size.height);
  if (longest <= max) return { width: size.width, height: size.height };
  const scale = max / longest;
  return {
    width: Math.max(1, Math.min(max, Math.round(size.width * scale))),
    height: Math.max(1, Math.min(max, Math.round(size.height * scale))),
  };
}

/**
 * Takes or chooses a photo and returns it ready to send: JPEG, at most 1920 pixels on its longest
 * side. The server rejects anything that is not JPEG, PNG or WebP, and a device can return HEIC, so
 * every photo is re-encoded.
 */
export class PhotoService {
  constructor(
    private readonly source: PhotoSource,
    private readonly codec: ImageCodec,
  ) {}

  take(): Promise<PhotoOutcome> {
    return this.prepare(this.source.take());
  }

  choose(): Promise<PhotoOutcome> {
    return this.prepare(this.source.choose());
  }

  private async prepare(pending: ReturnType<PhotoSource['take']>): Promise<PhotoOutcome> {
    const raw = await pending;
    if (raw.kind !== 'picked') return raw;

    let image;
    try {
      image = await this.codec.decode(raw.blob);
    } catch {
      return { kind: 'unreadable' };
    }
    try {
      const jpeg = await image.toJpeg(fitWithin(image, MAX_PHOTO_SIDE), JPEG_QUALITY);
      return { kind: 'photo', file: new File([jpeg], 'photo.jpg', { type: 'image/jpeg' }) };
    } finally {
      image.close();
    }
  }
}
