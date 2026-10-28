import { isIP } from 'node:net';

import { MailboxReaderError } from './mailbox-reader.error.js';

// NOT exported by the port barrel: the field validators that IMAP and SMTP secrets share. Each
// caller supplies the failure builder, so the message keeps its own provider prefix.
export type SecretFailure = (reason: string) => MailboxReaderError;

const HOST_NAME_PATTERN =
  /^(?=.{1,253}$)[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/i;
const MAX_PORT = 65535;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseSecretObject(secret: string, fail: SecretFailure): Record<string, unknown> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(secret);
  } catch {
    // No `cause`: the JSON parser's message can quote a fragment of the secret.
    throw fail('the secret is not valid JSON');
  }
  if (!isRecord(parsed)) {
    throw fail('the secret must be a JSON object');
  }
  return parsed;
}

export function readRequiredString(
  source: Record<string, unknown>,
  field: string,
  fail: SecretFailure,
): string {
  const value = source[field];
  if (typeof value !== 'string' || value.length === 0) {
    throw fail(`"${field}" must be a non-empty string`);
  }
  return value;
}

export function readHost(source: Record<string, unknown>, fail: SecretFailure): string {
  const host = readRequiredString(source, 'host', fail);
  if (!HOST_NAME_PATTERN.test(host) && isIP(host) === 0) {
    throw fail('"host" must be a host name or an IP address');
  }
  return host;
}

export function readPort(source: Record<string, unknown>, fail: SecretFailure): number {
  const port = source['port'];
  if (typeof port !== 'number' || !Number.isInteger(port) || port < 1 || port > MAX_PORT) {
    throw fail(`"port" must be an integer from 1 to ${MAX_PORT}`);
  }
  return port;
}

export function readSecure(source: Record<string, unknown>, fail: SecretFailure): boolean {
  const secure = source['secure'];
  if (typeof secure !== 'boolean') {
    throw fail('"secure" must be a boolean');
  }
  return secure;
}
