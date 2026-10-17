/** Reads a file when it exists: a missing file exits 3, which `cat` and `sudo` never use. */
const READ_FILE_SCRIPT = '[ -e "$1" ] || exit 3; cat -- "$1"';

/** Exit code of the read script when the file does not exist. */
export const FILE_MISSING_EXIT = 3;

/** Inside the deploy account's 0700 home: only root reads it. */
export const DEPLOY_AUTHORIZED_KEYS_FILE = '/var/lib/catalyst-deploy/.ssh/authorized_keys';

/** Reads one file through a fixed script, the path being its argument. A missing file exits 3. */
export function buildReadFileCommand(path: string): string[] {
  return ['sh', '-c', READ_FILE_SCRIPT, 'sh', path];
}
