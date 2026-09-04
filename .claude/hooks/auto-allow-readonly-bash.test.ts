/**
 * Behavior contract for the read-only Bash auto-approval hook — runs against the REAL `decide`
 * and `respond` exported from `./auto-allow-readonly-bash.ts`, plus one end-to-end spawn per
 * outcome to pin the stdin→stdout contract the harness relies on.
 *
 * Runner: `node --test` through `tsx` (`pnpm test:hooks`).
 *
 * The table below is the policy. Every "no decision" row is a command the hook must hand back to
 * the normal permission flow; a regression that lets one of them through is a security bug, so
 * add the failing shape here before touching the policy tables in the hook.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { decide, respond } from './auto-allow-readonly-bash.ts';

const HOOK = fileURLToPath(new URL('./auto-allow-readonly-bash.ts', import.meta.url));
const PROJECT = '/Users/carlos/Projects/aurora/aurora-catalyst';
const ctx = { projectDir: PROJECT };

const ALLOWED: string[] = [
  `cd ${PROJECT} && grep -rn "permissionsLoaded\\b" frontend/src --include=*.ts | grep -v spec.ts`,
  `grep -n x ${PROJECT}/frontend/src/a.ts; echo ---; sed -n 1,20p ${PROJECT}/frontend/src/a.ts`,
  `git -C ${PROJECT} status --short`,
  `git -C ${PROJECT} diff --stat | tail -5`,
  `git branch -r --contains abc123`,
  `openspec status --change x --json`,
  `openspec instructions apply --change "x" --json`,
  `curl -s -o /dev/null -w '%{http_code}' http://localhost:4201/`,
  `grep foo ${PROJECT}/x.ts 2>/dev/null; echo "EXIT=$?"`,
  `ls -la ${PROJECT}/frontend > /dev/null && echo ok`,
  `find ${PROJECT}/frontend/src -name "*.spec.ts" | wc -l`,
  `awk '{ print $1 }' ${PROJECT}/frontend/package.json`,
  `pnpm --filter aurora-front ls`,
  `rg -l --hidden -g '!node_modules' -i 'defaultRedirection' ${PROJECT}/frontend/src`,
  `FOO=bar grep foo ${PROJECT}/x.ts`,
  `lsof -nP -iTCP:4201 -sTCP:LISTEN | tail -1`,
  `git worktree list`,
];

const NO_DECISION: Array<[string, string]> = [
  [`cd ${PROJECT} && rm -rf x`, 'rm is not read-only'],
  [`grep foo ${PROJECT}/x.ts > out.txt`, 'output redirection'],
  [`grep foo ${PROJECT}/x.ts >> out.txt`, 'append redirection'],
  [`cat $(echo /etc/passwd)`, 'command substitution'],
  ['cat `echo /etc/passwd`', 'backtick substitution'],
  [`sed -i 's/a/b/' ${PROJECT}/f`, 'sed in place'],
  [`sed 's/a/b/' ${PROJECT}/f`, 'sed without -n'],
  [`find . -name x -delete`, 'find -delete'],
  [`find . -name x -exec rm {} \\;`, 'find -exec'],
  [`cat ${PROJECT}/backend/.env`, 'protected .env'],
  [`cd ${PROJECT} && cat .env.local`, 'protected .env.* after cd'],
  [`grep secret ${PROJECT}/backend/.keys/private.pem`, 'protected .keys and .pem'],
  [`cat ~/.ssh/id_rsa`, 'protected .ssh'],
  [`cat ${PROJECT}/config/secrets/db.json`, 'protected secrets dir'],
  [`cd $HOME && ls`, 'cd to a variable'],
  [`cd frontend && ls`, 'cd to a relative path'],
  [`git push origin main`, 'git push'],
  [`git branch -D x`, 'git branch delete'],
  [`git checkout -- .`, 'git checkout'],
  [`git stash`, 'git stash without list'],
  [`openspec new change "x"`, 'openspec write'],
  [`pnpm install`, 'pnpm install'],
  [`pnpm --filter aurora-front test`, 'pnpm test (executes code)'],
  [`npx tsx x.ts`, 'npx executes code'],
  [`bash -c "ls"`, 'shell interpreter'],
  [`ls | xargs rm`, 'xargs'],
  [`awk '{print > "f"}' x`, 'awk output redirection'],
  [`awk '{system("rm x")}' x`, 'awk system()'],
  [`curl -X POST http://localhost:9080/graphql`, 'curl with method'],
  [`curl -d '{}' http://localhost:9080/graphql`, 'curl with body'],
  [`curl -s https://example.com`, 'curl to a non-local origin'],
  [`curl -s -o out.html http://localhost:4201/`, 'curl writing a file'],
  [`cat <<EOF\nhello\nEOF`, 'heredoc'],
  [`grep foo x.ts &`, 'backgrounding'],
  [`grep foo x.ts |& tee log`, 'pipe with stderr'],
  [`/usr/bin/grep foo x.ts`, 'path-invoked binary'],
  [`env FOO=1 grep x y`, 'env with arguments'],
  [`echo hi; node -e "process.exit()"`, 'node interpreter'],
  [`tee out.txt`, 'tee'],
];

describe('decide(): read-only shapes are allowed', () => {
  for (const command of ALLOWED) {
    it(command, () => {
      const decision = decide(command, ctx);
      assert.equal(decision.allow, true, decision.reason);
      assert.match(decision.reason, /^read-only: /);
    });
  }
});

describe('decide(): everything else yields no decision', () => {
  for (const [command, why] of NO_DECISION) {
    it(`${why}: ${command.replace(/\n/g, '\\n')}`, () => {
      assert.equal(decide(command, ctx).allow, false);
    });
  }
});

describe('decide(): relative tokens resolve against cd target or cwd', () => {
  it('rejects a relative protected path resolved through the tool cwd', () => {
    assert.equal(decide('cat .env', { projectDir: PROJECT, cwd: `${PROJECT}/backend` }).allow, false);
  });
  it('allows a relative ordinary path under an absolute cd', () => {
    assert.equal(decide(`cd ${PROJECT} && grep -rn foo frontend/src`, ctx).allow, true);
  });
});

describe('respond(): hook output contract', () => {
  it('emits the allow decision JSON for a read-only Bash command', () => {
    const out = respond({ tool_name: 'Bash', tool_input: { command: `grep foo ${PROJECT}/x.ts` } }, PROJECT);
    assert.ok(out);
    const parsed = JSON.parse(out) as { hookSpecificOutput: Record<string, string> };
    assert.equal(parsed.hookSpecificOutput.hookEventName, 'PreToolUse');
    assert.equal(parsed.hookSpecificOutput.permissionDecision, 'allow');
    assert.match(parsed.hookSpecificOutput.permissionDecisionReason, /^read-only: grep$/);
  });
  it('stays silent for a non-Bash tool', () => {
    assert.equal(respond({ tool_name: 'Read', tool_input: { command: 'grep x' } }, PROJECT), null);
  });
  it('stays silent for a mutating command', () => {
    assert.equal(respond({ tool_name: 'Bash', tool_input: { command: 'rm -rf /' } }, PROJECT), null);
  });
  it('never emits deny', () => {
    for (const [command] of NO_DECISION) {
      assert.equal(respond({ tool_name: 'Bash', tool_input: { command } }, PROJECT), null);
    }
  });
});

describe('end to end: stdin → stdout through tsx', () => {
  const run = (input: string) =>
    spawnSync('npx', ['--loglevel=error', 'tsx', HOOK], {
      input,
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: PROJECT },
      timeout: 60_000,
    });

  it('prints the allow JSON and exits 0 for a cd && grep shape', () => {
    const r = run(JSON.stringify({ tool_name: 'Bash', tool_input: { command: `cd ${PROJECT} && grep -rn foo frontend/src` } }));
    assert.equal(r.status, 0, r.stderr);
    assert.equal(JSON.parse(r.stdout).hookSpecificOutput.permissionDecision, 'allow');
  });
  it('prints nothing and exits 0 for a protected read', () => {
    const r = run(JSON.stringify({ tool_name: 'Bash', tool_input: { command: `cat ${PROJECT}/backend/.env` } }));
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, '');
  });
  it('prints nothing and exits 0 for malformed input', () => {
    const r = run('not json');
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, '');
  });
});
