/**
 * daemon.ts — `pnpm backlog:daemon install --assignee @<id> | status | uninstall`: one dispatcher
 * daemon (a launchd agent) per repository, installed by one command instead of the manual
 * procedure the README used to describe.
 *
 * Implements `specs/backlog-task-dispatcher/spec.md` — "One command installs one dispatcher daemon
 * per repository" and the per-repository timer of "Three dispatch triggers". The agent's label is
 * derived from the repository and its working directory is that repository's main checkout, so two
 * repositories on one machine run two agents that never share a lock, a slot or a log.
 *
 * Every effect (files, `plutil`, `launchctl`, the PATH lookup) is injected through `DaemonEffects`,
 * so the command is unit-tested without touching `~/Library/LaunchAgents` (`daemon.test.ts`);
 * `main` at the bottom binds the real ones.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readBoardCliVersion, unsupportedBoardCli } from './board-cli.js';
import { resolveContext } from './entry.js';
import {
  IDENTITY_RELATIVE_PATH,
  loadTeam,
  readIdentity,
  type Developer,
  type IdentityLoad,
  type TeamLoad,
} from './team.js';

const LABEL_PREFIX = 'dev.aurora.backlog-dispatch';
const TEMPLATE_RELATIVE_PATH = 'scripts/backlog/dev.aurora.backlog-dispatch.plist';

/**
 * The binaries the pass and its workers call, whose directories the agent's PATH must list: launchd
 * hands a job a bare PATH, so a missing one fails every task that needs it with `command not found`.
 */
const REQUIRED_BINARIES = ['npx', 'pnpm', 'backlog', 'claude', 'gh', 'openspec', 'catalyst'];
const SYSTEM_PATH = '/usr/bin:/bin:/usr/sbin:/sbin';

const USAGE = 'usage: pnpm backlog:daemon install --assignee @<id> | status | uninstall';

export const DAEMON_EXIT = { OK: 0, FAILURE: 1, USAGE: 2 } as const;
export type DaemonExitCode = (typeof DAEMON_EXIT)[keyof typeof DAEMON_EXIT];

export interface DaemonEffects {
  mainCheckoutPath: string;
  /** `~/Library/LaunchAgents`. */
  agentsDir: string;
  uid: number;
  /** Where the rendered agent is written and linted before it is moved into place. */
  tempPlistPath: string;
  loadTeam(): TeamLoad;
  readIdentity(developers: readonly Developer[]): IdentityLoad;
  writeIdentity(id: string): void;
  readTemplate(): string;
  /** Absolute path of a binary on the PATH of this shell, or `null`. */
  locateBinary(name: string): string | null;
  /** The output of `backlog --version`; throws when it cannot run. */
  boardCliVersion(): string;
  readFile(filePath: string): string | null;
  writeFile(filePath: string, text: string): void;
  moveFile(from: string, to: string): void;
  removeFile(filePath: string): void;
  plutilLint(filePath: string): { ok: boolean; output: string };
  launchctl(args: string[]): { status: number; output: string };
  log(line: string): void;
  error(line: string): void;
}

/** `dev.aurora.backlog-dispatch.<slug>`, the slug being the lowercased basename of the checkout. */
export function agentLabelFor(mainCheckoutPath: string): string {
  const slug = path.basename(mainCheckoutPath).toLowerCase().replace(/[^a-z0-9-]/g, '-');
  return `${LABEL_PREFIX}.${slug}`;
}

export interface PlistValues {
  label: string;
  nodeBin: string;
  repoRoot: string;
  path: string;
}

/** Fills every occurrence of the four markers. Values go in literally, never as a replace pattern. */
export function renderPlist(template: string, values: PlistValues): string {
  return template
    .replaceAll('__LABEL__', () => values.label)
    .replaceAll('__NODE_BIN__', () => values.nodeBin)
    .replaceAll('__REPO_ROOT__', () => values.repoRoot)
    .replaceAll('__PATH__', () => values.path);
}

const WORKING_DIRECTORY = /<key>WorkingDirectory<\/key>\s*<string>([^<]*)<\/string>/;

/** launchd's answers for "this service is not loaded", which `bootout` may get and is fine with. */
const NOT_LOADED = /no such process|could not find service|not found/i;

function workingDirectoryOf(plistText: string | null): string | null {
  return plistText === null ? null : (WORKING_DIRECTORY.exec(plistText)?.[1] ?? null);
}

/** Resolves the PATH the agent needs, or names the first binary that is missing. */
function resolveAgentPath(
  fx: DaemonEffects,
): { ok: true; nodeBin: string; path: string } | { ok: false; reason: string } {
  const directories: string[] = [];
  for (const name of REQUIRED_BINARIES) {
    const located = fx.locateBinary(name);
    if (located === null) {
      return {
        ok: false,
        reason: `\`${name}\` is not on the PATH of this shell; the agent's workers need it. Install it and run the command again.`,
      };
    }
    const directory = path.dirname(located);
    if (!directories.includes(directory)) directories.push(directory);
  }
  // `npx` is first in REQUIRED_BINARIES: its directory is the node the dispatcher must use.
  const nodeBin = path.dirname(fx.locateBinary('npx') as string);
  return { ok: true, nodeBin, path: [...directories, SYSTEM_PATH].join(':') };
}

function parseAssignee(argv: readonly string[]): string | null {
  const index = argv.indexOf('--assignee');
  const value = index === -1 ? undefined : argv[index + 1];
  return value !== undefined && value.startsWith('@') && value.length > 1 ? value.slice(1) : null;
}

function install(argv: readonly string[], fx: DaemonEffects): DaemonExitCode {
  const id = parseAssignee(argv);
  if (id === null) {
    fx.error(`install needs --assignee @<id>. ${USAGE}`);
    return DAEMON_EXIT.USAGE;
  }

  const team = fx.loadTeam();
  if (!team.ok) {
    fx.error(team.reason);
    return DAEMON_EXIT.FAILURE;
  }
  if (!team.developers.some((developer) => developer.id === id)) {
    fx.error(`the id "${id}" is not in .backlog/team.yaml; add the developer there first.`);
    return DAEMON_EXIT.FAILURE;
  }

  fx.writeIdentity(id);

  const label = agentLabelFor(fx.mainCheckoutPath);
  const plistPath = path.join(fx.agentsDir, `${label}.plist`);
  const agentPath = resolveAgentPath(fx);
  if (!agentPath.ok) {
    fx.error(agentPath.reason);
    return DAEMON_EXIT.FAILURE;
  }

  const unsupported = unsupportedBoardCli(fx.boardCliVersion);
  if (unsupported !== null) {
    fx.error(unsupported);
    return DAEMON_EXIT.FAILURE;
  }

  const rendered = renderPlist(fx.readTemplate(), {
    label,
    nodeBin: agentPath.nodeBin,
    repoRoot: fx.mainCheckoutPath,
    path: agentPath.path,
  });
  const leftover = rendered.match(/__[A-Z_]+__/g);
  if (leftover !== null) {
    fx.error(`the rendered agent still has template markers (${[...new Set(leftover)].join(', ')}); not installed.`);
    return DAEMON_EXIT.FAILURE;
  }
  fx.writeFile(fx.tempPlistPath, rendered);
  const lint = fx.plutilLint(fx.tempPlistPath);
  if (!lint.ok) {
    fx.removeFile(fx.tempPlistPath);
    fx.error(`the rendered agent failed plutil -lint; not installed: ${lint.output}`);
    return DAEMON_EXIT.FAILURE;
  }

  // Two repositories with the same basename get the same label: without this check the second
  // install would overwrite the first one's agent and silently stop its dispatcher.
  const existingWorkingDirectory = workingDirectoryOf(fx.readFile(plistPath));
  if (existingWorkingDirectory !== null && existingWorkingDirectory !== fx.mainCheckoutPath) {
    fx.removeFile(fx.tempPlistPath);
    fx.error(
      `${plistPath} already belongs to the repository at ${existingWorkingDirectory}; ` +
        'not overwriting it. Two repositories share the folder name, so they would share the label.',
    );
    return DAEMON_EXIT.FAILURE;
  }

  fx.moveFile(fx.tempPlistPath, plistPath);

  const bootout = fx.launchctl(['bootout', `gui/${fx.uid}/${label}`]);
  if (bootout.status !== 0 && !NOT_LOADED.test(bootout.output)) {
    fx.error(`launchctl bootout failed: ${bootout.output}`);
    return DAEMON_EXIT.FAILURE;
  }
  const bootstrap = fx.launchctl(['bootstrap', `gui/${fx.uid}`, plistPath]);
  if (bootstrap.status !== 0) {
    fx.error(`launchctl bootstrap failed: ${bootstrap.output}`);
    return DAEMON_EXIT.FAILURE;
  }

  fx.log(`installed ${label} for @${id}, working directory ${fx.mainCheckoutPath}`);
  return DAEMON_EXIT.OK;
}

function status(fx: DaemonEffects): DaemonExitCode {
  const label = agentLabelFor(fx.mainCheckoutPath);
  const plistPath = path.join(fx.agentsDir, `${label}.plist`);

  const team = fx.loadTeam();
  const identity = team.ok
    ? fx.readIdentity(team.developers)
    : ({ ok: false, reason: team.reason } as const);
  const loaded = fx.launchctl(['print', `gui/${fx.uid}/${label}`]).status === 0;

  fx.log(`identity: ${identity.ok ? identity.id : `none (${identity.reason})`}`);
  fx.log(`label: ${label}`);
  fx.log(`loaded: ${loaded ? 'yes' : 'no'}`);
  fx.log(`working directory: ${workingDirectoryOf(fx.readFile(plistPath)) ?? 'none'}`);
  return DAEMON_EXIT.OK;
}

function uninstall(fx: DaemonEffects): DaemonExitCode {
  const label = agentLabelFor(fx.mainCheckoutPath);
  const plistPath = path.join(fx.agentsDir, `${label}.plist`);

  const installedWorkingDirectory = workingDirectoryOf(fx.readFile(plistPath));
  if (installedWorkingDirectory !== null && installedWorkingDirectory !== fx.mainCheckoutPath) {
    fx.error(
      `${plistPath} belongs to the repository at ${installedWorkingDirectory}, not this one; leaving it alone.`,
    );
    return DAEMON_EXIT.FAILURE;
  }

  const bootout = fx.launchctl(['bootout', `gui/${fx.uid}/${label}`]);
  if (bootout.status !== 0 && !NOT_LOADED.test(bootout.output)) {
    fx.error(`launchctl bootout failed: ${bootout.output}`);
    return DAEMON_EXIT.FAILURE;
  }
  if (installedWorkingDirectory !== null) {
    fx.removeFile(plistPath);
  }
  // The identity file stays: the interactive Task Gate still reads it.
  fx.log(`uninstalled ${label}`);
  return DAEMON_EXIT.OK;
}

/** The whole command over injected effects; returns the process exit code. */
export function runDaemon(argv: readonly string[], fx: DaemonEffects): DaemonExitCode {
  const [subcommand, ...rest] = argv;
  switch (subcommand) {
    case 'install':
      return install(rest, fx);
    case 'status':
      return status(fx);
    case 'uninstall':
      return uninstall(fx);
    default:
      fx.error(USAGE);
      return DAEMON_EXIT.USAGE;
  }
}

// ── Real effects ───────────────────────────────────────────────────────────────

function locateOnPath(name: string): string | null {
  for (const directory of (process.env.PATH ?? '').split(path.delimiter)) {
    const candidate = path.join(directory, name);
    try {
      fs.accessSync(candidate, fs.constants.X_OK);
      return candidate;
    } catch {
      // not in this directory
    }
  }
  return null;
}

function realEffects(mainCheckoutPath: string): DaemonEffects {
  const run = (command: string, args: string[]): { status: number; output: string } => {
    const result = spawnSync(command, args, { encoding: 'utf8' });
    return { status: result.status ?? 1, output: `${result.stdout}${result.stderr}`.trim() };
  };
  return {
    mainCheckoutPath,
    agentsDir: path.join(os.homedir(), 'Library', 'LaunchAgents'),
    uid: os.userInfo().uid,
    tempPlistPath: path.join(os.tmpdir(), `${agentLabelFor(mainCheckoutPath)}.plist`),
    loadTeam: () => loadTeam(mainCheckoutPath),
    readIdentity: (developers) => readIdentity(mainCheckoutPath, developers),
    writeIdentity: (id) => {
      const file = path.join(mainCheckoutPath, IDENTITY_RELATIVE_PATH);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, `${id}\n`);
    },
    readTemplate: () => fs.readFileSync(path.join(mainCheckoutPath, TEMPLATE_RELATIVE_PATH), 'utf8'),
    locateBinary: locateOnPath,
    boardCliVersion: readBoardCliVersion,
    readFile: (filePath) => (fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : null),
    writeFile: (filePath, text) => {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, text);
    },
    moveFile: (from, to) => {
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.copyFileSync(from, to);
      fs.rmSync(from);
    },
    removeFile: (filePath) => fs.rmSync(filePath, { force: true }),
    plutilLint: (filePath) => {
      const result = run('plutil', ['-lint', filePath]);
      return { ok: result.status === 0, output: result.output };
    },
    launchctl: (args) => run('launchctl', args),
    log: (line) => console.log(line),
    error: (line) => console.error(line),
  };
}

function main(argv: string[]): DaemonExitCode {
  try {
    const cwd = process.cwd();
    const { mainCheckoutPath } = resolveContext({
      cwd,
      env: process.env,
      gitCommonDir: () =>
        execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd, encoding: 'utf8' }),
    });
    return runDaemon(argv, realEffects(mainCheckoutPath));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return DAEMON_EXIT.FAILURE;
  }
}

// Entry-point guard: `daemon.test.ts` imports this module, which must not run the command.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
