"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Fs = void 0;
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
/**
 * Utility class for file-system and storage URL operations.
 * Provides helpers to build absolute/relative paths and URLs
 * for the public storage area, and to pipe readable streams to disk.
 */
class Fs {
    /**
     * Returns the absolute directory path for a public storage subdirectory.
     *
     * @param relativePathSegments - Path segments relative to the public storage root.
     * @returns Absolute filesystem path.
     */
    static storagePublicAbsoluteDirectoryPath(relativePathSegments) {
        return (0, node_path_1.join)(Fs.storagePublicBasePath(), ...relativePathSegments);
    }
    /**
     * Returns the absolute URL for a public storage subdirectory.
     *
     * @param relativePathSegments - Path segments relative to the public storage root.
     * @returns Absolute URL string.
     */
    static storagePublicAbsoluteDirectoryURL(relativePathSegments) {
        return `${Fs.storagePublicBaseURL()}/${relativePathSegments.join('/')}`;
    }
    /**
     * Returns the absolute filesystem path for a file in public storage.
     *
     * @param relativePathSegments - Directory segments relative to the public storage root.
     * @param filename - Target filename.
     * @returns Absolute filesystem path including the filename.
     */
    static storagePublicAbsolutePath(relativePathSegments, filename) {
        return (0, node_path_1.join)(Fs.storagePublicBasePath(), ...relativePathSegments, filename);
    }
    /**
     * Returns the absolute URL for a file in public storage.
     *
     * @param relativePathSegments - Directory segments relative to the public storage root.
     * @param filename - Target filename.
     * @returns Absolute URL string including the filename.
     */
    static storagePublicAbsoluteURL(relativePathSegments, filename) {
        return `${Fs.storagePublicAbsoluteDirectoryURL(relativePathSegments)}/${filename}`;
    }
    /**
     * Returns the absolute base path for public storage,
     * built from `process.cwd()` and the `STORAGE_ACCOUNT_PUBLIC_PATH` env var.
     */
    static storagePublicBasePath() {
        return (0, node_path_1.join)(process.cwd(), process.env.STORAGE_ACCOUNT_PUBLIC_PATH);
    }
    /**
     * Returns the base URL for public storage,
     * built from `STORAGE_ACCOUNT_URL` and `STORAGE_ACCOUNT_PUBLIC_PATH` env vars.
     */
    static storagePublicBaseURL() {
        return `${process.env.STORAGE_ACCOUNT_URL}/${process.env.STORAGE_ACCOUNT_PUBLIC_PATH}`;
    }
    /**
     * Returns a relative URL (no host/base) for a file in public storage.
     *
     * @param relativePathSegments - Directory segments.
     * @param filename - Target filename.
     * @returns Relative URL string.
     */
    static storagePublicRelativeURL(relativePathSegments, filename) {
        return `${relativePathSegments.join('/')}/${filename}`;
    }
    /**
     * Normalizes relative path segments, falling back to a default
     * when the provided array is empty or not an array.
     *
     * @param relativePathSegments - Segments to validate.
     * @param defaultRelativePathSegments - Fallback segments (defaults to `['tmp']`).
     * @returns The original segments if non-empty, otherwise the default.
     */
    static getRelativePathSegments(relativePathSegments, defaultRelativePathSegments = ['tmp']) {
        return Array.isArray(relativePathSegments) && relativePathSegments.length > 0
            ? relativePathSegments
            : defaultRelativePathSegments;
    }
    /**
     * Pipes a readable stream to a file on disk. Cleans up the partially
     * written file on error and propagates stream errors.
     *
     * @param path - Destination file path or URL.
     * @param stream - Readable stream to consume.
     * @returns Resolves when the write finishes; rejects on error.
     */
    static storageStream(path, stream) {
        return new Promise((resolve, reject) => {
            // Create a stream to which the upload will be written.
            const writeStream = (0, node_fs_1.createWriteStream)(path);
            // When the upload is fully written, resolve the promise.
            writeStream.on('finish', resolve);
            // If there's an error writing the file, remove the partially written file
            // and reject the promise.
            writeStream.on('error', (error) => {
                (0, node_fs_1.unlink)(path, () => {
                    reject(error);
                });
            });
            // In Node.js <= v13, errors are not automatically propagated between piped
            // streams. If there is an error receiving the upload, destroy the write
            // stream with the corresponding error.
            stream.on('error', (error) => writeStream.destroy(error));
            // Pipe the upload into the write stream.
            stream.pipe(writeStream);
        });
    }
}
exports.Fs = Fs;
//# sourceMappingURL=fs.js.map