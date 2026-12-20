import type { BackupContents } from './backup-declaration.ts';

import { assertIdentity, isName } from './deploy-identity.ts';

/** The one contract between the CLI and the server: the script's path, subcommands and output. */
export const BACKUP_SCRIPT_PATH = '/usr/local/lib/catalyst/catalyst-backup';

export const BACKUP_SUBCOMMANDS = [
  'configure-destination',
  'configure-environment',
  'last',
  'list',
  'restore',
  'run',
] as const;

export type BackupSubcommand = (typeof BACKUP_SUBCOMMANDS)[number];

/** No `0 o 1 l i`: a copy id is read aloud and typed. */
export const COPY_ID_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz';

const COPY_ID = new RegExp(`^[${COPY_ID_ALPHABET}]{10}$`);
const TIMESTAMP = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/;
const LIST_LINE = new RegExp(`^([${COPY_ID_ALPHABET}]{10})\\t(\\S+)\\t(\\d+)\\t(db\\+files|files)$`);
const LAST_LINE = new RegExp(`^(\\S+) ([${COPY_ID_ALPHABET}]{10})$`);
const COPY_MARKER = new RegExp(`^COPY=([${COPY_ID_ALPHABET}]{10})$`);
const STDERR_LIMIT = 300;

export interface BackupCopy {
  /** Total size of the copy's files; `last` does not report it. */
  bytes?: number;
  contents?: BackupContents;
  date: Date;
  id: string;
}

export function isCopyId(value: string): boolean {
  return COPY_ID.test(value);
}

export function assertCopyId(value: string): void {
  if (!isCopyId(value)) {
    throw new Error(`The copy id "${value}" is not valid: 10 characters of ${COPY_ID_ALPHABET} are required.`);
  }
}

/**
 * The argv after the sudo prefix. Only constants and validated names: every payload (secrets,
 * settings, the restore token) travels on stdin, never here. `subject` is the project name for
 * `configure-destination` and the deploy identity `<project>.<env>` for the others.
 */
export function buildBackupArgv(input: {
  copyId?: string;
  subcommand: BackupSubcommand;
  subject: string;
}): string[] {
  const { copyId, subcommand, subject } = input;

  if (!BACKUP_SUBCOMMANDS.includes(subcommand)) {
    throw new Error(`The backup subcommand "${String(subcommand)}" is not allowed.`);
  }

  if (subcommand === 'configure-destination') {
    if (!isName(subject)) {
      throw new Error(`The project name "${subject}" is not valid: it must match ^[a-z][a-z0-9-]*$.`);
    }
  } else {
    assertIdentity(subject);
  }

  if (subcommand === 'restore') {
    if (copyId === undefined) {
      throw new Error('A restore needs a copy id.');
    }

    assertCopyId(copyId);

    return [BACKUP_SCRIPT_PATH, subcommand, subject, copyId];
  }

  if (copyId !== undefined) {
    throw new Error(`The copy id only goes with restore, not with ${subcommand}.`);
  }

  return [BACKUP_SCRIPT_PATH, subcommand, subject];
}

function unexpectedOutput(what: string): Error {
  return new Error(`The backup script printed an unexpected ${what}.`);
}

/** `20261017T030005Z` as a UTC date, or `undefined` when it is not a real instant. */
function parseTimestamp(value: string): Date | undefined {
  const match = TIMESTAMP.exec(value);
  if (!match) {
    return undefined;
  }

  const [year, month, day, hour, minute, second] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  const sameInstant = date.toISOString().replaceAll(/[:-]|\.\d{3}/g, '') === value;

  return sameInstant ? date : undefined;
}

/** `list` prints `<id>\t<T>\t<bytes>\t<contents>` per complete copy, newest first. */
export function parseCopyList(stdout: string): BackupCopy[] {
  return stdout
    .split('\n')
    .filter((line) => line !== '')
    .map((line) => {
      const match = LIST_LINE.exec(line);
      const date = match && parseTimestamp(match[2]);
      if (!match || !date) {
        throw unexpectedOutput('copy list');
      }

      return { bytes: Number(match[3]), contents: match[4] as BackupContents, date, id: match[1] };
    });
}

/** `last` prints `never` or `<T> <id>`. */
export function parseLastSuccess(stdout: string): BackupCopy | undefined {
  const line = stdout.trim();
  if (line === 'never') {
    return undefined;
  }

  const match = LAST_LINE.exec(line);
  const date = match && parseTimestamp(match[1]);
  if (!match || !date) {
    throw unexpectedOutput('last-success line');
  }

  return { date, id: match[2] };
}

function tryCopyId(stdout: string): string | undefined {
  for (const line of stdout.split('\n').reverse()) {
    const match = COPY_MARKER.exec(line.trim());
    if (match) {
      return match[1];
    }
  }

  return undefined;
}

/** `run` prints the `COPY=<id>` marker once the copy is complete, after one line per step. */
export function parseRunCopyId(stdout: string): string {
  const id = tryCopyId(stdout);
  if (id === undefined) {
    throw unexpectedOutput('run result');
  }

  return id;
}

/** `configure-destination` and `configure-environment` end with `WRITTEN` or `UNCHANGED`. */
export function parseConfigureResult(stdout: string): 'UNCHANGED' | 'WRITTEN' {
  const last = stdout.trim().split('\n').at(-1)?.trim();
  if (last === 'WRITTEN' || last === 'UNCHANGED') {
    return last;
  }

  throw unexpectedOutput('configuration result');
}

/**
 * The error of a non-zero exit. Built from the code, the declared names and the script's last
 * stderr line, which never holds a secret: nothing sent on stdin is available here.
 */
export function backupExitError(
  exitCode: number,
  context: { copyId?: string; environment: string; host: string; stderr: string; stdout?: string },
): Error {
  const { copyId, environment, host, stderr, stdout } = context;

  switch (exitCode) {
    case 3: {
      return new Error(`Backups of ${environment} are not set up on ${host}; run catalyst provision.`);
    }

    case 4: {
      return new Error(`There is no complete copy${copyId ? ` ${copyId}` : ''} for ${environment}.`);
    }

    case 75: {
      return new Error(`A backup or restore of ${environment} is in progress on ${host}.`);
    }

    default: {
      const last = stderr.trim().split('\n').at(-1)?.trim().slice(0, STDERR_LIMIT);

      // The script prints `COPY=<id>` once the manifest and the last-success record are written, and
      // retention comes after: a failure after the marker leaves the complete new copy.
      const completed = stdout === undefined ? undefined : tryCopyId(stdout);
      if (completed !== undefined) {
        return new Error(
          `The backup copy ${completed} of ${environment} is complete, but the retention failed on ${host}${last ? `: ${last}` : ''}.`,
        );
      }

      return new Error(
        `The backup command for ${environment} failed on ${host} (exit code ${exitCode})${last ? `: ${last}` : ''}.`,
      );
    }
  }
}
