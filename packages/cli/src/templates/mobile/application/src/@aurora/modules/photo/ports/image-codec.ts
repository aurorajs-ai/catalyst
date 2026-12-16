export interface PhotoSize {
  width: number;
  height: number;
}

export interface DecodedImage extends PhotoSize {
  /** Draws the image at `size` and encodes it as JPEG. */
  toJpeg(size: PhotoSize, quality: number): Promise<Blob>;
  close(): void;
}

/** Reads and writes pixels. Its size is the one the user sees: the orientation is already applied. */
export abstract class ImageCodec {
  /** Rejects when the bytes are not an image this platform can read. */
  abstract decode(blob: Blob): Promise<DecodedImage>;
}
