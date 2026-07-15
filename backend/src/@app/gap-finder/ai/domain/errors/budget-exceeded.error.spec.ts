import { BudgetExceededError } from './budget-exceeded.error';

describe('BudgetExceededError', () => {
  it('is an Error discriminated by name, carrying task, month-to-date and budget', () => {
    const error = new BudgetExceededError('peer-curation', 105.5, 100);

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('BudgetExceededError');
    expect(error.task).toBe('peer-curation');
    expect(error.monthToDateUsd).toBe(105.5);
    expect(error.budgetUsd).toBe(100);
    expect(error.message).toContain('peer-curation');
  });
});
