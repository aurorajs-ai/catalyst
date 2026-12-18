import type { HttpMonitorDeclaration } from './http-monitor.port.js';

const SYSTEM_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SYSTEM_MAX_LENGTH = 63;
const LEVELS: readonly string[] = ['METADATA', 'PAYLOAD'];

/**
 * Fails where the mistake is born: a consumer constructor, at boot. The system name keys the log
 * and its index, so a free-form value would split one integration into many.
 */
export function assertHttpMonitorDeclaration(declaration: HttpMonitorDeclaration): void {
  const { system, level, maskedBodyFields } = declaration;
  const fail = (reason: string): never => {
    throw new Error(`Invalid HTTP monitor declaration for system '${String(system)}': ${reason}`);
  };

  if (
    typeof system !== 'string' ||
    system.length === 0 ||
    system.length > SYSTEM_MAX_LENGTH ||
    !SYSTEM_PATTERN.test(system)
  ) {
    fail(`system must be kebab-case with at most ${SYSTEM_MAX_LENGTH} characters`);
  }
  if (!LEVELS.includes(level)) fail(`level must be METADATA or PAYLOAD, got '${String(level)}'`);
  if (
    maskedBodyFields !== undefined &&
    (!Array.isArray(maskedBodyFields) || maskedBodyFields.some((f) => typeof f !== 'string'))
  ) {
    fail('maskedBodyFields must be an array of strings');
  }
}
