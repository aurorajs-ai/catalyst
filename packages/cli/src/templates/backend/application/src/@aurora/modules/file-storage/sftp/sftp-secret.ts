import { isIP } from 'node:net';

import { FILE_STORAGE_ERROR_CODE, FileStorageError } from '../file-storage.error.js';

export interface SftpSecret {
  host: string;
  port: number;
  // Normalized: no `.`/`..` levels; empty means the home folder of the user.
  basePath: string;
  hostKeyFingerprint: string;
  username: string;
  password: string;
  // Seconds without a server response before an operation fails; not a total duration.
  timeoutSeconds: number;
}

const DEFAULT_PORT = 22;
const MAX_PORT = 65535;
// FileZilla's default inactivity timeout.
const DEFAULT_TIMEOUT_SECONDS = 20;
const MAX_TIMEOUT_SECONDS = 3600;
const HOST_NAME_PATTERN =
  /^(?=.{1,253}$)[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/i;
// What `ssh-keyscan host | ssh-keygen -lf -` prints: sha256 is 32 bytes, 43 base64 characters unpadded.
const HOST_KEY_FINGERPRINT = /^SHA256:[A-Za-z0-9+/]{43}$/;
// eslint-disable-next-line no-control-regex
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/g;
const SEPARATORS = /[\\/]/g;
const DOT_RUNS = /\.{2,}/g;

type Fields = Record<string, unknown>;

// The reason names the offending field, never its value: the secret must not reach an error.
// No prefix: the catalog wraps the reason in its own translated "the secret is not valid" text.
function invalid(reason: string): FileStorageError {
  return new FileStorageError(FILE_STORAGE_ERROR_CODE.INVALID_SECRET, reason);
}

function isRecord(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readRequiredString(source: Fields, field: string, label = field): string {
  const value = source[field];
  if (typeof value !== 'string' || value.length === 0) {
    throw invalid(`"${label}" must be a non-empty string`);
  }
  return value;
}

function readHost(source: Fields): string {
  const host = readRequiredString(source, 'host');
  if (!HOST_NAME_PATTERN.test(host) && isIP(host) === 0) {
    throw invalid('"host" must be a host name or an IP address');
  }
  return host;
}

function readPort(source: Fields): number {
  const port = source['port'] ?? DEFAULT_PORT;
  if (typeof port !== 'number' || !Number.isInteger(port) || port < 1 || port > MAX_PORT) {
    throw invalid(`"port" must be an integer from 1 to ${MAX_PORT}`);
  }
  return port;
}

function readTimeoutSeconds(source: Fields): number {
  const timeout =
    source['timeoutSeconds'] === undefined ? DEFAULT_TIMEOUT_SECONDS : source['timeoutSeconds'];
  if (
    typeof timeout !== 'number' ||
    !Number.isInteger(timeout) ||
    timeout < 1 ||
    timeout > MAX_TIMEOUT_SECONDS
  ) {
    throw invalid(`"timeoutSeconds" must be an integer from 1 to ${MAX_TIMEOUT_SECONDS}`);
  }
  return timeout;
}

function sanitizeLevel(value: string): string {
  const cleaned = value
    .replace(CONTROL_CHARACTERS, '')
    .replace(SEPARATORS, '_')
    .replace(DOT_RUNS, '_')
    .trim();
  return cleaned === '' || cleaned === '.' ? '_' : cleaned;
}

function normalizeBasePath(basePath: string): string {
  const trimmed = basePath.trim();
  const levels = trimmed
    .split('/')
    .map((level) => level.trim())
    .filter((level) => level !== '' && level !== '.' && level !== '..')
    .map(sanitizeLevel);
  const prefix = trimmed.startsWith('/') ? '/' : '';

  return levels.length === 0 ? prefix : `${prefix}${levels.join('/')}`;
}

function readBasePath(source: Fields): string {
  const basePath = source['basePath'] ?? '';
  if (typeof basePath !== 'string') {
    throw invalid('"basePath" must be text');
  }
  return normalizeBasePath(basePath);
}

function readHostKeyFingerprint(source: Fields): string {
  const fingerprint = source['hostKeyFingerprint'];
  if (typeof fingerprint !== 'string' || !HOST_KEY_FINGERPRINT.test(fingerprint)) {
    throw invalid('"hostKeyFingerprint" must have the form SHA256:<43 base64 characters>');
  }
  return fingerprint;
}

function readCredential(source: Fields): { username: string; password: string } {
  const credential = source['credential'];
  if (!isRecord(credential)) {
    throw invalid('"credential" must be an object');
  }
  if (credential['type'] !== 'PASSWORD') {
    throw invalid('"credential.type" must be PASSWORD');
  }
  return {
    username: readRequiredString(credential, 'username', 'credential.username'),
    password: readRequiredString(credential, 'password', 'credential.password'),
  };
}

/** Parses the opaque secret (JSON: host, port, basePath, hostKeyFingerprint, credential, timeoutSeconds). */
export function parseSftpSecret(secret: string): SftpSecret {
  let parsed: unknown;
  try {
    parsed = JSON.parse(secret);
  } catch {
    // No `cause`: the JSON parser's message can quote a fragment of the secret.
    throw invalid('the secret is not valid JSON');
  }
  if (!isRecord(parsed)) {
    throw invalid('the secret must be a JSON object');
  }

  return {
    host: readHost(parsed),
    port: readPort(parsed),
    timeoutSeconds: readTimeoutSeconds(parsed),
    basePath: readBasePath(parsed),
    hostKeyFingerprint: readHostKeyFingerprint(parsed),
    ...readCredential(parsed),
  };
}
