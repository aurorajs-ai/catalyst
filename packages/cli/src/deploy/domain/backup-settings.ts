import type { BackupContents } from './backup-declaration.js';

import { UPLOAD_VOLUMES } from './coolify-desired-state.js';

const UUID = /^[\da-z]+$/;
const IDENTIFIER = /^\w+$/;

export type EnvironmentSettingsInput = {
  backendUuid: string;
  encrypted: boolean;
  retentionDays: number;
} & (
  | { contents: 'db+files'; postgres: { database: string; user: string; uuid: string } }
  | { contents: 'files'; postgres?: undefined }
);

function assertMatches(key: string, value: string, pattern: RegExp): void {
  if (!pattern.test(value)) {
    throw new Error(`The backup setting ${key} is not valid.`);
  }
}

/**
 * The `<project>.<env>.conf` the script reads key by key (it never sources the file): fixed keys,
 * in a fixed order, each value validated here. `VOLUMES` lists `<docker volume>:<name>` pairs
 * separated by a space: the volume carries the backend's uuid, the name does not, so a copy
 * restores after the application is recreated.
 */
export function renderEnvironmentSettings(input: EnvironmentSettingsInput): string {
  const { backendUuid, contents, encrypted, postgres, retentionDays } = input;
  const withDatabase: BackupContents = 'db+files';

  assertMatches('BACKEND_UUID', backendUuid, UUID);
  if (!Number.isInteger(retentionDays) || retentionDays < 1) {
    throw new Error('The backup setting RETENTION_DAYS is not valid.');
  }

  const lines = [`CONTENTS=${contents}`, `BACKEND_UUID=${backendUuid}`];

  if (contents === withDatabase) {
    assertMatches('POSTGRES_UUID', postgres.uuid, UUID);
    assertMatches('POSTGRES_DB', postgres.database, IDENTIFIER);
    assertMatches('POSTGRES_USER', postgres.user, IDENTIFIER);
    lines.push(
      `POSTGRES_UUID=${postgres.uuid}`,
      `POSTGRES_DB=${postgres.database}`,
      `POSTGRES_USER=${postgres.user}`,
    );
  }

  const volumes = UPLOAD_VOLUMES.map((volume) => `${backendUuid}-${volume.name}:${volume.name}`);
  lines.push(`RETENTION_DAYS=${retentionDays}`, `ENCRYPTED=${encrypted}`, `VOLUMES=${volumes.join(' ')}`);

  return `${lines.join('\n')}\n`;
}
