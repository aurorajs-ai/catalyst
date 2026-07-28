/**
 * Utility class for file-system and storage URL operations.
 * Provides helpers to build absolute/relative paths and URLs
 * for the public storage area, and to pipe readable streams to disk.
 */
export declare class Fs {
    /**
     * Returns the absolute directory path for a public storage subdirectory.
     *
     * @param relativePathSegments - Path segments relative to the public storage root.
     * @returns Absolute filesystem path.
     */
    static storagePublicAbsoluteDirectoryPath(relativePathSegments: string[]): string;
    /**
     * Returns the absolute URL for a public storage subdirectory.
     *
     * @param relativePathSegments - Path segments relative to the public storage root.
     * @returns Absolute URL string.
     */
    static storagePublicAbsoluteDirectoryURL(relativePathSegments: string[]): string;
    /**
     * Returns the absolute filesystem path for a file in public storage.
     *
     * @param relativePathSegments - Directory segments relative to the public storage root.
     * @param filename - Target filename.
     * @returns Absolute filesystem path including the filename.
     */
    static storagePublicAbsolutePath(relativePathSegments: string[], filename: string): string;
    /**
     * Returns the absolute URL for a file in public storage.
     *
     * @param relativePathSegments - Directory segments relative to the public storage root.
     * @param filename - Target filename.
     * @returns Absolute URL string including the filename.
     */
    static storagePublicAbsoluteURL(relativePathSegments: string[], filename: string): string;
    /**
     * Returns the absolute base path for public storage,
     * built from `process.cwd()` and the `STORAGE_ACCOUNT_PUBLIC_PATH` env var.
     */
    static storagePublicBasePath(): string;
    /**
     * Returns the base URL for public storage,
     * built from `STORAGE_ACCOUNT_URL` and `STORAGE_ACCOUNT_PUBLIC_PATH` env vars.
     */
    static storagePublicBaseURL(): string;
    /**
     * Returns a relative URL (no host/base) for a file in public storage.
     *
     * @param relativePathSegments - Directory segments.
     * @param filename - Target filename.
     * @returns Relative URL string.
     */
    static storagePublicRelativeURL(relativePathSegments: string[], filename: string): string;
    /**
     * Normalizes relative path segments, falling back to a default
     * when the provided array is empty or not an array.
     *
     * @param relativePathSegments - Segments to validate.
     * @param defaultRelativePathSegments - Fallback segments (defaults to `['tmp']`).
     * @returns The original segments if non-empty, otherwise the default.
     */
    static getRelativePathSegments(relativePathSegments: string[], defaultRelativePathSegments?: string[]): string[];
    /**
     * Pipes a readable stream to a file on disk. Cleans up the partially
     * written file on error and propagates stream errors.
     *
     * @param path - Destination file path or URL.
     * @param stream - Readable stream to consume.
     * @returns Resolves when the write finishes; rejects on error.
     */
    static storageStream(path: string | URL, stream: any): Promise<void>;
}
//# sourceMappingURL=fs.d.ts.map