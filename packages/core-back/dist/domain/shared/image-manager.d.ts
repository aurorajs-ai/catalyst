import exifReader from 'exif-reader';
import sharp from 'sharp';
export declare class ImageManager {
    static dimensions(path: string): Promise<{
        width: number;
        height: number;
    }>;
    static exif(prop: string | Buffer): Promise<exifReader.Exif | null>;
    static isImageMime(mime: string): boolean;
    static loadImage(path: string): sharp.Sharp;
    static changeFormat(image: sharp.Sharp, format: string, options?: sharp.PngOptions | sharp.JpegOptions): sharp.Sharp;
    static crop(image: sharp.Sharp, region: sharp.Region): sharp.Sharp;
    static resize(image: sharp.Sharp, width?: number | null, height?: number | null, options?: sharp.ResizeOptions): sharp.Sharp;
    static cropAttachment(attachment: any, attachmentFamily: any, crop: any): {
        attachment: string;
        attachmentFamily: string;
        crop: string;
    };
}
//# sourceMappingURL=image-manager.d.ts.map