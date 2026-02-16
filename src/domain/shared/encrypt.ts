import * as crypto from 'node:crypto';
declare const Buffer: any;

export class Encrypt {
  /**
   * Encrypts the given data using SHA-1.
   * @param data The data to encrypt.
   * @returns The SHA-1 hash of the data.
   */
  public static sha1(data: string): string {
    const generator = crypto.createHash('sha1');
    generator.update(data);

    return generator.digest('hex');
  }

  /**
   * Encodes the given data to Base64 format.
   * @param data The data to encode.
   * @returns The Base64 encoded string.
   */
  public static base64Encode(data: string): string {
    return Buffer.from(data).toString('base64');
  }

  /**
   * Decodes the given Base64 encoded data.
   * @param data The Base64 encoded string to decode.
   * @returns The decoded string.
   */
  public static base64Decode(data: string): string {
    return Buffer.from(data, 'base64').toString('utf-8');
  }
}
