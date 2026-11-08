/**
 * Open-host supplier-territory port that moves a consumer's item through its state machine.
 *
 * The machine is the one of `entityType` + `field`: a transition in one machine of an entity never
 * touches another machine of the same entity.
 *
 * Every write runs inside the consumer's transaction: `options.transaction` is threaded into the
 * history row, so the history and the consumer's own `stateId` change commit or roll back together.
 * The consumer passes its STORED state as `fromStateId`, which is how a stale request (a queued
 * retry for an item already moved elsewhere) is rejected for free.
 */
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import type { AutomationStateMachineStateSnapshot } from './automation-state-machine-state-snapshot.dto.js';

export interface IAutomationStateMachineTransitioner {
  /**
   * Enters a new item at the machine's initial state and writes a history row with no from state.
   * Rejects when no machine is registered for `entityType` + `field`.
   */
  enter(
    entityType: string,
    field: string,
    itemId: string,
    account: AuthenticatedAccount | null,
    options: RepositoryOptions,
  ): Promise<AutomationStateMachineStateSnapshot>;

  /**
   * Runs the transition (`fromStateId` to `toStateId`, `isAutomatic`) and returns the target state.
   * Rejects, writing nothing, when no such transition row exists or, for a manual one, when
   * `account` holds none of the row's roles (a row with no roles is executable by nobody). An
   * automatic transition ignores roles and records no account.
   */
  transition(
    entityType: string,
    field: string,
    itemId: string,
    fromStateId: string,
    toStateId: string,
    isAutomatic: boolean,
    account: AuthenticatedAccount | null,
    options: RepositoryOptions,
  ): Promise<AutomationStateMachineStateSnapshot>;
}
