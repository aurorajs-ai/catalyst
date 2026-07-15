import { CRITICAL_TASKS, isCriticalTask } from './critical-tasks';

describe('isCriticalTask', () => {
  it('treats a task absent from CRITICAL_TASKS as non-critical', () => {
    expect(CRITICAL_TASKS.has('peer-curation')).toBe(false);
    expect(isCriticalTask('peer-curation')).toBe(false);
  });

  it('treats an unknown/arbitrary task as non-critical (default-non-critical invariant)', () => {
    expect(isCriticalTask('some-future-task')).toBe(false);
  });

  it('would treat a task added to CRITICAL_TASKS as critical', () => {
    CRITICAL_TASKS.add('temp-critical-task-for-test');

    expect(isCriticalTask('temp-critical-task-for-test')).toBe(true);

    CRITICAL_TASKS.delete('temp-critical-task-for-test');
  });
});
