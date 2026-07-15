import { GAP_FINDER_CRON_EXPRESSIONS } from '@app/gap-finder/shared/services';
import { GAP_FINDER_CRON_CATALOG } from './gap-finder-cron-catalog';

/**
 * Drift guard (judgment-day fix F3): the cron expression used to actually schedule a job (each
 * scheduler's `@Cron(...)` decorator) and the expression the system-health view reports as
 * "running" (`GAP_FINDER_CRON_CATALOG`) must be the EXACT same literal. Both sides now import
 * `GAP_FINDER_CRON_EXPRESSIONS` from the same shared module, so this test would fail the moment
 * either side stops importing that shared constant and reverts to an independent literal that can
 * silently drift out of sync.
 */
describe('GAP_FINDER_CRON_CATALOG — cron expression drift guard', () => {
  it('every catalog row reuses the SAME shared GAP_FINDER_CRON_EXPRESSIONS const the schedulers decorate with', () => {
    expect(GAP_FINDER_CRON_CATALOG.find((e) => e.job === 'surveillance')?.cronExpression).toBe(
      GAP_FINDER_CRON_EXPRESSIONS.SURVEILLANCE,
    );
    expect(GAP_FINDER_CRON_CATALOG.find((e) => e.job === 'shadowReview')?.cronExpression).toBe(
      GAP_FINDER_CRON_EXPRESSIONS.SHADOW_REVIEW,
    );
    expect(GAP_FINDER_CRON_CATALOG.find((e) => e.job === 'sourceHealthcheck')?.cronExpression).toBe(
      GAP_FINDER_CRON_EXPRESSIONS.SOURCE_HEALTHCHECK,
    );
    expect(GAP_FINDER_CRON_CATALOG.find((e) => e.job === 'studyRunJanitor')?.cronExpression).toBe(
      GAP_FINDER_CRON_EXPRESSIONS.STUDY_RUN_JANITOR,
    );
  });
});
