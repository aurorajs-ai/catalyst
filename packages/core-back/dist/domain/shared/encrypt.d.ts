export declare class Encrypt {
    /**
     * Encrypts the given data using SHA-1.
     * @param data The data to encrypt.
     * @returns The SHA-1 hash of the data.
     */
    static sha1(data: string): string;
    /**
     * Encodes the given data to Base64 format.
     * @param data The data to encode.
     * @returns The Base64 encoded string.
     */
    static base64Encode(data: string): string;
    /**
     * Decodes the given Base64 encoded data.
     * @param data The Base64 encoded string to decode.
     * @returns The decoded string.
     */
    static base64Decode(data: string): string;
}
//# sourceMappingURL=encrypt.d.ts.map