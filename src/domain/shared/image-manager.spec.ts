import sharp from 'sharp';
import { ImageManager } from './image-manager';

describe('ImageManager', () => {
  describe('isImageMime', () => {
    test('returns true for image/gif', () => {
      expect(ImageManager.isImageMime('image/gif')).toBe(true);
    });

    test('returns true for image/jpeg', () => {
      expect(ImageManager.isImageMime('image/jpeg')).toBe(true);
    });

    test('returns true for image/pjpeg', () => {
      expect(ImageManager.isImageMime('image/pjpeg')).toBe(true);
    });

    test('returns true for image/png', () => {
      expect(ImageManager.isImageMime('image/png')).toBe(true);
    });

    test('returns true for image/svg+xml', () => {
      expect(ImageManager.isImageMime('image/svg+xml')).toBe(true);
    });

    test('returns false for image/webp', () => {
      expect(ImageManager.isImageMime('image/webp')).toBe(false);
    });

    test('returns false for application/pdf', () => {
      expect(ImageManager.isImageMime('application/pdf')).toBe(false);
    });

    test('returns false for text/plain', () => {
      expect(ImageManager.isImageMime('text/plain')).toBe(false);
    });

    test('returns false for empty string', () => {
      expect(ImageManager.isImageMime('')).toBe(false);
    });

    test('returns false for video/mp4', () => {
      expect(ImageManager.isImageMime('video/mp4')).toBe(false);
    });
  });

  describe('dimensions', () => {
    test('returns width and height from a generated image buffer', async () => {
      // create a 100x50 red PNG in memory
      const buffer = await sharp({
        create: { width: 100, height: 50, channels: 3, background: '#ff0000' },
      })
        .png()
        .toBuffer();

      const tmpPath = '/tmp/test-dimensions.png';
      const fs = await import('node:fs/promises');
      await fs.writeFile(tmpPath, buffer);

      const result = await ImageManager.dimensions(tmpPath);
      expect(result.width).toBe(100);
      expect(result.height).toBe(50);

      await fs.unlink(tmpPath);
    });
  });

  describe('loadImage', () => {
    test('returns a sharp instance for a valid image', async () => {
      const buffer = await sharp({
        create: { width: 10, height: 10, channels: 3, background: '#000' },
      })
        .png()
        .toBuffer();

      const fs = await import('node:fs/promises');
      const tmpPath = '/tmp/test-load.png';
      await fs.writeFile(tmpPath, buffer);

      const image = await ImageManager.loadImage(tmpPath);
      const metadata = await image.metadata();
      expect(metadata.width).toBe(10);
      expect(metadata.height).toBe(10);

      await fs.unlink(tmpPath);
    });
  });

  describe('changeFormat', () => {
    test('converts to jpeg format', async () => {
      const image = sharp({
        create: { width: 10, height: 10, channels: 3, background: '#000' },
      }).png();

      const result = ImageManager.changeFormat(image, 'jpeg');
      const metadata = await result.toBuffer().then((b) => sharp(b).metadata());
      expect(metadata.format).toBe('jpeg');
    });

    test('converts to png format', async () => {
      const image = sharp({
        create: { width: 10, height: 10, channels: 3, background: '#000' },
      }).jpeg();

      const result = ImageManager.changeFormat(image, 'png');
      const metadata = await result.toBuffer().then((b) => sharp(b).metadata());
      expect(metadata.format).toBe('png');
    });

    test('handles jpg alias (same as jpeg)', async () => {
      const image = sharp({
        create: { width: 10, height: 10, channels: 3, background: '#000' },
      }).png();

      const result = ImageManager.changeFormat(image, 'jpg');
      const metadata = await result.toBuffer().then((b) => sharp(b).metadata());
      expect(metadata.format).toBe('jpeg');
    });

    test('returns original image for unknown format', () => {
      const image = sharp({
        create: { width: 10, height: 10, channels: 3, background: '#000' },
      });

      const result = ImageManager.changeFormat(image, 'bmp');
      expect(result).toBe(image);
    });
  });

  describe('crop', () => {
    test('extracts a region from an image', async () => {
      const image = sharp({
        create: { width: 100, height: 100, channels: 3, background: '#ff0000' },
      }).png();

      const cropped = ImageManager.crop(image, {
        left: 10,
        top: 10,
        width: 50,
        height: 30,
      });

      const metadata = await cropped
        .toBuffer()
        .then((b) => sharp(b).metadata());
      expect(metadata.width).toBe(50);
      expect(metadata.height).toBe(30);
    });
  });

  describe('resize', () => {
    test('resizes an image to specified width and height', async () => {
      const image = sharp({
        create: { width: 100, height: 100, channels: 3, background: '#000' },
      }).png();

      const resized = ImageManager.resize(image, 50, 25);
      const metadata = await resized
        .toBuffer()
        .then((b) => sharp(b).metadata());
      expect(metadata.width).toBe(50);
      expect(metadata.height).toBe(25);
    });

    test('resizes with only width (proportional height)', async () => {
      const image = sharp({
        create: { width: 200, height: 100, channels: 3, background: '#000' },
      }).png();

      const resized = ImageManager.resize(image, 100, null);
      const metadata = await resized
        .toBuffer()
        .then((b) => sharp(b).metadata());
      expect(metadata.width).toBe(100);
      expect(metadata.height).toBe(50);
    });

    test('resizes with only height (proportional width)', async () => {
      const image = sharp({
        create: { width: 200, height: 100, channels: 3, background: '#000' },
      }).png();

      const resized = ImageManager.resize(image, null, 50);
      const metadata = await resized
        .toBuffer()
        .then((b) => sharp(b).metadata());
      expect(metadata.width).toBe(100);
      expect(metadata.height).toBe(50);
    });
  });

  describe('exif', () => {
    test('returns null when image has no EXIF data', async () => {
      const buffer = await sharp({
        create: { width: 10, height: 10, channels: 3, background: '#000' },
      })
        .png()
        .toBuffer();

      const fs = await import('node:fs/promises');
      const tmpPath = '/tmp/test-no-exif.png';
      await fs.writeFile(tmpPath, buffer);

      const result = await ImageManager.exif(tmpPath);
      expect(result).toBeNull();

      await fs.unlink(tmpPath);
    });

    test('returns null for invalid buffer', async () => {
      const result = await ImageManager.exif(Buffer.from('not-exif-data'));
      expect(result).toBeNull();
    });
  });
});
