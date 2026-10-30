/**
 * Open-host supplier-territory port: a consumer evaluates an item against the rules configured for
 * its entity and gets back what ran.
 *
 * Rules are processed one at a time in ascending priority (ties by creation order); a rule is
 * evaluated after the actions of the rules before it, so their persisted effects are visible to it.
 * The run is a single pass: no rule is evaluated twice and no action triggers a new evaluation.
 * It ends early at the first matched rule flagged to stop the evaluation, after that rule's
 * actions: later rules are neither evaluated nor reported, and the result names it in
 * `stoppedAtRuleId`.
 *
 * `options.transaction`, when present, is the transaction the run joins; otherwise the engine opens
 * its own. Every action runs in its own savepoint, so a failing action is rolled back alone.
 * Throws when no registration declared `entityType` in this process.
 */
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import type { AutomationRulesEngineItem } from './automation-rules-engine-declaration.dto.js';
import type { AutomationRulesEngineEvaluationResult } from './automation-rules-engine-evaluation-result.dto.js';

export interface IAutomationRulesEngineEvaluator {
  evaluate<TItem extends AutomationRulesEngineItem>(
    entityType: string,
    item: TItem,
    options: RepositoryOptions,
  ): Promise<AutomationRulesEngineEvaluationResult>;
}
