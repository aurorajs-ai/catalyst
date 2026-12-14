/**
 * Open-host supplier-territory port: a consumer evaluates an item against the rules configured for
 * its entity and gets back what ran.
 *
 * One call is one step with two phases. COLLECT evaluates the rules in ascending priority (ties by
 * creation order) against one frozen view of the facts and runs no action; APPLY then runs the
 * actions of the collected rules in that order, each in its own savepoint, except the ones a declared
 * `excludes` removes. No condition sees the effect of an action of the same call: a later step is a
 * second call, which sees the persisted effects of the first. The run is a single pass: no rule is
 * evaluated twice and no action triggers a new evaluation. The collection ends at the first matched
 * rule flagged to stop the evaluation, which is collected too: later rules are neither evaluated nor
 * reported, and the result names it in `stoppedAtRuleId`.
 *
 * `options.transaction`, when present, is the transaction the run joins; otherwise the engine opens
 * its own. Every action runs in its own savepoint, so a failing action is rolled back alone.
 *
 * The engine records every call as ONE decision row (facts, every evaluated rule with its conditions
 * and actions, a content hash of the rules loaded) inside that same transaction, after the actions
 * are applied: it commits or rolls back with them, and an insert that fails fails the evaluation.
 * The consumer writes no record of its own; it reads the decisions by entity and item.
 *
 * Throws when no registration declared `entityType` in this process.
 */
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import type { AutomationRulesEngineItem } from './automation-rules-engine-declaration.dto.js';
import type {
  AutomationRulesEngineEvaluationContext,
  AutomationRulesEngineEvaluationResult,
} from './automation-rules-engine-evaluation-result.dto.js';

export interface IAutomationRulesEngineEvaluator {
  evaluate<TItem extends AutomationRulesEngineItem>(
    entityType: string,
    item: TItem,
    options: RepositoryOptions,
    context: AutomationRulesEngineEvaluationContext,
  ): Promise<AutomationRulesEngineEvaluationResult>;
}
