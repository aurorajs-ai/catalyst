"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_events_1 = require("node:events");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const fs_1 = require("./fs");
jest.mock('node:fs', () => ({
    createWriteStream: jest.fn(),
    unlink: jest.fn(),
}));
describe('Fs', () => {
    const originalEnv = { ...process.env };
    beforeEach(() => {
        process.env.STORAGE_ACCOUNT_PUBLIC_PATH = 'public/storage';
        process.env.STORAGE_ACCOUNT_URL = 'https://cdn.example.com';
    });
    afterEach(() => {
        process.env = { ...originalEnv };
    });
    describe('storagePublicBasePath', () => {
        test('returns absolute path using cwd and STORAGE_ACCOUNT_PUBLIC_PATH', () => {
            const result = fs_1.Fs.storagePublicBasePath();
            expect(result).toBe((0, node_path_1.join)(process.cwd(), 'public/storage'));
        });
    });
    describe('storagePublicBaseURL', () => {
        test('returns URL combining STORAGE_ACCOUNT_URL and STORAGE_ACCOUNT_PUBLIC_PATH', () => {
            const result = fs_1.Fs.storagePublicBaseURL();
            expect(result).toBe('https://cdn.example.com/public/storage');
        });
    });
    describe('storagePublicAbsoluteDirectoryPath', () => {
        test('joins base path with relative segments', () => {
            const result = fs_1.Fs.storagePublicAbsoluteDirectoryPath(['images', 'avatars']);
            expect(result).toBe((0, node_path_1.join)(process.cwd(), 'public/storage', 'images', 'avatars'));
        });
        test('handles single segment', () => {
            const result = fs_1.Fs.storagePublicAbsoluteDirectoryPath(['uploads']);
            expect(result).toBe((0, node_path_1.join)(process.cwd(), 'public/storage', 'uploads'));
        });
        test('handles empty segments array', () => {
            const result = fs_1.Fs.storagePublicAbsoluteDirectoryPath([]);
            expect(result).toBe((0, node_path_1.join)(process.cwd(), 'public/storage'));
        });
    });
    describe('storagePublicAbsoluteDirectoryURL', () => {
        test('joins base URL with relative segments using /', () => {
            const result = fs_1.Fs.storagePublicAbsoluteDirectoryURL(['images', 'avatars']);
            expect(result).toBe('https://cdn.example.com/public/storage/images/avatars');
        });
        test('handles single segment', () => {
            const result = fs_1.Fs.storagePublicAbsoluteDirectoryURL(['uploads']);
            expect(result).toBe('https://cdn.example.com/public/storage/uploads');
        });
    });
    describe('storagePublicAbsolutePath', () => {
        test('returns absolute file path with segments and filename', () => {
            const result = fs_1.Fs.storagePublicAbsolutePath(['images', 'avatars'], 'photo.jpg');
            expect(result).toBe((0, node_path_1.join)(process.cwd(), 'public/storage', 'images', 'avatars', 'photo.jpg'));
        });
        test('handles empty segments with just filename', () => {
            const result = fs_1.Fs.storagePublicAbsolutePath([], 'file.txt');
            expect(result).toBe((0, node_path_1.join)(process.cwd(), 'public/storage', 'file.txt'));
        });
    });
    describe('storagePublicAbsoluteURL', () => {
        test('returns absolute URL with segments and filename', () => {
            const result = fs_1.Fs.storagePublicAbsoluteURL(['images', 'avatars'], 'photo.jpg');
            expect(result).toBe('https://cdn.example.com/public/storage/images/avatars/photo.jpg');
        });
        test('handles single segment', () => {
            const result = fs_1.Fs.storagePublicAbsoluteURL(['docs'], 'readme.pdf');
            expect(result).toBe('https://cdn.example.com/public/storage/docs/readme.pdf');
        });
    });
    describe('storagePublicRelativeURL', () => {
        test('returns relative URL with segments and filename', () => {
            const result = fs_1.Fs.storagePublicRelativeURL(['images', 'avatars'], 'photo.jpg');
            expect(result).toBe('images/avatars/photo.jpg');
        });
        test('handles single segment', () => {
            const result = fs_1.Fs.storagePublicRelativeURL(['uploads'], 'file.txt');
            expect(result).toBe('uploads/file.txt');
        });
        test('does not include base URL or base path', () => {
            const result = fs_1.Fs.storagePublicRelativeURL(['a', 'b'], 'c.png');
            expect(result).not.toContain('https://');
            expect(result).not.toContain(process.cwd());
            expect(result).toBe('a/b/c.png');
        });
    });
    describe('getRelativePathSegments', () => {
        test('returns provided segments when non-empty', () => {
            const result = fs_1.Fs.getRelativePathSegments(['images', 'avatars']);
            expect(result).toEqual(['images', 'avatars']);
        });
        test('returns default segments when array is empty', () => {
            const result = fs_1.Fs.getRelativePathSegments([]);
            expect(result).toEqual(['tmp']);
        });
        test('returns custom default when array is empty and default is provided', () => {
            const result = fs_1.Fs.getRelativePathSegments([], ['uploads', 'pending']);
            expect(result).toEqual(['uploads', 'pending']);
        });
        test('returns provided segments even if default is given', () => {
            const result = fs_1.Fs.getRelativePathSegments(['docs'], ['fallback']);
            expect(result).toEqual(['docs']);
        });
    });
    describe('storageStream', () => {
        test('resolves when the write stream finishes', async () => {
            const writeStream = new node_events_1.EventEmitter();
            node_fs_1.createWriteStream.mockReturnValue(writeStream);
            const readable = new node_events_1.EventEmitter();
            readable.pipe = jest.fn();
            const promise = fs_1.Fs.storageStream('/tmp/test.txt', readable);
            writeStream.emit('finish');
            await expect(promise).resolves.toBeUndefined();
            expect(node_fs_1.createWriteStream).toHaveBeenCalledWith('/tmp/test.txt');
            expect(readable.pipe).toHaveBeenCalledWith(writeStream);
        });
        test('rejects and removes file on write stream error', async () => {
            const writeStream = new node_events_1.EventEmitter();
            node_fs_1.createWriteStream.mockReturnValue(writeStream);
            node_fs_1.unlink.mockImplementation((_path, cb) => cb());
            const readable = new node_events_1.EventEmitter();
            readable.pipe = jest.fn();
            const promise = fs_1.Fs.storageStream('/tmp/test.txt', readable);
            const error = new Error('disk full');
            writeStream.emit('error', error);
            await expect(promise).rejects.toBe(error);
            expect(node_fs_1.unlink).toHaveBeenCalledWith('/tmp/test.txt', expect.any(Function));
        });
        test('destroys write stream on readable stream error', () => {
            const writeStream = new node_events_1.EventEmitter();
            writeStream.destroy = jest.fn();
            node_fs_1.createWriteStream.mockReturnValue(writeStream);
            const readable = new node_events_1.EventEmitter();
            readable.pipe = jest.fn();
            void fs_1.Fs.storageStream('/tmp/test.txt', readable);
            const error = new Error('upstream failure');
            readable.emit('error', error);
            expect(writeStream.destroy).toHaveBeenCalledWith(error);
        });
    });
});
//# sourceMappingURL=fs.spec.js.map