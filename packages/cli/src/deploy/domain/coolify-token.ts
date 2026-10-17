import { assertIdentity } from './deploy-identity.js';
import { buildReadFileCommand } from './remote-files.js';

const STATE_DIR = '/var/lib/catalyst-deploy';
const TINKER = ['docker', 'exec', 'coolify', 'php', 'artisan', 'tinker'];
const SESSION_NAME = /^catalyst-provision-[\da-z]+$/;
const NUMERIC_ID = /^\d+$/;
const UUID = /^[\da-z]+$/;
const TOKEN_LINE = /^TOKEN=(\d+)\|([\dA-Za-z]+)$/;
const TOKEN_SHAPE = /\d+\|[\dA-Za-z]{16,}/g;
const TEAM_SESSION = String.raw`session(["currentTeam" => App\Models\Team::find(0)]);`;
const DEPLOY_OK_MARKER = 'CATALYST_OK';

function removeTokens(text: string): string {
  return text.replaceAll(TOKEN_SHAPE, '[token]');
}

/** The Sanctum abilities a per-run token may carry. */
const TOKEN_ABILITIES = ['deploy', 'write', 'read', 'root'] as const;

export type TokenAbility = (typeof TOKEN_ABILITIES)[number];

/**
 * The tinker command that issues a per-run token with exactly `abilities`. Its stdout ends in
 * `TOKEN=<token>`. Callers pass the least privilege their calls need: `["root"]` for the
 * application layer, `["deploy","write","read"]` for a restore.
 */
export function buildSessionTokenCommand(name: string, abilities: readonly TokenAbility[]): string[] {
  if (!SESSION_NAME.test(name)) {
    throw new Error(`The token name "${name}" is not valid.`);
  }

  if (abilities.length === 0 || abilities.some((ability) => !TOKEN_ABILITIES.includes(ability))) {
    throw new Error(`Every token ability must be one of ${TOKEN_ABILITIES.join(', ')}, and at least one is required.`);
  }

  const list = abilities.map((ability) => `"${ability}"`).join(',');

  return [
    ...TINKER,
    '--execute',
    `${TEAM_SESSION} $t = App\\Models\\User::find(0)->createToken("${name}", [${list}]); echo "TOKEN=".$t->plainTextToken.PHP_EOL;`,
  ];
}

/**
 * tinker and ssh exit 0 even when the PHP throws, so success is the `TOKEN=`
 * marker on the last line, never an exit code. A failure reports the first line
 * of the remote output with any token removed.
 */
export function parseSessionToken(stdout: string): { id: string; token: string } {
  const lines = stdout.trim().split('\n');
  const match = TOKEN_LINE.exec(lines.at(-1) ?? '');

  if (!match) {
    const first = removeTokens(lines[0] ?? '').slice(0, 300);
    throw new Error(`Coolify did not issue a session token: ${first || 'no output'}`);
  }

  return { id: match[1], token: `${match[1]}|${match[2]}` };
}

export function buildRevokeCommand(id: string): string[] {
  if (!NUMERIC_ID.test(id)) {
    throw new Error(`The token id "${id}" is not numeric.`);
  }

  return [...TINKER, '--execute', `echo App\\Models\\User::find(0)->tokens()->where("id", ${id})->delete();`];
}

/** The deletion prints the number of rows it removed: anything but 1 is a failed revoke. */
export function assertRevoked(stdout: string): void {
  if (stdout.trim() !== '1') {
    throw new Error('Could not revoke the session token: the deletion did not report one row.');
  }
}

/**
 * Writes stdin to `file` at 0400 for the deploy account. uutils `install` (Ubuntu 26.04) fails with
 * `No such file or directory` when the destination exists and the source is `/dev/stdin`, so the
 * content goes to a NEW temp file and an atomic `mv -f` replaces the file: the deploy script never
 * sees it missing, and the command ends (and prints nothing) only if both steps succeeded.
 * Built from constants and the validated deploy identity (`<project>.<env>`) only.
 */
function installFromStdin(file: string): string {
  return `install -m 0400 -o catalyst-deploy -g catalyst-deploy /dev/stdin ${file}.tmp && mv -f ${file}.tmp ${file}`;
}

/**
 * Issues the deploy token and stores it on the server in one pipe, so the
 * token never travels back over SSH. The only stdout is the marker, and an
 * empty or missing file means the run failed.
 */
export function buildDeployTokenCommand(identity: string): string[] {
  assertIdentity(identity);
  const name = `catalyst-deploy-${identity}`;
  const file = `${STATE_DIR}/${identity}.token`;
  const php = `${TEAM_SESSION} $u = App\\Models\\User::find(0); $u->tokens()->where("name", "${name}")->delete(); $t = $u->createToken("${name}", ["deploy","read"]); echo "TOKEN=".$t->plainTextToken.PHP_EOL;`;

  return [
    'sh',
    '-c',
    `rm -f ${file}.tmp; docker exec coolify php artisan tinker --execute '${php}' | sed -n 's/^TOKEN=//p' | ${installFromStdin(file)} && test -s ${file} && echo ${DEPLOY_OK_MARKER}`,
  ];
}

export function readDeployTokenResult(stdout: string): boolean {
  return stdout.trim() === DEPLOY_OK_MARKER;
}

export function buildDeployTokenCountCommand(identity: string): string[] {
  assertIdentity(identity);

  return [
    ...TINKER,
    '--execute',
    `echo App\\Models\\User::find(0)->tokens()->where("name", "catalyst-deploy-${identity}")->count();`,
  ];
}

export function parseDeployTokenCount(stdout: string): number {
  const text = stdout.trim().split('\n').at(-1) ?? '';

  if (!NUMERIC_ID.test(text)) {
    throw new Error('Could not read the deploy token count from Coolify.');
  }

  return Number(text);
}

export function buildTokenFileCheck(identity: string): string[] {
  assertIdentity(identity);

  return ['test', '-s', `${STATE_DIR}/${identity}.token`];
}

export interface AppUuids {
  backend: string;
  frontend: string;
}

export function buildAppsFileWrite(
  identity: string,
  uuids: AppUuids,
): { argv: string[]; stdin: string } {
  assertIdentity(identity);

  for (const uuid of [uuids.backend, uuids.frontend]) {
    if (!UUID.test(uuid)) {
      throw new Error('An application uuid is not valid.');
    }
  }

  const file = `${STATE_DIR}/${identity}.apps`;

  return {
    // `rm -f` clears a temp file a killed run left behind: install onto an existing one fails.
    argv: ['sh', '-c', `rm -f ${file}.tmp && ${installFromStdin(file)}`],
    stdin: `BACKEND_UUID=${uuids.backend}\nFRONTEND_UUID=${uuids.frontend}\n`,
  };
}

export function buildAppsFileRead(identity: string): string[] {
  assertIdentity(identity);

  return buildReadFileCommand(`${STATE_DIR}/${identity}.apps`);
}

