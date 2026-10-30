 
import type { PlatformItem } from '../ports/platform.port.js';

import { type EnvVarBody, envVarBody } from './coolify-desired-state.js';

/**
 * One row of `GET /applications/{uuid}/envs`. Every key comes back twice: once with `is_preview`.
 * An empty value comes back as `null`.
 */
export interface EnvRow {
  is_buildtime: boolean;
  is_literal: boolean;
  is_multiline: boolean;
  is_preview: boolean;
  is_runtime: boolean;
  key: string;
  uuid: string;
  value: null | string;
}

export interface ApplicationDiff {
  fields: string[];
  patch: Record<string, unknown>;
}

export interface VariablesDiff {
  items: PlatformItem[];
  removals: Array<{ key: string; uuids: string[] }>;
  upserts: EnvVarBody[];
}

/** Fields of the create body that a PATCH accepts and that the CLI keeps in line. */
const PATCHABLE = [
  'docker_registry_image_name',
  'docker_registry_image_tag',
  'health_check_enabled',
  'health_check_path',
  'health_check_port',
] as const;

const AREA = 'application';

function splitDomains(value: string): string[] {
  return value
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .sort();
}

function sameDomains(desired: string, fqdn: string | undefined): boolean {
  return splitDomains(desired).join(',') === splitDomains(fqdn ?? '').join(',');
}

/**
 * Compares the create body the CLI desires with the application Coolify
 * returns, and yields the PATCH for the fields that differ. The domain is read
 * from `fqdn` (that is where GET returns it), and only when one is declared.
 * A differing `ports_exposes` is an error: Coolify's proxy does not apply it.
 */
export function diffApplication(
  desired: Record<string, unknown>,
  actual: Record<string, unknown>,
): ApplicationDiff {
  const name = String(desired.name);

  if (String(actual.ports_exposes) !== String(desired.ports_exposes)) {
    throw new Error(
      `The application ${name} has ports_exposes ${String(actual.ports_exposes)} but ${String(desired.ports_exposes)} is required. Coolify does not apply a port change to an existing application: delete the application ${name} in the Coolify dashboard, then run "catalyst provision" again.`,
    );
  }

  const patch: Record<string, unknown> = {};
  const fields: string[] = [];

  for (const field of PATCHABLE) {
    if (String(actual[field]) !== String(desired[field])) {
      patch[field] = desired[field];
      fields.push(field);
    }
  }

  if (
    typeof desired.domains === 'string' &&
    !sameDomains(desired.domains, actual.fqdn as string | undefined)
  ) {
    patch.domains = desired.domains;
    fields.push('domains');
  }

  return { fields, patch };
}

function flagsMatch(row: EnvRow, body: EnvVarBody): boolean {
  return (
    row.is_literal === body.is_literal &&
    row.is_multiline === body.is_multiline &&
    row.is_buildtime === body.is_buildtime &&
    row.is_runtime === body.is_runtime
  );
}

/**
 * Compares the exact variable set with the rows. Only the `is_preview: false`
 * rows are read, Coolify trims a trailing newline from a value and returns an
 * empty one as `null`, and an undeclared key is removed through every row it
 * has, since a DELETE removes one row only.
 */
export function diffVariables(
  desired: Record<string, string>,
  rows: EnvRow[],
): VariablesDiff {
  const live = new Map(rows.filter((row) => !row.is_preview).map((row) => [row.key, row]));
  const upserts: EnvVarBody[] = [];
  const items: PlatformItem[] = [];

  for (const [key, value] of Object.entries(desired)) {
    const body = envVarBody(key, value);
    const row = live.get(key);

    if (!row) {
      upserts.push(body);
      items.push({ area: AREA, description: `variable ${key} added` });
    } else if (
      (row.value ?? '') !== value.replace(/\n+$/, '') ||
      !flagsMatch(row, body)
    ) {
      upserts.push(body);
      items.push({ area: AREA, description: `variable ${key} updated` });
    }
  }

  const removals: VariablesDiff['removals'] = [];
  for (const key of new Set(rows.map((row) => row.key))) {
    if (!(key in desired)) {
      removals.push({
        key,
        uuids: rows.filter((row) => row.key === key).map((row) => row.uuid),
      });
      items.push({ area: AREA, description: `variable ${key} removed` });
    }
  }

  return { items, removals, upserts };
}
