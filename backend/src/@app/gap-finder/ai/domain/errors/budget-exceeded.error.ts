/**
 * Thrown by the budget middleware BEFORE dispatching to a provider (design D4/D5, BR-029) when a
 * NON-critical task's month-to-date spend is at or above the configured monthly budget. Critical
 * tasks (`CRITICAL_TASKS`) never see this error — the cap does not apply to them.
 */
export class BudgetExceededError extends Error {
  constructor(
    public readonly task: string,
    public readonly monthToDateUsd: number,
    public readonly budgetUsd: number,
  ) {
    super(
      `Task "${task}" blocked by monthly AI budget: month-to-date $${monthToDateUsd} >= budget $${budgetUsd}.`,
    );
    this.name = 'BudgetExceededError';
  }
}
