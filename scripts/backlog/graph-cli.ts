/**
 * graph-cli.ts — the `backlog:graph` executable entry point. Binds `graph.ts`'s pure `runGraphCli`
 * to the real world: the board (via `dispatch.ts`'s `loadAllTasks`), the `backlog` CLI (via
 * `dispatch.ts`'s `realBacklog`), the main-checkout resolution (via `entry.ts`'s `resolveContext`,
 * fed `dispatch.ts`'s `realGitCommonDir`) and stdio.
 *
 * The ONLY module in the `backlog-dependency-graph` capability that imports `dispatch.js` —
 * `graph.ts` itself stays pure over injected effects so `maintenance.ts` (which already imports it
 * for `decideGraphWrite`) never reaches `dispatch.ts` through it. See `types.ts`'s wiring-direction
 * rule ("entry.ts cannot import from dispatch.ts — that is the direction the wiring runs"), which
 * this split keeps intact for the graph code too: graph-cli → dispatch → entry never closes back to
 * graph.
 */
import { fileURLToPath } from 'node:url';
import { loadAllTasks, realBacklog, realGitCommonDir } from './dispatch.js';
import { resolveContext } from './entry.js';
import { GRAPH_CLI_EXIT, runGraphCli, type GraphCliExitCode } from './graph.js';

/**
 * Binds `runGraphCli` to the real board and the real `backlog` CLI, and turns its exit code into
 * `process.exitCode` — never a raw stack trace: a failing `git rev-parse` (or any other setup
 * failure) is caught here and reported the same way `dispatch.ts`'s own `main().catch(...)` does,
 * message only.
 *
 * Resolves the MAIN checkout — where board data lives — through `entry.ts`'s `resolveContext`,
 * exactly like every other dispatcher entry point: `BACKLOG_CWD` first, `git rev-parse
 * --git-common-dir` (via `dispatch.ts`'s `realGitCommonDir`) otherwise. See `resolveContext`'s own
 * doc comment for why `findRepoRoot` cannot be used here — it returns the WORKTREE, not the main
 * checkout, when run from one.
 */
function main(argv: string[]): GraphCliExitCode {
  try {
    const cwd = process.cwd();
    const { mainCheckoutPath } = resolveContext({
      cwd,
      env: process.env,
      gitCommonDir: () => realGitCommonDir(cwd),
    });
    // Same dispatcher-owned write channel every other board write goes through (`ownedWrite`'s
    // busy-retry and `BACKLOG_DISPATCH_ACTIVE` sentinel) — never a bespoke `execFileSync` here.
    const backlog = realBacklog(mainCheckoutPath);

    return runGraphCli(argv, {
      loadBoard: () => {
        const boardLoad = loadAllTasks(mainCheckoutPath);
        return {
          tasksById: Object.fromEntries(boardLoad.tasks.map((task) => [task.id, task])),
          complete: boardLoad.complete,
        };
      },
      // `dispatch.ts`'s `realBacklog.readDescription` throws on a failed underlying read — never
      // `''` — so `runGraphCli` can report that throw as a failed run instead of treating it as
      // "nothing to write".
      readDescription: (id) => backlog.readDescription(id) ?? '',
      writeDescription: (id, description) => backlog.setDescription(id, description),
      print: (line) => console.log(line),
      reportError: (line) => console.error(line),
    });
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return GRAPH_CLI_EXIT.FAILURE;
  }
}

// Entry-point guard: the file is imported by `dispatch.test.ts`/`graph.test.ts` to reuse its
// types, which must not trigger a real run. `fileURLToPath`, not `new URL(...).pathname` — a space
// in the path would break the comparison.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
