import { parse } from 'dotenv';

const OAUTH_KEYS = ['OAUTH_PRIVATE_KEY', 'OAUTH_PUBLIC_KEY'];
const DATABASE_KEYS = [
  'DATABASE_HOST',
  'DATABASE_PORT',
  'DATABASE_USER',
  'DATABASE_PASSWORD',
  'DATABASE_SCHEMA',
];
const REDIS_KEYS = ['REDIS_HOST', 'REDIS_PORT', 'REDIS_PASSWORD'];

/**
 * The variables the CLI derives for a backend: the OAuth key contents always,
 * and the resource ones only when their resource is declared. Without the
 * declaration the key is the developer's (an external database or cache).
 */
export function cliOwnedKeys(declared: {
  database: boolean;
  redis: boolean;
}): string[] {
  return [
    ...OAUTH_KEYS,
    ...(declared.database ? DATABASE_KEYS : []),
    ...(declared.redis ? REDIS_KEYS : []),
  ];
}

/**
 * Parses the decrypted file. A key the CLI owns is an error, not an override:
 * the mistake is born in the file, and the developer would believe their value
 * is used. Only key names are reported, never values.
 */
export function parseRuntimeConfig(options: {
  content: string;
  /** Path shown in the error, as the developer knows the encrypted file. */
  file: string;
  owned: string[];
}): Record<string, string> {
  const parsed = parse(options.content);
  const collisions = options.owned.filter((key) => key in parsed);

  if (collisions.length > 0) {
    throw new Error(
      `${options.file} declares ${collisions.join(', ')}, which the CLI sets itself for this environment. Remove ${collisions.length === 1 ? 'it' : 'them'} from the file.`,
    );
  }

  return parsed;
}

/** The application's exact variable set: the decrypted file plus what the CLI derives. */
export function buildRuntimeConfig(parts: {
  decrypted: Record<string, string>;
  derived: Record<string, string>;
}): Record<string, string> {
  return { ...parts.decrypted, ...parts.derived };
}
