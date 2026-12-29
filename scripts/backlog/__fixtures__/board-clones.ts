/**
 * A bare remote, two clones of it with a seeded board, and a `backlog` command on a private `PATH`
 * directory. CI has no `backlog` CLI, so the stand-in keeps the two facts that task creation depends
 * on: the next number comes from the files of the board, and the output names the task and its file.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const git = (cwd: string, ...args: string[]): string =>
  execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

const FAKE_BACKLOG = `#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const argv = process.argv.slice(2);
if (argv[0] === '--version') { console.log('2.1.1'); process.exit(0); }
if (argv.includes('--help')) { console.log('Usage: backlog task create'); process.exit(0); }
if (argv.includes('--nope')) { console.error("error: unknown option '--nope'"); process.exit(1); }
const draft = argv.includes('--draft');
const dir = path.join(process.cwd(), '.backlog', draft ? 'drafts' : 'tasks');
fs.mkdirSync(dir, { recursive: true });
const numbers = fs.readdirSync(dir).map((name) => Number(/-(\\d+) /.exec(name)?.[1] ?? 0));
const next = Math.max(0, ...numbers) + 1;
const id = draft ? 'DRAFT-' + next : 'T-' + next;
const file = path.join(dir, id.toLowerCase() + ' - ' + argv[2].replaceAll(' ', '-') + '.md');
fs.writeFileSync(file, JSON.stringify(argv));
console.log('Created ' + (draft ? 'draft ' : 'task ') + id + '\\nFile: ' + file);
`;

export interface BoardClones {
  remote: string;
  a: string;
  b: string;
  /** The environment that puts the stand-in `backlog` first on the `PATH`. */
  env: NodeJS.ProcessEnv;
}

export function setupBoardClones(): BoardClones {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'board-clones-')));
  const remote = path.join(root, 'remote.git');
  git(root, 'init', '-q', '--bare', '-b', 'main', remote);
  const clone = (name: string): string => {
    const dir = path.join(root, name);
    git(root, 'clone', '-q', remote, dir);
    git(dir, 'config', 'user.email', `${name}@example.com`);
    git(dir, 'config', 'user.name', name);
    git(dir, 'checkout', '-q', '-B', 'main');
    return dir;
  };
  const a = clone('a');
  fs.mkdirSync(path.join(a, '.backlog', 'tasks'), { recursive: true });
  fs.writeFileSync(path.join(a, '.backlog', 'tasks', 't-1 - seed.md'), 'seed\n');
  fs.writeFileSync(path.join(a, '.gitignore'), '.backlog/.dispatch/\n');
  git(a, 'add', '-A');
  git(a, 'commit', '-q', '-m', 'seed');
  git(a, 'push', '-q', 'origin', 'main');
  const b = clone('b');

  const bin = path.join(root, 'bin');
  fs.mkdirSync(bin);
  fs.writeFileSync(path.join(bin, 'backlog'), FAKE_BACKLOG, { mode: 0o755 });
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    PATH: `${bin}${path.delimiter}${process.env.PATH ?? ''}`,
  };
  delete env.BACKLOG_CWD;
  return { remote, a, b, env };
}

/** The task files that the remote has on `main`, without the seed. */
export function publishedTasks(remote: string): string[] {
  return git(remote, '-c', 'core.quotePath=false', 'ls-tree', '--name-only', 'main', '.backlog/tasks/')
    .split('\n')
    .map((name) => path.basename(name))
    .filter((name) => name !== 't-1 - seed.md');
}
