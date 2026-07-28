"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ImageManager = void 0;
const exif_reader_1 = __importDefault(require("exif-reader"));
const node_path_1 = require("node:path");
const sharp_1 = __importDefault(require("sharp"));
class ImageManager {
    static async dimensions(path) {
        const metadata = await (0, sharp_1.default)(path).metadata();
        return {
            width: metadata.width,
            height: metadata.height,
        };
    }
    // allow read exif from absolute file path or exif buffer
    static async exif(prop) {
        const buffer = prop instanceof Buffer ? prop : (await (0, sharp_1.default)(prop).metadata()).exif;
        if (!buffer)
            return null;
        try {
            return (0, exif_reader_1.default)(buffer);
        }
        catch (_error) {
            return null;
        }
    }
    static isImageMime(mime) {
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
    static loadImage(path) {
        return (0, sharp_1.default)(path);
    }
    static changeFormat(image, format, options) {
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
    static crop(image, region) {
        return image.extract(region);
    }
    static resize(image, width, height, options) {
        return image.resize(width, height, options);
    }
    static cropAttachment(attachment, attachmentFamily, crop) {
        const image = (0, sharp_1.default)((0, node_path_1.join)(attachment.library.pathname, attachment.library.filename));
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
        }
        else {
            // resize al tamaño indicado en el
        }
        // salvamos la imagen
        image.toFile('output.webp', (_err, _info) => {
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
exports.ImageManager = ImageManager;
//# sourceMappingURL=image-manager.js.map