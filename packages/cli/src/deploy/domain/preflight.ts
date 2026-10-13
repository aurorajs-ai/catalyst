const SUPPORTED_RELEASES = ['22.04', '24.04'];
const MIN_CPU = 2;
/** A 2 GB machine reports about 1.9 GB after the kernel and firmware reserve. */
const MIN_MEMORY_MB = 1750;
const MIN_FREE_DISK_GB = 10;

export const SUDO_PASSWORD_ENV_VAR = 'CATALYST_SUDO_PASSWORD';

export type SudoMode =
  | 'not-needed'
  | 'passwordless'
  | 'password-required'
  | 'unavailable';

export interface PreflightFacts {
  cpuCount: number;
  distribution: string;
  freeDiskGb: number;
  memoryMb: number;
  release: string;
  sudo: SudoMode;
  uid: number;
}

/**
 * Read-only probe that needs no privileges. Its output is sectioned with
 * `[name]` headers and parsed by {@link parsePreflight}. `sudo -n` never
 * prompts, so a password-protected sudo shows up as a message, not a hang.
 */
export const PREFLIGHT_PROBE_SCRIPT = [
  'echo "[os-release]"; cat /etc/os-release',
  'echo "[nproc]"; nproc',
  'echo "[meminfo]"; grep MemTotal /proc/meminfo',
  'echo "[df]"; df -Pk /',
  'echo "[id]"; id -u',
  'echo "[sudo]"; sudo_output=$(sudo -n true 2>&1); echo "rc=$?"; echo "$sudo_output"',
].join('\n');

/**
 * Privileged read-only probe: Coolify's root user, read through its database
 * container only when that container exists.
 */
export const ROOT_USER_PROBE_SCRIPT = [
  'if docker inspect coolify-db > /dev/null 2>&1; then',
  '  echo "coolify_db=present"',
  '  echo "root_user_count=$(docker exec coolify-db psql -U coolify -d coolify -tAc "select count(*) from users where id = 0")"',
  'else',
  '  echo "coolify_db=absent"',
  'fi',
].join('\n');

function sections(output: string): Map<string, string[]> {
  const result = new Map<string, string[]>();
  let current: string[] | undefined;

  for (const line of output.split('\n')) {
    const header = /^\[([a-z-]+)\]$/.exec(line);
    if (header) {
      current = [];
      result.set(header[1], current);
    } else {
      current?.push(line);
    }
  }

  return result;
}

function osReleaseValue(lines: string[], key: string): string {
  const prefix = `${key}=`;
  const line = lines.find((candidate) => candidate.startsWith(prefix)) ?? '';
  return line.slice(prefix.length).replaceAll('"', '');
}

function parseSudo(lines: string[], uid: number): SudoMode {
  if (uid === 0) {
    return 'not-needed';
  }

  const [status, ...message] = lines;
  if (status === 'rc=0') {
    return 'passwordless';
  }

  return message.join('\n').includes('a password is required')
    ? 'password-required'
    : 'unavailable';
}

export function parsePreflight(output: string): PreflightFacts {
  const parts = sections(output);
  const osRelease = parts.get('os-release') ?? [];
  const memLine = (parts.get('meminfo') ?? []).find((line) => line.startsWith('MemTotal:')) ?? '';
  const dfRow = (parts.get('df') ?? []).filter(Boolean).at(-1) ?? '';
  const uid = Number(parts.get('id')?.[0]);

  return {
    cpuCount: Number(parts.get('nproc')?.[0]),
    distribution: osReleaseValue(osRelease, 'ID'),
    freeDiskGb: Number(dfRow.split(/\s+/)[3]) / 1024 / 1024,
    memoryMb: Number(memLine.split(/\s+/)[1]) / 1024,
    release: osReleaseValue(osRelease, 'VERSION_ID'),
    sudo: parseSudo(parts.get('sudo') ?? [], uid),
    uid,
  };
}

/** Returns every unmet requirement; an empty list means the target may be changed. */
export function checkPreflight(
  facts: PreflightFacts,
  options: { sudoPasswordSupplied: boolean },
): string[] {
  const problems: string[] = [];

  if (
    facts.distribution !== 'ubuntu' ||
    !SUPPORTED_RELEASES.includes(facts.release)
  ) {
    problems.push(
      `Unsupported release ${facts.distribution} ${facts.release}; supported: Ubuntu ${SUPPORTED_RELEASES.join(', ')}.`,
    );
  }

  if (facts.cpuCount < MIN_CPU) {
    problems.push(`Insufficient CPU: ${facts.cpuCount} found, ${MIN_CPU} required.`);
  }

  if (facts.memoryMb < MIN_MEMORY_MB) {
    problems.push(
      `Insufficient RAM: ${Math.round(facts.memoryMb)} MB found, 2 GB required.`,
    );
  }

  if (facts.freeDiskGb < MIN_FREE_DISK_GB) {
    problems.push(
      `Insufficient disk: ${facts.freeDiskGb.toFixed(1)} GB free on /, ${MIN_FREE_DISK_GB} GB required.`,
    );
  }

  if (facts.sudo === 'unavailable') {
    problems.push(
      'The SSH user is not root and cannot use sudo; use root or a user with sudo rights.',
    );
  }

  if (facts.sudo === 'password-required' && !options.sudoPasswordSupplied) {
    problems.push(
      `sudo asks for a password on the target. Set ${SUDO_PASSWORD_ENV_VAR} to the SSH user's sudo password.`,
    );
  }

  return problems;
}

export function parseRootUserState(output: string): 'absent' | 'present' {
  return output.split('\n').includes('root_user_count=1') ? 'present' : 'absent';
}
