import validate from 'uuid-validate';
import { uuid } from '../functions/index.js';

/**
 * Utility class for UUID generation and validation.
 */
export class Uuid {
  /**
   * Validates whether a string is a valid UUID.
   *
   * @param uuid - The string to validate.
   * @returns `true` if the string is a valid UUID, `false` otherwise.
   */
  static validate(uuid: string): boolean {
    return validate(uuid);
  }

  /**
   * Generates a UUID.
   *
   * - Without `seed`: generates a random UUID v4.
   * - With `seed`: generates a deterministic UUID v5 based on the seed,
   *   meaning the same seed always produces the same UUID.
   *
   * @param seed - Optional seed string for deterministic UUID v5 generation.
   * @returns The generated UUID string.
   */
  static generate(seed?: string): string {
    return uuid(seed);
  }
}
