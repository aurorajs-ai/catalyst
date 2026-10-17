/** A project or environment name: it reaches file names, a forced command, a token name and a key comment. */
export const NAME_PATTERN = String.raw`[a-z][\da-z-]*`;

const NAME = new RegExp(`^${NAME_PATTERN}$`);

/** `<project>.<env>`: the dot cannot appear in either name, so the pair is unambiguous. */
export const IDENTITY_PATTERN = `${NAME_PATTERN}\\.${NAME_PATTERN}`;

const IDENTITY = new RegExp(`^${IDENTITY_PATTERN}$`);

export function isName(value: string): boolean {
  return NAME.test(value);
}

/**
 * The key of everything the deploy trigger keeps on a server (files, Coolify token, `authorized_keys`
 * entry): one server can host several projects that each have a `prod`.
 */
export function deployIdentity(project: string, environment: string): string {
  const identity = `${project}.${environment}`;
  assertIdentity(identity);

  return identity;
}

export function assertIdentity(identity: string): void {
  if (!IDENTITY.test(identity)) {
    throw new Error(`The deploy identity "${identity}" is not valid: expected <project>.<environment>, each matching ^[a-z][a-z0-9-]*$.`);
  }
}
