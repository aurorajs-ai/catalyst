"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const sharp_1 = __importDefault(require("sharp"));
const image_manager_1 = require("./image-manager");
describe('ImageManager', () => {
    describe('isImageMime', () => {
        test('returns true for image/gif', () => {
            expect(image_manager_1.ImageManager.isImageMime('image/gif')).toBe(true);
        });
        test('returns true for image/jpeg', () => {
            expect(image_manager_1.ImageManager.isImageMime('image/jpeg')).toBe(true);
        });
        test('returns true for image/pjpeg', () => {
            expect(image_manager_1.ImageManager.isImageMime('image/pjpeg')).toBe(true);
        });
        test('returns true for image/png', () => {
            expect(image_manager_1.ImageManager.isImageMime('image/png')).toBe(true);
        });
        test('returns true for image/svg+xml', () => {
            expect(image_manager_1.ImageManager.isImageMime('image/svg+xml')).toBe(true);
        });
        test('returns false for image/webp', () => {
            expect(image_manager_1.ImageManager.isImageMime('image/webp')).toBe(false);
        });
        test('returns false for application/pdf', () => {
            expect(image_manager_1.ImageManager.isImageMime('application/pdf')).toBe(false);
        });
        test('returns false for text/plain', () => {
            expect(image_manager_1.ImageManager.isImageMime('text/plain')).toBe(false);
        });
        test('returns false for empty string', () => {
            expect(image_manager_1.ImageManager.isImageMime('')).toBe(false);
        });
        test('returns false for video/mp4', () => {
            expect(image_manager_1.ImageManager.isImageMime('video/mp4')).toBe(false);
        });
    });
    describe('dimensions', () => {
        test('returns width and height from a generated image buffer', async () => {
            // create a 100x50 red PNG in memory
            const buffer = await (0, sharp_1.default)({
                create: { width: 100, height: 50, channels: 3, background: '#ff0000' },
            })
                .png()
                .toBuffer();
            const tmpPath = '/tmp/test-dimensions.png';
            const fs = await Promise.resolve().then(() => __importStar(require('node:fs/promises')));
            await fs.writeFile(tmpPath, buffer);
            const result = await image_manager_1.ImageManager.dimensions(tmpPath);
            expect(result.width).toBe(100);
            expect(result.height).toBe(50);
            await fs.unlink(tmpPath);
        });
    });
    describe('loadImage', () => {
        test('returns a sharp instance for a valid image', async () => {
            const buffer = await (0, sharp_1.default)({
                create: { width: 10, height: 10, channels: 3, background: '#000' },
            })
                .png()
                .toBuffer();
            const fs = await Promise.resolve().then(() => __importStar(require('node:fs/promises')));
            const tmpPath = '/tmp/test-load.png';
            await fs.writeFile(tmpPath, buffer);
            const image = image_manager_1.ImageManager.loadImage(tmpPath);
            const metadata = await image.metadata();
            expect(metadata.width).toBe(10);
            expect(metadata.height).toBe(10);
            await fs.unlink(tmpPath);
        });
    });
    describe('changeFormat', () => {
        test('converts to jpeg format', async () => {
            const image = (0, sharp_1.default)({
                create: { width: 10, height: 10, channels: 3, background: '#000' },
            }).png();
            const result = image_manager_1.ImageManager.changeFormat(image, 'jpeg');
            const metadata = await result.toBuffer().then((b) => (0, sharp_1.default)(b).metadata());
            expect(metadata.format).toBe('jpeg');
        });
        test('converts to png format', async () => {
            const image = (0, sharp_1.default)({
                create: { width: 10, height: 10, channels: 3, background: '#000' },
            }).jpeg();
            const result = image_manager_1.ImageManager.changeFormat(image, 'png');
            const metadata = await result.toBuffer().then((b) => (0, sharp_1.default)(b).metadata());
            expect(metadata.format).toBe('png');
        });
        test('handles jpg alias (same as jpeg)', async () => {
            const image = (0, sharp_1.default)({
                create: { width: 10, height: 10, channels: 3, background: '#000' },
            }).png();
            const result = image_manager_1.ImageManager.changeFormat(image, 'jpg');
            const metadata = await result.toBuffer().then((b) => (0, sharp_1.default)(b).metadata());
            expect(metadata.format).toBe('jpeg');
        });
        test('returns original image for unknown format', () => {
            const image = (0, sharp_1.default)({
                create: { width: 10, height: 10, channels: 3, background: '#000' },
            });
            const result = image_manager_1.ImageManager.changeFormat(image, 'bmp');
            expect(result).toBe(image);
        });
    });
    describe('crop', () => {
        test('extracts a region from an image', async () => {
            const image = (0, sharp_1.default)({
                create: { width: 100, height: 100, channels: 3, background: '#ff0000' },
            }).png();
            const cropped = image_manager_1.ImageManager.crop(image, {
                left: 10,
                top: 10,
                width: 50,
                height: 30,
            });
            const metadata = await cropped.toBuffer().then((b) => (0, sharp_1.default)(b).metadata());
            expect(metadata.width).toBe(50);
            expect(metadata.height).toBe(30);
        });
    });
    describe('resize', () => {
        test('resizes an image to specified width and height', async () => {
            const image = (0, sharp_1.default)({
                create: { width: 100, height: 100, channels: 3, background: '#000' },
            }).png();
            const resized = image_manager_1.ImageManager.resize(image, 50, 25);
            const metadata = await resized.toBuffer().then((b) => (0, sharp_1.default)(b).metadata());
            expect(metadata.width).toBe(50);
            expect(metadata.height).toBe(25);
        });
        test('resizes with only width (proportional height)', async () => {
            const image = (0, sharp_1.default)({
                create: { width: 200, height: 100, channels: 3, background: '#000' },
            }).png();
            const resized = image_manager_1.ImageManager.resize(image, 100, null);
            const metadata = await resized.toBuffer().then((b) => (0, sharp_1.default)(b).metadata());
            expect(metadata.width).toBe(100);
            expect(metadata.height).toBe(50);
        });
        test('resizes with only height (proportional width)', async () => {
            const image = (0, sharp_1.default)({
                create: { width: 200, height: 100, channels: 3, background: '#000' },
            }).png();
            const resized = image_manager_1.ImageManager.resize(image, null, 50);
            const metadata = await resized.toBuffer().then((b) => (0, sharp_1.default)(b).metadata());
            expect(metadata.width).toBe(100);
            expect(metadata.height).toBe(50);
        });
    });
    describe('exif', () => {
        test('returns null when image has no EXIF data', async () => {
            const buffer = await (0, sharp_1.default)({
                create: { width: 10, height: 10, channels: 3, background: '#000' },
            })
                .png()
                .toBuffer();
            const fs = await Promise.resolve().then(() => __importStar(require('node:fs/promises')));
            const tmpPath = '/tmp/test-no-exif.png';
            await fs.writeFile(tmpPath, buffer);
            const result = await image_manager_1.ImageManager.exif(tmpPath);
            expect(result).toBeNull();
            await fs.unlink(tmpPath);
        });
        test('returns null for invalid buffer', async () => {
            const result = await image_manager_1.ImageManager.exif(Buffer.from('not-exif-data'));
            expect(result).toBeNull();
        });
    });
});
//# sourceMappingURL=image-manager.spec.js.map