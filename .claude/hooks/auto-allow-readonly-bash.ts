#!/usr/bin/env tsx
/**
 * PreToolUse hook (matcher: Bash) — auto-approves Bash commands that are provably read-only.
 *
 * Why it exists: when any `Read(...)` deny rule is configured, Claude Code prompts for every
 * command shaped `cd <dir> && grep ... <relative path>` because it cannot resolve the relative
 * path statically ("a directory that cannot be determined here"). No `allow` rule suppresses that
 * check, and sub-agents (code review, exploration) emit that shape constantly, so a human ends up
 * clicking YES for every grep. A PreToolUse hook that answers `permissionDecision: "allow"` runs
 * BEFORE the permission system and does suppress it — this hook does so only for commands whose
 * every segment is a known read-only tool and that touch no protected secret path.
 *
 * Safety model (all three must hold, otherwise the hook stays silent and the normal permission
 * flow decides — it NEVER emits `deny`):
 *   1. No way to write or execute arbitrary code: output redirections (except to /dev/null or
 *      2>&1), command/process substitution, heredocs, backgrounding, and interpreters
 *      (sh, node, npx, python, xargs, eval, ...) are rejected outright.
 *   2. Every segment's command is in READ_ONLY_COMMANDS; commands with write-capable modes
 *      (sed -i, find -delete/-exec, awk output, git/openspec/pnpm mutating subcommands, curl with a
 *      body or a non-local URL) are rejected by a per-command validator.
 *   3. No token resolves to a protected path (.env*, *.pem, *.key, .ssh/, secrets/, .keys/, ...).
 *      Relative tokens resolve against the `cd` target (absolute literal only) or the tool cwd.
 *
 * Fail-open on any parse error: print nothing, exit 0.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// ---------------------------------------------------------------------------
// Policy tables — extend here, never by special-casing inside decide()
// ---------------------------------------------------------------------------

/** Paths a read-only command must never be auto-approved to touch. Matched against the raw token and its resolved absolute form. */
export const PROTECTED_PATH_PATTERNS: readonly RegExp[] = [
  /(^|\/)\.env(\.|$)/,
  /\.(pem|key|p12|pfx)$/i,
  /(^|\/)secrets(\/|$)/,
  /(^|\/)\.ssh(\/|$)/,
  /(^|\/)\.keys(\/|$)/,
  /(^|\/)\.aws(\/|$)/,
  /credentials/i,
  /(^|\/)\.config\/gh(\/|$)/,
  /Library\/Keychains/,
];

type Validator = (args: readonly string[]) => boolean;

const alwaysOk: Validator = () => true;

const hasFlagLetter = (args: readonly string[], letter: string): boolean =>
  args.some((a) => /^-[A-Za-z]+$/.test(a) && a.includes(letter));

const GIT_READ_SUBCOMMANDS = new Set([
  'status', 'diff', 'log', 'show', 'blame', 'rev-parse', 'ls-files', 'check-ignore', 'describe',
  'grep', 'shortlog',
]);
const GIT_BRANCH_FLAGS = new Set(['-r', '-a', '--show-current', '--contains', '--list', '-v', '-vv', '--all', '--remotes']);
const OPENSPEC_READ_SUBCOMMANDS = new Set(['status', 'instructions', 'list', 'show', 'view', 'validate', 'schemas', 'context']);
const PNPM_READ_SUBCOMMANDS = new Set(['ls', 'list', 'why']);
const CURL_BODY_FLAGS = /^(-X|--request|-d|--data.*|-F|--form|-T|--upload-file|-u|--user|-K|--config)$/;
const LOCAL_URL = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/;

const validateGit: Validator = (args) => {
  const rest = [...args];
  // Global options that keep git read-only.
  while (rest.length && (rest[0] === '-C' || rest[0] === '--no-pager' || rest[0] === '-c')) {
    rest.splice(0, rest[0] === '--no-pager' ? 1 : 2);
  }
  const [sub, ...subArgs] = rest;
  if (!sub) return false;
  if (GIT_READ_SUBCOMMANDS.has(sub)) return true;
  if (sub === 'branch') return subArgs.every((a) => GIT_BRANCH_FLAGS.has(a) || !a.startsWith('-') && subArgs.includes('--contains'));
  if (sub === 'worktree') return subArgs[0] === 'list';
  if (sub === 'stash') return subArgs[0] === 'list';
  if (sub === 'remote') return subArgs.length === 0 || subArgs[0] === '-v' || subArgs[0] === 'show';
  if (sub === 'tag') return subArgs.length === 0 || subArgs[0] === '-l' || subArgs[0] === '--list';
  return false;
};

const validateOpenspec: Validator = (args) => {
  const [sub, next] = args;
  if (!sub) return false;
  if (OPENSPEC_READ_SUBCOMMANDS.has(sub)) return true;
  return sub === 'store' && next === 'list';
};

const validatePnpm: Validator = (args) => {
  const rest = [...args];
  if (rest[0] === '--filter' || rest[0] === '-F') rest.splice(0, 2);
  return rest.length > 0 && PNPM_READ_SUBCOMMANDS.has(rest[0]);
};

const validateCurl: Validator = (args) => {
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (CURL_BODY_FLAGS.test(a)) return false;
    if ((a === '-o' || a === '--output') && args[i + 1] !== '/dev/null') return false;
    if (/^https?:\/\//i.test(a) && !LOCAL_URL.test(a)) return false;
  }
  return args.some((a) => LOCAL_URL.test(a));
};

/** Read-only command → validator over its arguments. Absent = not auto-approvable. */
export const READ_ONLY_COMMANDS: Readonly<Record<string, Validator>> = {
  grep: alwaysOk, rg: alwaysOk, cat: alwaysOk, head: alwaysOk, tail: alwaysOk, wc: alwaysOk,
  ls: alwaysOk, eza: alwaysOk, tree: alwaysOk, stat: alwaysOk, file: alwaysOk, pwd: alwaysOk,
  echo: alwaysOk, printf: alwaysOk, true: alwaysOk, false: alwaysOk, test: alwaysOk, '[': alwaysOk,
  which: alwaysOk, type: alwaysOk, sort: alwaysOk, uniq: alwaysOk, cut: alwaysOk, tr: alwaysOk,
  diff: alwaysOk, cmp: alwaysOk, jq: alwaysOk, bat: alwaysOk, less: alwaysOk, more: alwaysOk,
  basename: alwaysOk, dirname: alwaysOk, realpath: alwaysOk, readlink: alwaysOk, date: alwaysOk,
  printenv: alwaysOk, lsof: alwaysOk,
  env: (args) => args.length === 0,
  sed: (args) => hasFlagLetter(args, 'n') && !hasFlagLetter(args, 'i') && !args.some((a) => a.startsWith('--in-place')),
  find: (args) => !args.some((a) => ['-delete', '-exec', '-execdir', '-ok', '-okdir'].includes(a) || a.startsWith('-fprint')),
  awk: (args) => !args.some((a) => a.includes('>') || a.includes('system(')),
  git: validateGit,
  openspec: validateOpenspec,
  pnpm: validatePnpm,
  curl: validateCurl,
};

// ---------------------------------------------------------------------------
// Shell-shape analysis
// ---------------------------------------------------------------------------

const SUBSTITUTION_OR_HEREDOC = /\$\(|`|<\(|>\(|<</;
const HARMLESS_REDIRECTIONS = /([12]?>\s*\/dev\/null|&>\s*\/dev\/null|2>&1)/g;

/** Splits on unquoted `&&`, `||`, `;`, `|`, newline. Returns null when the shape is not analysable (lone `&`, `|&`). */
function splitSegments(command: string): string[] | null {
  const segments: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < command.length; i++) {
    const ch = command[i];
    if (quote) {
      current += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === '&' || ch === '|') {
      const next = command[i + 1];
      if (next === ch) {
        segments.push(current);
        current = '';
        i++;
        continue;
      }
      if (ch === '|' && next !== '&') {
        segments.push(current);
        current = '';
        continue;
      }
      return null;
    }
    if (ch === ';' || ch === '\n') {
      segments.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  if (quote) return null;
  segments.push(current);
  return segments.map((s) => s.trim()).filter((s) => s.length > 0);
}

/** Whitespace tokenizer that keeps quoted strings together and strips the quotes. */
function tokenize(segment: string): string[] {
  const words: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  let hasContent = false;
  for (const ch of segment) {
    if (quote) {
      if (ch === quote) quote = null;
      else current += ch;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      hasContent = true;
      continue;
    }
    if (/\s/.test(ch)) {
      if (hasContent) words.push(current);
      current = '';
      hasContent = false;
      continue;
    }
    current += ch;
    hasContent = true;
  }
  if (hasContent) words.push(current);
  return words;
}

const looksLikePath = (token: string): boolean =>
  token.includes('/') || token.startsWith('.') || /\.(env|pem|key|p12|pfx)$/i.test(token);

function touchesProtectedPath(token: string, base: string): boolean {
  const candidates = [token, path.resolve(base, token.replace(/^--?[a-zA-Z-]+=/, ''))];
  return candidates.some((c) => PROTECTED_PATH_PATTERNS.some((re) => re.test(c)));
}

export interface DecideContext {
  projectDir: string;
  cwd?: string;
}

export interface Decision {
  allow: boolean;
  reason: string;
}

export function decide(command: string, ctx: DecideContext): Decision {
  if (SUBSTITUTION_OR_HEREDOC.test(command)) return { allow: false, reason: 'substitution or heredoc' };
  const withoutHarmless = command.replace(HARMLESS_REDIRECTIONS, '');
  if (/[<>]/.test(stripQuoted(withoutHarmless))) return { allow: false, reason: 'redirection' };

  const segments = splitSegments(command);
  if (!segments) return { allow: false, reason: 'unanalysable shape' };

  let base = ctx.cwd ?? ctx.projectDir;
  const heads: string[] = [];
  for (const segment of segments) {
    const words = tokenize(segment);
    while (words.length && (/^[A-Za-z_][A-Za-z0-9_]*=/.test(words[0]) || words[0] === 'time' || words[0] === 'command')) {
      words.shift();
    }
    const [cmd, ...args] = words;
    if (!cmd) return { allow: false, reason: 'empty segment' };

    if (cmd === 'cd') {
      const target = args[0];
      if (!target || !target.startsWith('/') || /[$~*?]/.test(target) || args.length > 1) {
        return { allow: false, reason: 'cd to a non-literal path' };
      }
      base = target;
      continue;
    }

    if (cmd.includes('/')) return { allow: false, reason: `path-invoked command ${cmd}` };
    const validator = READ_ONLY_COMMANDS[cmd];
    if (!validator || !validator(args)) return { allow: false, reason: `not read-only: ${cmd}` };

    for (const token of args) {
      if (looksLikePath(token) && touchesProtectedPath(token, base)) {
        return { allow: false, reason: `protected path: ${token}` };
      }
    }
    heads.push(cmd);
  }

  if (heads.length === 0) return { allow: false, reason: 'no command' };
  return { allow: true, reason: `read-only: ${heads.join(' | ')}` };
}

/** Removes quoted spans so operators inside strings (e.g. an awk program) do not count as shell redirections. */
function stripQuoted(command: string): string {
  return command.replace(/"[^"]*"|'[^']*'/g, '""');
}

// ---------------------------------------------------------------------------
// Hook entrypoint
// ---------------------------------------------------------------------------

interface HookInput {
  tool_name?: string;
  tool_input?: { command?: string };
  cwd?: string;
}

export function respond(input: HookInput, projectDir: string): string | null {
  if (input.tool_name !== 'Bash' || typeof input.tool_input?.command !== 'string') return null;
  const decision = decide(input.tool_input.command, { projectDir, cwd: input.cwd });
  if (!decision.allow) return null;
  return JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'allow',
      permissionDecisionReason: decision.reason,
    },
  });
}

async function main(): Promise<void> {
  try {
    const raw = fs.readFileSync(0, 'utf8');
    const input = JSON.parse(raw) as HookInput;
    const out = respond(input, process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
    if (out) process.stdout.write(out);
  } catch {
    // Fail-open: a broken hook must never block the agent; the normal permission flow decides.
  }
}

function isInvokedDirectly(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return fs.realpathSync(entry) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isInvokedDirectly()) void main();
