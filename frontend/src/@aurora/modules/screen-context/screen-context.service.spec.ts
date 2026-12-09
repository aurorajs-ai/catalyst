import '@angular/compiler';
import { Component, inject } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { ScreenContextService } from './screen-context.service';
import type { ScreenContextContribution } from './screen-context.types';

const SCREEN = 'bpp.invoice';

/** A component that contributes from its constructor, as a screen's components do. */
function contributor(screenId: string, contribution: () => ScreenContextContribution) {
  @Component({ selector: 'fake-contributor', template: '' })
  class Fake {
    constructor() {
      inject(ScreenContextService).contribute(screenId, contribution());
    }
  }
  return Fake;
}

function render(
  screenId: string,
  contribution: ScreenContextContribution,
): ComponentFixture<unknown> {
  return TestBed.createComponent(contributor(screenId, () => contribution));
}

describe('ScreenContextService', () => {
  let service: ScreenContextService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ScreenContextService);
  });

  it('returns null when nothing is contributed', () => {
    expect(service.snapshot()).toBeNull();
  });

  it('carries the sections of two components of one screen under the screen id', () => {
    render(SCREEN, {
      status: () => ({ label: 'In review' }),
      issues: () => ['Doubtful document'],
    });
    render(SCREEN, { facts: () => [{ label: 'Total', value: '10,00 EUR' }] });

    expect(service.snapshot()).toEqual({
      screenId: SCREEN,
      status: { label: 'In review' },
      issues: ['Doubtful document'],
      facts: [{ label: 'Total', value: '10,00 EUR' }],
    });
  });

  it('withdraws only the sections of the destroyed component', () => {
    const detail = render(SCREEN, { status: () => ({ label: 'In review' }) });
    render(SCREEN, { facts: () => [{ label: 'Total', value: '10' }] });

    detail.destroy();

    expect(service.snapshot()).toEqual({
      screenId: SCREEN,
      facts: [{ label: 'Total', value: '10' }],
    });
  });

  it('releases the screen id when the last component is destroyed', () => {
    const first = render(SCREEN, { status: () => ({ label: 'A' }) });
    const second = render(SCREEN, { facts: () => [] });

    first.destroy();
    second.destroy();

    expect(service.snapshot()).toBeNull();
    // The id is free again: another screen may contribute without tripping the id check.
    expect(() => render('tools.job', { status: () => ({ label: 'B' }) })).not.toThrow();
    expect(service.snapshot()?.screenId).toBe('tools.job');
  });

  it('throws naming section and screen on a held section, and the first contribution still reads', () => {
    render(SCREEN, { facts: () => [{ label: 'Total', value: 'first' }] });

    expect(() => render(SCREEN, { facts: () => [{ label: 'Total', value: 'second' }] })).toThrow(
      /facts.*bpp\.invoice|bpp\.invoice.*facts/,
    );
    expect(service.snapshot()).toEqual({
      screenId: SCREEN,
      facts: [{ label: 'Total', value: 'first' }],
    });
  });

  it('stores nothing of a contribution that throws', () => {
    render(SCREEN, { facts: () => [] });

    // `status` is free but `facts` is held: the whole contribution must be refused.
    expect(() =>
      render(SCREEN, { status: () => ({ label: 'Never stored' }), facts: () => [] }),
    ).toThrow();
    expect(service.snapshot()?.status).toBeUndefined();
  });

  it('throws naming both ids on a contribution for another screen', () => {
    render(SCREEN, { status: () => ({ label: 'A' }) });

    expect(() => render('tools.job', { facts: () => [] })).toThrow(
      /bpp\.invoice.*tools\.job|tools\.job.*bpp\.invoice/,
    );
    expect(service.snapshot()?.screenId).toBe(SCREEN);
  });

  it('accepts a withdrawn section again', () => {
    const first = render(SCREEN, { facts: () => [{ label: 'Total', value: 'old' }] });
    render(SCREEN, { status: () => ({ label: 'A' }) });
    first.destroy();

    render(SCREEN, { facts: () => [{ label: 'Total', value: 'new' }] });

    expect(service.snapshot()?.facts).toEqual([{ label: 'Total', value: 'new' }]);
  });

  it('runs the readers on each snapshot', () => {
    let state = 'In review';
    render(SCREEN, { status: () => ({ label: state }) });

    expect(service.snapshot()?.status).toEqual({ label: 'In review' });
    state = 'Accepted';
    expect(service.snapshot()?.status).toEqual({ label: 'Accepted' });
  });

  it('omits the section whose reader returns null', () => {
    render(SCREEN, { status: () => null, facts: () => [{ label: 'Total', value: '1' }] });

    const snapshot = service.snapshot();

    expect(snapshot).toEqual({ screenId: SCREEN, facts: [{ label: 'Total', value: '1' }] });
    expect(snapshot).not.toHaveProperty('status');
  });
});
