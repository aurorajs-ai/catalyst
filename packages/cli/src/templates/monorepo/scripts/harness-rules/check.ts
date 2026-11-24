/**
 * Focused, fast validation. Modes selected by argument shape (parallel to
 * `pnpm br:check`):
 *
 *   pnpm hr:check <bc>/<aggregate>     # rules touching this aggregate
 *   pnpm hr:check HR-<TOPIC>-<NNN>     # one specific rule
 *   pnpm hr:check --branch <name>      # rules potentially impacted by branch diff
 *   pnpm hr:check --pr <number>        # rules impacted by a GitHub PR (uses gh)
 *   pnpm hr:check                       # rules touched by current working tree
 *
 * The check engine (git plumbing, arg parsing, index loading, dispatch) lives in
 * `../_catalog-runtime/check-core` (fix #15); this script shrinks to HR config.
 * Fixes #5 (porcelain rename parsing), #6 (default base branch, no hardcoded
 * `main`) and #13 (guarded index load) are inside the shared engine.
 *
 * Fix #18: HR rules are mostly procedural and rarely anchor to an aggregate, so
 * the aggregate mode degrades gracefully — `aggregateEmpty` annotates the
 * "no rules" line instead of implying the catalog is broken.
 */
import { runCheck, runCatalogMain } from '../_catalog-runtime';

function main(): void {
  runCheck({
    indexPath: 'blueprint/harness-rules-index.json',
    generateCmd: 'hr:generate',
    ruleIdRegex: /^HR-[A-Z0-9-]+$/,
    messages: {
      // No leading '\n': the shared checkPaths() prepends it (byte-identical to
      // the previous standalone HR check.ts output).
      mergeHint:
        '› Considera revisar estas reglas arquitectónicas antes de mergear: ¿el cambio respeta el harness o lo está violando?',
      aggregateEmpty: 'HR es mayoritariamente procedural; pocos/ningún agregado indexado',
    },
  });
}

runCatalogMain(main, 'check');
