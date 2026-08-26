import { expect } from 'chai';

import {
  createRateLimitSpinnerNotifier,
  createSheetsRetryConfig,
  RATE_LIMIT_MAX_RETRIES,
  RATE_LIMIT_WAIT_MS,
} from '../../../src/sheets/domain/retry.js';

function apiError(overrides: {
  attempt?: number;
  method?: string;
  status?: number;
}) {
  return {
    config: {
      method: overrides.method ?? 'GET',
      retryConfig: { currentRetryAttempt: overrides.attempt ?? 0 },
    },
    response:
      overrides.status === undefined ? undefined : { status: overrides.status },
  };
}

describe('retry', () => {
  describe('createSheetsRetryConfig', () => {
    describe('shouldRetry', () => {
      it('retries 429 on POST — Sheets writes travel as POST', () => {
        const config = createSheetsRetryConfig();

        expect(config.shouldRetry(apiError({ method: 'POST', status: 429 })))
          .to.equal(true);
      });

      it('retries 429 on GET', () => {
        const config = createSheetsRetryConfig();

        expect(config.shouldRetry(apiError({ status: 429 }))).to.equal(true);
      });

      it('does NOT retry 5xx on POST — an applied deleteDimension would repeat', () => {
        const config = createSheetsRetryConfig();

        expect(config.shouldRetry(apiError({ method: 'POST', status: 503 })))
          .to.equal(false);
      });

      it('keeps retrying transient 5xx and 408 on idempotent methods', () => {
        const config = createSheetsRetryConfig();

        expect(config.shouldRetry(apiError({ status: 503 }))).to.equal(true);
        expect(config.shouldRetry(apiError({ method: 'PUT', status: 500 })))
          .to.equal(true);
        expect(config.shouldRetry(apiError({ status: 408 }))).to.equal(true);
      });

      it('does NOT retry other client errors', () => {
        const config = createSheetsRetryConfig();

        expect(config.shouldRetry(apiError({ status: 403 }))).to.equal(false);
        expect(config.shouldRetry(apiError({ status: 404 }))).to.equal(false);
      });

      it('does NOT retry connection errors without an HTTP response', () => {
        // A Wi-Fi drop is not a rate limit; retrying it with a 61s wait would
        // hide the real error behind minutes of misleading messages.
        const config = createSheetsRetryConfig();

        expect(config.shouldRetry(apiError({}))).to.equal(false);
      });

      it('stops at the attempt cap', () => {
        const config = createSheetsRetryConfig();

        expect(
          config.shouldRetry(
            apiError({ attempt: RATE_LIMIT_MAX_RETRIES, status: 429 }),
          ),
        ).to.equal(false);
      });
    });

    describe('retryBackoff', () => {
      it('waits a full quota window by default', () => {
        expect(RATE_LIMIT_WAIT_MS).to.be.greaterThan(60_000);
      });

      it('on 429, notifies the listener and waits the quota window', async () => {
        const notified: number[] = [];
        const config = createSheetsRetryConfig({
          onRateLimitWait: (waitMs) => notified.push(waitMs),
          waitMs: 5,
        });

        await config.retryBackoff(apiError({ status: 429 }), 1);

        expect(notified).to.deep.equal([5]);
      });

      it('on 5xx, uses the default delay and does NOT notify', async () => {
        const notified: number[] = [];
        const config = createSheetsRetryConfig({
          onRateLimitWait: (waitMs) => notified.push(waitMs),
          waitMs: 5000,
        });

        const start = Date.now();
        await config.retryBackoff(apiError({ status: 503 }), 10);
        const elapsed = Date.now() - start;

        expect(notified).to.deep.equal([]);
        expect(elapsed).to.be.lessThan(1000);
      });

      it('does not throw without a listener', async () => {
        const config = createSheetsRetryConfig({ waitMs: 5 });

        await config.retryBackoff(apiError({ status: 429 }), 1);
      });
    });
  });

  describe('createRateLimitSpinnerNotifier', () => {
    it('shows the wait in seconds on the spinner', () => {
      const spinner = { text: 'Pushing: iam' };
      const notify = createRateLimitSpinnerNotifier(spinner);

      notify(61_000);

      expect(spinner.text).to.include('rate limit');
      expect(spinner.text).to.include('61s');
    });

    it('restores the previous text when the wait ends', async () => {
      const spinner = { text: 'Pushing: iam' };
      const notify = createRateLimitSpinnerNotifier(spinner);

      notify(10);
      expect(spinner.text).to.not.equal('Pushing: iam');

      await new Promise((resolve) => {
        setTimeout(resolve, 25);
      });
      expect(spinner.text).to.equal('Pushing: iam');
    });
  });
});
