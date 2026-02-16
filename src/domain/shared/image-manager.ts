import exifReader from 'exif-reader';
import { join } from 'node:path';
import sharp from 'sharp';

export class ImageManager {
  static async dimensions(
    path: string,
  ): Promise<{ width: number; height: number }> {
    const metadata = await sharp(path).metadata();

    return {
      width: metadata.width,
      height: metadata.height,
    };
  }

  // allow read exif from absolute file path or exif buffer
  static async exif(prop: string | Buffer) {
    const buffer =
      prop instanceof Buffer ? prop : (await sharp(prop).metadata()).exif;

    if (!buffer) return null;

    try {
      return exifReader(buffer);
    } catch (error) {
      return null;
    }
  }

  static isImageMime(mime: string): boolean {
    switch (mime) {
      case 'image/gif':
      case 'image/jpeg':
      case 'image/pjpeg':
      case 'image/png':
      case 'image/svg+xml':
        return true;
        break;
      default:
        return false;
    }
  }

  static async loadImage(path: string): Promise<sharp.Sharp> {
    return await sharp(path);
  }

  static changeFormat(
    image: sharp.Sharp,
    format: string,
    options?: sharp.PngOptions | sharp.JpegOptions,
  ): sharp.Sharp {
    switch (format) {
      case 'jpeg':
      case 'jpg':
        return image.jpeg(options);
      case 'png':
        return image.png(options);
      default:
        return image;
    }
  }

  static crop(image: sharp.Sharp, region: sharp.Region): sharp.Sharp {
    return image.extract(region);
  }

  static resize(
    image: sharp.Sharp,
    width?: number | null,
    height?: number | null,
    options?: sharp.ResizeOptions,
  ): sharp.Sharp {
    return image.resize(width, height, options);
  }

  static cropAttachment(attachment: any, attachmentFamily: any, crop: any) {
    const image = sharp(
      join(attachment.library.pathname, attachment.library.filename),
    );

    // TODO IGUALAR TIPOS SERGÚN MIME
    // set image format from attachment family (jpg, png, gif, etc.)
    if (attachmentFamily.format.toLowerCase() !== attachment.extension) {
      image.jpeg({
        quality: attachmentFamily.quality,
      });

      // change data from attachment object
      // attachment.extension = 'jpeg'
      // etc ...
    }

    // crop image
    image.extract({
      left: crop.x,
      top: crop.y,
      width: crop.width,
      height: crop.height,
    });

    // TODO, VALIDAR ESTO
    // resize image
    if (attachmentFamily.width === null || attachmentFamily.height === null) {
      // resize al tamaño del attachment family
    } else {
      // resize al tamaño indicado en el
    }

    // salvamos la imagen
    image.toFile('output.webp', (err, info) => {
      /**/
    });

    // get new properties from image cropped
    // attachment.with = info.width

    return {
      attachment: '',
      attachmentFamily: '',
      crop: 'crop',
    };
  }
}
