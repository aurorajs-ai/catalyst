/**
 * Fetches the packages a project declares as `source` entries in `aurora.lock.yaml`: one shallow
 * clone per entry, at the tag equal to the CLI version, into a temporary directory the caller
 * disposes. The CLI names no repository itself; the URL always comes from the project. git runs
 * without a shell and with the developer's own credentials.
 */

import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { readTemplateManifestSources } from './package-manifest-loader.js';
import type { ProjectLockfile } from './project-lockfile.js';

export interface PackageSourceEntry {
  name: string;
  source: string;
}

export interface FetchedPackageSources {
  /** Removes every temporary clone. */
  dispose(): void;
  /** The root of each fetched tree, keyed by package name (the layout `renderProject` reads). */
  rootByName: Map<string, string>;
}

/** Transports a source may use; `ext::` and the like run commands, so they are never allowed. */
const ALLOWED_PROTOCOLS = 'file:git:http:https:ssh';

/** The URL goes after `--`: whatever it holds, git reads it as a repository, never as an option. */
export function buildCloneArgs(url: string, tag: string, directory: string): string[] {
  return ['clone', '--depth', '1', '--branch', tag, '--', url, directory];
}

/** The lockfile entries that declare a `source`: the packages the CLI does not ship. */
export function lockedSourceEntries(lockfile: ProjectLockfile): PackageSourceEntry[] {
  return lockfile.packages.flatMap(({ name, source }) => (source === undefined ? [] : [{ name, source }]));
}

function describeEntry(entry: PackageSourceEntry, tag: string): string {
  return `package "${entry.name}" from ${entry.source} at tag ${tag}`;
}

function assertTreeCarriesOnly(entry: PackageSourceEntry, root: string, tag: string): void {
  const names = readTemplateManifestSources(root).map(
    (source) => (source.content as { name?: unknown } | null)?.name,
  );

  if (names.length !== 1 || names[0] !== entry.name) {
    throw new Error(
      `${describeEntry(entry, tag)} must carry the manifest of "${entry.name}" and no other, but it carries ${
        names.length === 0 ? 'none' : names.map(String).join(', ')
      }.`,
    );
  }
}

/**
 * Clones every entry at `tag`. Any failure (unreachable repository, missing tag, a tree that does
 * not carry exactly the entry's manifest) removes what was cloned so far and throws naming the entry,
 * the URL and the tag, so the caller has written nothing yet.
 */
export function fetchPackageSources(entries: readonly PackageSourceEntry[], tag: string): FetchedPackageSources {
  const base = mkdtempSync(join(tmpdir(), 'catalyst-fetch-'));
  const dispose = (): void => rmSync(base, { force: true, recursive: true });
  const rootByName = new Map<string, string>();

  try {
    for (const [index, entry] of entries.entries()) {
      const directory = join(base, String(index));
      const result = spawnSync('git', buildCloneArgs(entry.source, tag, directory), {
        encoding: 'utf8',
        env: { ...process.env, GIT_ALLOW_PROTOCOL: ALLOWED_PROTOCOLS, GIT_TERMINAL_PROMPT: '0' },
      });

      if (result.status !== 0) {
        const reason = (result.error?.message ?? result.stderr ?? '').trim().split('\n').pop() ?? '';

        throw new Error(`Could not fetch ${describeEntry(entry, tag)}: ${reason}`);
      }

      assertTreeCarriesOnly(entry, directory, tag);
      rootByName.set(entry.name, directory);
    }
  } catch (error) {
    dispose();
    throw error;
  }

  return { dispose, rootByName };
}
