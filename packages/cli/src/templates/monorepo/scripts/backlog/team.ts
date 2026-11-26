/**
 * team.ts — the team roster (`.backlog/team.yaml`) and the machine identity
 * (`.backlog/.dispatch/assignee`).
 *
 * Implements `specs/backlog-task-dispatcher/spec.md` — "The team roster names the developers of the
 * repository" and "The machine identity is declared, never inferred". Nothing here reads git or the
 * GitHub login: the identity is whatever the person declared, or a visible error.
 *
 * The roster accepts exactly `id`, `name` and `email`. The strictness is deliberate: the file is
 * versioned and shared, so a stray `token:` key would be a secret in git, and refusing it makes
 * that visible at the first read instead of relying on review.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { ownerOf } from './task-view.js';

export const TEAM_RELATIVE_PATH = '.backlog/team.yaml';
export const IDENTITY_RELATIVE_PATH = '.backlog/.dispatch/assignee';

const DEVELOPER_KEYS = ['id', 'name', 'email'] as const;

export interface Developer {
  id: string;
  name: string;
  email: string;
}

export type TeamLoad = { ok: true; developers: Developer[] } | { ok: false; reason: string };

export type IdentityLoad =
  | { ok: true; id: string }
  | { ok: false; cause: 'missing' | 'empty' | 'unknown'; reason: string };

function readTextOrNull(filePath: string): string | null {
  try {
    return readFileSync(filePath, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Describes entry `index` for an error: its id when it has a string one, its position otherwise. */
function entryLabel(entry: Record<string, unknown>, index: number): string {
  return typeof entry.id === 'string' && entry.id !== '' ? `"${entry.id}"` : `#${index + 1}`;
}

/**
 * Reads and validates the roster of the repository whose main checkout is `mainCheckoutPath`.
 * Returns the cause instead of throwing, so every caller reports it the same way.
 */
export function loadTeam(mainCheckoutPath: string): TeamLoad {
  const filePath = path.join(mainCheckoutPath, TEAM_RELATIVE_PATH);
  const text = readTextOrNull(filePath);
  if (text === null) {
    return { ok: false, reason: `${TEAM_RELATIVE_PATH} not found in ${mainCheckoutPath}` };
  }

  let document: unknown;
  try {
    document = parse(text);
  } catch (error) {
    return { ok: false, reason: `${TEAM_RELATIVE_PATH} is not valid YAML: ${(error as Error).message}` };
  }

  if (!isPlainObject(document) || !Array.isArray(document.developers)) {
    return { ok: false, reason: `${TEAM_RELATIVE_PATH} must hold a "developers" list` };
  }

  const developers: Developer[] = [];
  const seen = new Set<string>();
  for (const [index, entry] of document.developers.entries()) {
    if (!isPlainObject(entry)) {
      return { ok: false, reason: `${TEAM_RELATIVE_PATH}: entry #${index + 1} is not a mapping` };
    }
    const label = entryLabel(entry, index);
    for (const key of Object.keys(entry)) {
      if (!(DEVELOPER_KEYS as readonly string[]).includes(key)) {
        return {
          ok: false,
          reason: `${TEAM_RELATIVE_PATH}: entry ${label} has the key "${key}"; only id, name and email are allowed`,
        };
      }
    }
    for (const key of DEVELOPER_KEYS) {
      const value = entry[key];
      if (typeof value !== 'string' || value.trim() === '') {
        return { ok: false, reason: `${TEAM_RELATIVE_PATH}: entry ${label} is missing "${key}"` };
      }
    }
    const developer = entry as unknown as Developer;
    if (seen.has(developer.id)) {
      return { ok: false, reason: `${TEAM_RELATIVE_PATH}: duplicate id "${developer.id}"` };
    }
    seen.add(developer.id);
    developers.push({ id: developer.id, name: developer.name, email: developer.email });
  }

  return { ok: true, developers };
}

/**
 * Reads the developer of this machine from the identity file of the main checkout and checks it
 * against the roster. A missing or empty file, or an id the roster does not carry, is an error that
 * says how to fix it; there is no other source.
 */
export function readIdentity(mainCheckoutPath: string, developers: readonly Developer[]): IdentityLoad {
  const text = readTextOrNull(path.join(mainCheckoutPath, IDENTITY_RELATIVE_PATH));
  if (text === null) {
    return {
      ok: false,
      cause: 'missing',
      reason: `this machine has no identity (${IDENTITY_RELATIVE_PATH}); declare it with: pnpm backlog:daemon install --assignee @<id>`,
    };
  }
  const id = text.trim();
  if (id === '') {
    return { ok: false, cause: 'empty', reason: `${IDENTITY_RELATIVE_PATH} is empty` };
  }
  if (!developers.some((developer) => developer.id === id)) {
    return {
      ok: false,
      cause: 'unknown',
      reason: `the identity "${id}" is not in ${TEAM_RELATIVE_PATH}`,
    };
  }
  return { ok: true, id };
}

/** One task, one developer: owned means exactly one assignee, and it is `@<identity>`. */
export function isOwnedBy(task: { assignees: readonly string[] }, identity: string): boolean {
  return ownerOf(task) === `@${identity}`;
}
