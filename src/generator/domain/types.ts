/**
 * Shared utility types for the generator domain layer.
 *
 * Mirrors the `@aurora/types` utility surface used across the
 * aurora-catalyst frontend, so const-as-type definitions in the CLI
 * read the same way as in generated code.
 */

/**
 * Extracts the union of all values from a const object.
 *
 * @example
 * const STATUS = { ACTIVE: 'ACTIVE', INACTIVE: 'INACTIVE' } as const;
 * type Status = ValueOf<typeof STATUS>; // 'ACTIVE' | 'INACTIVE'
 */
export type ValueOf<T> = T[keyof T];
