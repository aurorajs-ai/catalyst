import { expect } from 'chai';

import { resolveReviewMode } from '../../../src/origin/interactive/review-mode.ts';

describe('resolveReviewMode', () => {
  it('returns interactive on a TTY when no flag is passed', () => {
    expect(
      resolveReviewMode({ isTty: true, noReview: false, review: false }),
    ).to.equal('interactive');
  });

  it('returns skip without a TTY when no flag is passed', () => {
    expect(
      resolveReviewMode({ isTty: false, noReview: false, review: false }),
    ).to.equal('skip');
  });

  it('--review forces interactive even without a TTY', () => {
    expect(
      resolveReviewMode({ isTty: false, noReview: false, review: true }),
    ).to.equal('interactive');
  });

  it('--no-review forces skip even on a TTY', () => {
    expect(
      resolveReviewMode({ isTty: true, noReview: true, review: false }),
    ).to.equal('skip');
  });

  it('--review wins over --no-review (defensive; oclif forbids both)', () => {
    expect(
      resolveReviewMode({ isTty: false, noReview: true, review: true }),
    ).to.equal('interactive');
  });
});
