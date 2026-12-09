/**
 * TDD spec for `scripts/backlog/team.ts`.
 *
 * Runner: `node --import tsx --test scripts/backlog/team.test.ts`
 *
 * Implements `specs/backlog-task-dispatcher/spec.md` — "The team roster names the developers of the
 * repository" and "The machine identity is declared, never inferred". Uses real temp directories
 * rather than a mocked filesystem: the behavior under test is what the file ON DISK says.
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { resolveMainCheckout } from './entry.js';
import { isOwnedBy, loadTeam, readIdentity } from './team.js';

let root: string;

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), 'team-test-'));
  mkdirSync(path.join(root, '.backlog', '.dispatch'), { recursive: true });
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

function writeTeam(text: string): void {
  writeFileSync(path.join(root, '.backlog', 'team.yaml'), text);
}

function writeIdentity(text: string): void {
  writeFileSync(path.join(root, '.backlog', '.dispatch', 'assignee'), text);
}

const ANA = `developers:
  - id: ana
    name: Ana Pérez
    email: ana@example.com
`;

describe('loadTeam', () => {
  it('returns the developers of a valid roster', () => {
    writeTeam(ANA + '  - id: bo\n    name: Bo\n    email: bo@example.com\n');
    const result = loadTeam(root);

    assert.equal(result.ok, true);
    assert.deepEqual(result.ok && result.developers, [
      { id: 'ana', name: 'Ana Pérez', email: 'ana@example.com' },
      { id: 'bo', name: 'Bo', email: 'bo@example.com' },
    ]);
  });

  it('accepts an empty developers list and resolves nobody', () => {
    writeTeam('developers: []\n');
    const result = loadTeam(root);

    assert.deepEqual(result, { ok: true, developers: [] });
  });

  it('reports a missing key naming the entry and the key', () => {
    writeTeam('developers:\n  - id: ana\n    name: Ana\n');
    const result = loadTeam(root);

    assert.equal(result.ok, false);
    assert.match(!result.ok ? result.reason : '', /ana/);
    assert.match(!result.ok ? result.reason : '', /email/);
  });

  it('reports an extra key (a token would be a secret in git) naming the entry and the key', () => {
    writeTeam(ANA + '    token: ghp_secret\n');
    const result = loadTeam(root);

    assert.equal(result.ok, false);
    assert.match(!result.ok ? result.reason : '', /ana/);
    assert.match(!result.ok ? result.reason : '', /token/);
    assert.doesNotMatch(!result.ok ? result.reason : '', /ghp_secret/, 'the value must never be echoed');
  });

  it('reports a duplicated id naming it', () => {
    writeTeam(ANA + '  - id: ana\n    name: Other\n    email: o@example.com\n');
    const result = loadTeam(root);

    assert.equal(result.ok, false);
    assert.match(!result.ok ? result.reason : '', /duplicate/i);
    assert.match(!result.ok ? result.reason : '', /ana/);
  });

  it('reports a missing file naming its path', () => {
    const result = loadTeam(root);

    assert.equal(result.ok, false);
    assert.match(!result.ok ? result.reason : '', /\.backlog\/team\.yaml/);
  });

  it('reports a file whose root has no developers list', () => {
    writeTeam('people: []\n');
    const result = loadTeam(root);

    assert.equal(result.ok, false);
    assert.match(!result.ok ? result.reason : '', /developers/);
  });

  it('reports unparsable YAML instead of throwing', () => {
    writeTeam('developers: [unclosed\n');
    const result = loadTeam(root);

    assert.equal(result.ok, false);
  });
});

describe('readIdentity', () => {
  const developers = [{ id: 'ana', name: 'Ana', email: 'ana@example.com' }];

  it('reports a missing file with how to declare it', () => {
    const result = readIdentity(root, developers);

    assert.equal(result.ok, false);
    assert.equal(!result.ok && result.cause, 'missing');
    assert.match(!result.ok ? result.reason : '', /backlog:daemon install --assignee/);
  });

  it('reports an empty file', () => {
    writeIdentity('  \n');
    const result = readIdentity(root, developers);

    assert.equal(!result.ok && result.cause, 'empty');
  });

  it('reports an id that the roster does not carry, naming it', () => {
    writeIdentity('zoe\n');
    const result = readIdentity(root, developers);

    assert.equal(!result.ok && result.cause, 'unknown');
    assert.match(!result.ok ? result.reason : '', /zoe/);
  });

  it('returns the id of a valid identity, trimmed', () => {
    writeIdentity('ana\n');

    assert.deepEqual(readIdentity(root, developers), { ok: true, id: 'ana' });
  });

  it('reads the same file from a worktree path, because the main checkout is resolved from git topology', () => {
    writeIdentity('ana\n');
    const worktree = path.join(root, '.claude', 'worktrees', 'T-1');
    const mainCheckout = resolveMainCheckout({
      cwd: worktree,
      gitCommonDir: () => path.join(root, '.git'),
    });

    assert.deepEqual(readIdentity(mainCheckout, developers), { ok: true, id: 'ana' });
  });
});

describe('isOwnedBy', () => {
  it('is true only for exactly one assignee equal to @<identity>', () => {
    assert.equal(isOwnedBy({ assignees: ['@ana'] }, 'ana'), true);
  });

  it('is false for an unassigned task', () => {
    assert.equal(isOwnedBy({ assignees: [] }, 'ana'), false);
  });

  it('is false for another developer', () => {
    assert.equal(isOwnedBy({ assignees: ['@bo'] }, 'ana'), false);
  });

  it('is false when the identity is only one of two assignees (one task, one developer)', () => {
    assert.equal(isOwnedBy({ assignees: ['@ana', '@bo'] }, 'ana'), false);
  });

  it('does not match a bare id without the @ prefix', () => {
    assert.equal(isOwnedBy({ assignees: ['ana'] }, 'ana'), false);
  });
});
