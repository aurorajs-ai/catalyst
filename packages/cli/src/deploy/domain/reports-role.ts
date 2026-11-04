import { createHash, createHmac, pbkdf2Sync, randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * The read-only PostgreSQL role of the reporting engine. `ReportPreflightService` refuses to boot in
 * production unless `REPORTS_DATABASE_USER` names a role with no effective INSERT/UPDATE/DELETE on any
 * table, so provision creates it when the backend file declares both variables.
 *
 * Everything here is pure: the SQL travels on the standard input of `psql` inside the database
 * container, and only constants and validated identifiers reach argv.
 */

const USER_KEY = 'REPORTS_DATABASE_USER';
const HOST_KEY = 'REPORTS_DATABASE_HOST';
const PASSWORD_KEY = 'REPORTS_DATABASE_PASSWORD';
const PRINTABLE_ASCII = /^[\u0020-\u007E]+$/;
const SCRAM_ITERATIONS = 4096;
const SAFE_IDENTIFIER = /^[A-Z_a-z][\w-]{0,62}$/;
// A Coolify resource uuid names the container, and it may start with a digit (measured: 6tx3icwtwmktyo8tyvf4uuvv).
const SAFE_CONTAINER = /^[\dA-Za-z][\w-]{0,62}$/;
const STATE_MARKER = 'REPORTS_ROLE_STATE=';
const VERIFIER_MARKER = 'REPORTS_ROLE_VERIFIER=';
const RESULT_LINE = /^REPORTS_ROLE=(created|aligned|unchanged)$/m;
const SCRAM_VERIFIER = /^SCRAM-SHA-256\$(\d+):([^$:]+)\$([^$:]+):([^$:]+)$/;

/** The main connection's values the reporting pool may restate (the host is derived from the resource, so it is never restated). */
export interface MainConnection {
  port: string;
  schema: string;
}

const POOL_LOCATION_KEYS = [
  { key: 'REPORTS_DATABASE_PORT', main: 'port' },
  { key: 'REPORTS_DATABASE_SCHEMA', main: 'schema' },
] as const;

export interface ReportsRoleDeclaration {
  password: string;
  user: string;
}

export type ReportsRoleResult = 'aligned' | 'created' | 'unchanged';

export type RoleState = { exists: false } | { exists: true; verifier: string | undefined };

export function isSafeIdentifier(value: string): boolean {
  return SAFE_IDENTIFIER.test(value);
}

function assertSafeIdentifier(value: string, what: string): void {
  if (!isSafeIdentifier(value)) {
    throw new Error(`The ${what} "${value}" is not a safe identifier (letters, digits, "_" and "-", up to 63 characters).`);
  }
}

/**
 * The declaration is the pair of variables in the decrypted backend file; an empty value counts as
 * not declared. One without the other is an error, as is the main database user (it can write, so
 * the backend would refuse to boot). Messages carry key names, never values.
 */
export function readReportsRoleDeclaration(options: {
  decrypted: Record<string, string>;
  file: string;
  main: MainConnection;
  mainUser: string;
}): ReportsRoleDeclaration | undefined {
  const user = options.decrypted[USER_KEY] ?? '';
  const password = options.decrypted[PASSWORD_KEY] ?? '';

  if (user === '' && password === '') {
    return undefined;
  }

  if (user === '' || password === '') {
    const missing = user === '' ? USER_KEY : PASSWORD_KEY;
    throw new Error(
      `${options.file} declares ${user === '' ? PASSWORD_KEY : USER_KEY} but not ${missing}: declare both to have provision create the read-only reporting role, or neither.`,
    );
  }

  if (!isSafeIdentifier(user)) {
    throw new Error(
      `${USER_KEY} in ${options.file} is not a safe role name (letters, digits, "_" and "-", up to 63 characters, not starting with a digit).`,
    );
  }

  // PostgreSQL normalises a password (SASLprep) before hashing it; Node has no SASLprep, so only
  // printable ASCII, which it leaves untouched, is accepted and the verifier we send always logs in.
  if (!PRINTABLE_ASCII.test(password)) {
    throw new Error(`${PASSWORD_KEY} in ${options.file} must be printable ASCII (no accents, no control characters).`);
  }

  if (user === options.mainUser) {
    throw new Error(
      `${USER_KEY} in ${options.file} is the main database user "${user}". That user can write, so the backend would refuse to boot: declare a dedicated read-only role.`,
    );
  }

  if ((options.decrypted[HOST_KEY] ?? '') !== '') {
    throw new Error(
      `${HOST_KEY} must not be declared in ${options.file} while provision manages the role: provision derives the reporting host from the PostgreSQL resource it manages. If the reports role lives in another database, create it there by hand and remove ${USER_KEY} and ${PASSWORD_KEY} from the file.`,
    );
  }

  for (const { key, main } of POOL_LOCATION_KEYS) {
    const declared = options.decrypted[key] ?? '';
    if (declared !== '' && declared !== options.main[main]) {
      throw new Error(
        `${key} in ${options.file} points the reporting pool at another database than the one provision manages. The reports role lives in that other database: create it there by hand, or remove ${key}.`,
      );
    }
  }

  return { password, user };
}

/** `docker exec -i <container> psql ...`: the script is read from stdin, and psql stops at the first error. */
export function buildReportsRoleArgv(options: { container: string; database: string; user: string }): string[] {
  if (!SAFE_CONTAINER.test(options.container)) {
    throw new Error(`The database container "${options.container}" is not a safe container name (letters, digits, "_" and "-", up to 63 characters).`);
  }

  assertSafeIdentifier(options.database, 'database name');
  assertSafeIdentifier(options.user, 'database user');

  return [
    'docker', 'exec', '-i', options.container,
    'psql', '-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1',
    `--username=${options.user}`, `--dbname=${options.database}`,
  ];
}

/** Stderr signs that the database container is still coming up, the only failures worth waiting for. */
const NOT_READY = /No such container|is not running|is restarting|database system is (?:starting up|shutting down)|connection refused|No such file or directory/i;

export function isDatabaseStarting(stderr: string): boolean {
  return NOT_READY.test(stderr);
}

/** Prints whether the role exists and its stored password verifier (never the password). */
export function buildReadStateScript(role: string): string {
  assertSafeIdentifier(role, 'role');

  return [
    `SELECT '${STATE_MARKER}' || CASE WHEN EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${role}') THEN 'present' ELSE 'missing' END;`,
    `SELECT '${VERIFIER_MARKER}' || coalesce(rolpassword, '') FROM pg_authid WHERE rolname = '${role}';`,
    '',
  ].join('\n');
}

export function parseRoleState(stdout: string): RoleState {
  const lines = stdout.split('\n').map((line) => line.trim());
  const state = lines.find((line) => line.startsWith(STATE_MARKER))?.slice(STATE_MARKER.length);

  if (state === 'missing') {
    return { exists: false };
  }

  if (state !== 'present') {
    throw new Error('The database did not report the state of the reporting role.');
  }

  const verifier = lines.find((line) => line.startsWith(VERIFIER_MARKER))?.slice(VERIFIER_MARKER.length);

  return { exists: true, verifier: verifier || undefined };
}

/** The two keys a SCRAM-SHA-256 verifier stores, derived from the password, salt and iteration count. */
function scramKeys(password: string, salt: Buffer, iterations: number): { serverKey: Buffer; storedKey: Buffer } {
  const salted = pbkdf2Sync(password, salt, iterations, 32, 'sha256');
  const clientKey = createHmac('sha256', salted).update('Client Key').digest();

  return {
    serverKey: createHmac('sha256', salted).update('Server Key').digest(),
    storedKey: createHash('sha256').update(clientKey).digest(),
  };
}

/**
 * Whether the stored verifier is the one `password` produces, so an unchanged password is not
 * rewritten (and not reported). SCRAM-SHA-256 and md5 are the two formats PostgreSQL stores.
 * A password PostgreSQL would normalise (SASLprep, non-ASCII) never matches and is rewritten.
 */
export function passwordMatches(verifier: string | undefined, password: string, role: string): boolean {
  if (verifier === undefined) {
    return false;
  }

  const scram = SCRAM_VERIFIER.exec(verifier);
  if (scram) {
    const [, iterations, salt, storedKey] = scram;
    const computed = scramKeys(password, Buffer.from(salt, 'base64'), Number(iterations)).storedKey;
    const stored = Buffer.from(storedKey, 'base64');

    return stored.length === computed.length && timingSafeEqual(stored, computed);
  }

  if (/^md5[\da-f]{32}$/.test(verifier)) {
    return verifier === `md5${createHash('md5').update(`${password}${role}`).digest('hex')}`;
  }

  return false;
}

/**
 * The SCRAM-SHA-256 verifier PostgreSQL stores (`\password` sends the same string). The server keeps
 * a pre-hashed verifier as is, so the plaintext password never leaves this process.
 */
export function buildScramVerifier(password: string, salt: Buffer = randomBytes(16)): string {
  const { serverKey, storedKey } = scramKeys(password, salt, SCRAM_ITERATIONS);

  return `SCRAM-SHA-256$${SCRAM_ITERATIONS}:${salt.toString('base64')}$${storedKey.toString('base64')}:${serverKey.toString('base64')}`;
}

/**
 * One script that inspects the role and applies only what differs, then prints
 * `REPORTS_ROLE=created|aligned|unchanged`. The password verifier (never the plaintext) enters
 * through a session setting set outside the dollar-quoted body, and `\gset` keeps the statement's
 * result from being printed. Without a verifier the password is left as it is.
 */
export function buildApplyScript(options: {
  database: string;
  mainUser: string;
  role: string;
  /** Set only when the stored password is missing or differs. */
  verifier?: string;
}): string {
  assertSafeIdentifier(options.role, 'role');
  assertSafeIdentifier(options.mainUser, 'database user');
  assertSafeIdentifier(options.database, 'database name');

  const { mainUser, role } = options;
  const passwordStep = options.verifier
    ? [`SELECT set_config('catalyst.reports_verifier', '${options.verifier}', false) AS catalyst_unused \\gset`]
    : [];

  return [
    ...passwordStep,
    'DO $catalyst$',
    'DECLARE',
    `  target text := '${role}';`,
    `  owner_role text := '${mainUser}';`,
    "  new_password text := current_setting('catalyst.reports_verifier', true);",
    '  created boolean := false;',
    '  changed boolean := false;',
    'BEGIN',
    '  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = target) THEN',
    "    EXECUTE format('CREATE ROLE %I LOGIN PASSWORD %L', target, new_password);",
    '    created := true;',
    '  ELSE',
    '    IF NOT (SELECT rolcanlogin FROM pg_roles WHERE rolname = target) THEN',
    "      EXECUTE format('ALTER ROLE %I LOGIN', target);",
    '      changed := true;',
    '    END IF;',
    "    IF new_password IS NOT NULL AND new_password <> '' THEN",
    "      EXECUTE format('ALTER ROLE %I PASSWORD %L', target, new_password);",
    '      changed := true;',
    '    END IF;',
    '  END IF;',
    "  IF NOT has_database_privilege(target, current_database(), 'CONNECT') THEN",
    "    EXECUTE format('GRANT CONNECT ON DATABASE %I TO %I', current_database(), target);",
    '    changed := true;',
    '  END IF;',
    "  IF NOT has_schema_privilege(target, 'public', 'USAGE') THEN",
    "    EXECUTE format('GRANT USAGE ON SCHEMA public TO %I', target);",
    '    changed := true;',
    '  END IF;',
    '  IF EXISTS (',
    '    SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace',
    "    WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p', 'v', 'm', 'f')",
    "      AND NOT has_table_privilege(target, c.oid, 'SELECT')",
    '  ) THEN',
    "    EXECUTE format('GRANT SELECT ON ALL TABLES IN SCHEMA public TO %I', target);",
    '    changed := true;',
    '  END IF;',
    '  IF NOT EXISTS (',
    '    SELECT 1 FROM pg_default_acl d',
    '      JOIN pg_namespace n ON n.oid = d.defaclnamespace',
    '      CROSS JOIN LATERAL aclexplode(d.defaclacl) a',
    "    WHERE n.nspname = 'public' AND d.defaclobjtype = 'r'",
    '      AND d.defaclrole = (SELECT oid FROM pg_roles WHERE rolname = owner_role)',
    '      AND a.grantee = (SELECT oid FROM pg_roles WHERE rolname = target)',
    "      AND a.privilege_type = 'SELECT'",
    '  ) THEN',
    "    EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT SELECT ON TABLES TO %I', owner_role, target);",
    '    changed := true;',
    '  END IF;',
    "  PERFORM set_config('catalyst.reports_result', CASE WHEN created THEN 'created' WHEN changed THEN 'aligned' ELSE 'unchanged' END, false);",
    'END',
    '$catalyst$;',
    "SELECT 'REPORTS_ROLE=' || current_setting('catalyst.reports_result');",
    '',
  ].join('\n');
}

/** Success is the marker, never an exit code. */
export function parseApplyResult(stdout: string): ReportsRoleResult {
  const match = RESULT_LINE.exec(stdout);

  if (!match) {
    throw new Error('The database did not report the REPORTS_ROLE marker, so the role state is unknown.');
  }

  return match[1] as ReportsRoleResult;
}
