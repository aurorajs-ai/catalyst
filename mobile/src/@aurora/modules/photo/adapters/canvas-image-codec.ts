import { DecodedImage, ImageCodec, PhotoSize } from '../ports/image-codec';

/**
 * Decodes with the web view and encodes through a canvas. `from-image` applies the EXIF
 * orientation while decoding, so the size it reports is the one the user sees and the JPEG it
 * writes is upright. A format the web view cannot decode (HEIC on some devices) rejects.
 */
export class CanvasImageCodec extends ImageCodec {
  constructor(private readonly document: Document) {
    super();
  }

  override async decode(blob: Blob): Promise<DecodedImage> {
    const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
    return {
      width: bitmap.width,
      height: bitmap.height,
      toJpeg: (size, quality) => this.encode(bitmap, size, quality),
      close: () => bitmap.close(),
    };
  }

  private encode(bitmap: ImageBitmap, size: PhotoSize, quality: number): Promise<Blob> {
    const canvas = this.document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext('2d');
    if (!context) return Promise.reject(new Error('A 2D canvas is not available'));
    // JPEG has no transparency: a PNG with an alpha channel would turn black
    context.fillStyle = '#fff';
    context.fillRect(0, 0, size.width, size.height);
    context.drawImage(bitmap, 0, 0, size.width, size.height);
    return new Promise((resolve, reject) =>
      canvas.toBlob(
        (jpeg) => (jpeg ? resolve(jpeg) : reject(new Error('The photo could not be encoded'))),
        'image/jpeg',
        quality,
      ),
    );
  }
}
