/**
 * TDD spec for `scripts/backlog/board-cli.ts`, the version check of the `backlog` CLI.
 *
 * Runner: `node --import tsx --test scripts/backlog/board-cli.test.ts`
 */
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { unsupportedBoardCli } from './board-cli.js';

describe('unsupportedBoardCli', () => {
  for (const version of ['2.1.0', '2.4.1', '2.10.0\n']) {
    it(`accepts ${JSON.stringify(version)}`, () => {
      assert.equal(
        unsupportedBoardCli(() => version),
        null,
      );
    });
  }

  for (const version of ['1.57.4', '2.0.3', '3.0.0', '12.1.0', 'unexpected text', '']) {
    it(`refuses ${JSON.stringify(version)}, naming it and the version needed`, () => {
      const reason = unsupportedBoardCli(() => version) ?? '';
      assert.ok(reason.includes(`"${version.trim()}"`), reason);
      assert.match(reason, /2\.1/);
    });
  }

  it('reports a CLI that cannot run', () => {
    const reason = unsupportedBoardCli(() => {
      throw new Error('spawnSync backlog ENOENT');
    });
    assert.match(reason ?? '', /ENOENT/);
  });
});

// The real entry point over a stand-in CLI: what matters is that NOTHING else reaches the CLI, since
// a new major version converts the data on its first project command.
describe('dispatch.ts with an unsupported CLI', () => {
  it('asks for the version and runs no other command, not even to admit a queued task', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-version-'));
    try {
      const bin = path.join(root, 'bin');
      const calls = path.join(root, 'calls.log');
      fs.mkdirSync(bin);
      fs.writeFileSync(
        path.join(bin, 'backlog'),
        `#!/bin/sh\necho "$*" >> "${calls}"\necho 3.0.0\n`,
        {
          mode: 0o755,
        },
      );
      fs.writeFileSync(path.join(bin, 'osascript'), '#!/bin/sh\n', { mode: 0o755 });
      const project = path.join(root, 'project');
      execFileSync('git', ['init', '-q', project]);

      const { BACKLOG_CWD: _cwd, BACKLOG_DISPATCH_ACTIVE: _active, ...env } = process.env;
      const result = spawnSync(
        process.execPath,
        [
          '--import',
          createRequire(import.meta.url).resolve('tsx'),
          path.join(import.meta.dirname, 'dispatch.ts'),
        ],
        {
          cwd: project,
          encoding: 'utf8',
          env: {
            ...env,
            PATH: `${bin}${path.delimiter}${env.PATH}`,
            TASK_ID: 'T-1',
            OLD_STATUS: 'To Do',
            NEW_STATUS: 'Queued',
          },
        },
      );

      assert.equal(result.status, 1, result.stderr);
      assert.match(result.stderr, /"3\.0\.0"/);
      assert.equal(fs.readFileSync(calls, 'utf8'), '--version\n');
    } finally {
      fs.rmSync(root, { recursive: true });
    }
  });
});
