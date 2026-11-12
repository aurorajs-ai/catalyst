import '@angular/compiler';
import { signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { Subject } from 'rxjs';
import { vi } from 'vitest';
import { AssistedFormService } from '../assisted-form';
import type { Tour } from '../manual/manual-tour';
import { TourRunnerService } from '../manual/manual-tour-runner.service';
import { ManualService } from '../manual/manual.service';
import { GuidedActionRunner, type GuidedAction } from './guided-action-runner.service';

// Spied, not replaced: the runner still gets the real `toObservable`.
vi.mock('@angular/core/rxjs-interop', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@angular/core/rxjs-interop')>();
  return Object.assign({}, actual, { toObservable: vi.fn(actual.toObservable) });
});

const TOUR: Tour = {
  id: 'iam.account.list',
  title: 'Accounts',
  screen: null,
  steps: [{ target: 'iam.account.table', title: 'Table', text: 'The table' }],
};

const OPEN: GuidedAction = {
  id: 'iam.account.open',
  route: '/iam/account',
  kind: 'open',
  tourId: 'iam.account.list',
};

const CREATE: GuidedAction = {
  id: 'iam.account.create',
  route: '/iam/account',
  kind: 'create',
  tourId: 'iam.account.list',
};

/** The generated list carries its create control as `data-tour="<bc>.<module>.main-action"`. */
function mountMainAction(tag: 'a' | 'button'): { clicked: ReturnType<typeof vi.fn> } {
  const element = document.createElement(tag);
  element.setAttribute('data-tour', 'iam.account.main-action');
  const clicked = vi.fn();
  element.addEventListener('click', clicked);
  document.body.append(element);
  return { clicked };
}

function setup(
  options: { navigated?: boolean; alreadyOnRoute?: boolean; isFormOpen?: boolean } = {},
) {
  const order: string[] = [];
  const events = new Subject<unknown>();
  let navigating = false;
  let resolveNavigation: (value: boolean) => void = () => undefined;
  const navigate = vi.fn(() => {
    order.push('navigate');
    return options.navigated === undefined
      ? new Promise<boolean>((resolve) => (resolveNavigation = resolve))
      : Promise.resolve(options.navigated);
  });
  const replayWhenRendered = vi.fn((_tour: Tour, _onEnded?: (completed: boolean) => void) => {
    order.push('tour');
  });
  const tourById = vi.fn((id: string) => (id === TOUR.id ? TOUR : null));
  // The runner must not depend on Apollo; any call on it is a mutation or query it must not send.
  const apollo = { mutate: vi.fn(), query: vi.fn(), watchQuery: vi.fn() };
  // The registry is the real contract: `isOpen` is the signal the runner waits on.
  const isFormOpen = signal(options.isFormOpen ?? false);
  const patch = vi.fn(() => ({ written: [], dropped: [] }));

  TestBed.configureTestingModule({
    providers: [
      {
        provide: Router,
        useValue: {
          navigate,
          events,
          createUrlTree: (commands: string[]) => commands,
          isActive: () => options.alreadyOnRoute ?? false,
          getCurrentNavigation: () => (navigating ? {} : null),
        },
      },
      { provide: TourRunnerService, useValue: { replayWhenRendered } },
      { provide: ManualService, useValue: { tourById } },
      { provide: Apollo, useValue: apollo },
      { provide: AssistedFormService, useValue: { isOpen: isFormOpen, patch } },
    ],
  });
  return {
    runner: TestBed.inject(GuidedActionRunner),
    navigate,
    replayWhenRendered,
    apollo,
    isFormOpen,
    patch,
    order,
    events,
    setNavigating: (value: boolean) => (navigating = value),
    resolveNavigation: (value = true) => resolveNavigation(value),
  };
}

const flush = () => new Promise((resolve) => setTimeout(resolve));

describe('GuidedActionRunner', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    document.body.replaceChildren();
    vi.useRealTimers();
  });

  it('navigates to the declared route for an `open` action', async () => {
    const { runner, navigate } = setup({ navigated: true });

    await runner.run(OPEN);

    expect(navigate).toHaveBeenCalledExactlyOnceWith(['/iam/account']);
  });

  it('resolves `true` once the screen was reached', async () => {
    const { runner } = setup({ navigated: true });

    expect(await runner.run(OPEN)).toBe(true);
  });

  it('resolves `true` when the router ignores a navigation to the screen it is already on', async () => {
    const { runner } = setup({ navigated: false, alreadyOnRoute: true });

    expect(await runner.run(OPEN, { withTour: true })).toBe(true);
  });

  it('resolves `false` and does nothing else when the navigation is refused on another screen', async () => {
    const { clicked } = mountMainAction('button');
    const { runner, replayWhenRendered } = setup({ navigated: false, alreadyOnRoute: false });

    const arrived = await runner.run(CREATE, { withTour: true });

    expect(arrived).toBe(false);
    expect(replayWhenRendered).not.toHaveBeenCalled();
    expect(clicked).not.toHaveBeenCalled();
  });

  it('starts no tour unless the caller asks for it', async () => {
    const { runner, replayWhenRendered } = setup({ navigated: true });

    await runner.run(OPEN);
    await runner.run(OPEN, {});
    await runner.run(OPEN, { withTour: false });

    expect(replayWhenRendered).not.toHaveBeenCalled();
  });

  it('starts the declared tour with `withTour`, only after the navigation resolved', async () => {
    const { runner, replayWhenRendered, resolveNavigation } = setup();

    const done = runner.run(OPEN, { withTour: true });
    await flush();
    expect(replayWhenRendered).not.toHaveBeenCalled();

    resolveNavigation(true);
    await done;

    expect(replayWhenRendered).toHaveBeenCalledTimes(1);
    expect(replayWhenRendered.mock.calls[0][0]).toBe(TOUR);
  });

  it('starts no tour when the action declares none', async () => {
    const { runner, replayWhenRendered } = setup({ navigated: true });

    await runner.run({ ...OPEN, tourId: null }, { withTour: true });

    expect(replayWhenRendered).not.toHaveBeenCalled();
  });

  it('starts no tour when the declared tour is not in the manual index', async () => {
    const { runner, replayWhenRendered } = setup({ navigated: true });

    await runner.run({ ...OPEN, tourId: 'unknown.tour' }, { withTour: true });

    expect(replayWhenRendered).not.toHaveBeenCalled();
  });

  it('calls `onTourCompleted` when the tour completes, and not when the user closes it', async () => {
    const onTourCompleted = vi.fn();
    const { runner, replayWhenRendered } = setup({ navigated: true });
    await runner.run(OPEN, { withTour: true, onTourCompleted });

    replayWhenRendered.mock.calls[0][1]?.(false);
    expect(onTourCompleted).not.toHaveBeenCalled();

    replayWhenRendered.mock.calls[0][1]?.(true);
    expect(onTourCompleted).toHaveBeenCalledTimes(1);
  });

  it('completes a tour without a callback', async () => {
    const { runner, replayWhenRendered } = setup({ navigated: true });
    await runner.run(OPEN, { withTour: true });

    expect(() => replayWhenRendered.mock.calls[0][1]?.(true)).not.toThrow();
  });

  it('for `create` in view mode activates the list control that links to the creation route', async () => {
    const { clicked } = mountMainAction('a');
    const { runner, navigate, order } = setup({ navigated: true });

    await runner.run(CREATE, { withTour: true });

    expect(navigate).toHaveBeenCalledExactlyOnceWith(['/iam/account']);
    expect(clicked).toHaveBeenCalledTimes(1);
    expect(order).toEqual(['navigate', 'tour']);
  });

  it('for `create` in view mode starts the tour only after the creation navigation ended', async () => {
    const { clicked } = mountMainAction('a');
    const { runner, order, events, setNavigating, replayWhenRendered } = setup({
      navigated: true,
    });
    document.querySelector('a')?.addEventListener('click', () => {
      order.push('click');
      setNavigating(true);
    });

    const done = runner.run(CREATE, { withTour: true });
    await flush();
    expect(clicked).toHaveBeenCalledTimes(1);
    expect(replayWhenRendered).not.toHaveBeenCalled();

    order.push('navigationEnd');
    events.next(new NavigationEnd(1, '/iam/account/new', '/iam/account/new'));
    await done;

    expect(order).toEqual(['navigate', 'click', 'navigationEnd', 'tour']);
  });

  it('for `create` in dialog mode activates the list control and starts the tour without waiting for a navigation', async () => {
    const { clicked } = mountMainAction('button');
    const { runner, replayWhenRendered } = setup({ navigated: true });

    await runner.run(CREATE, { withTour: true });

    expect(clicked).toHaveBeenCalledTimes(1);
    expect(replayWhenRendered).toHaveBeenCalledTimes(1);
  });

  it('creates from the screen it is already on', async () => {
    const { clicked } = mountMainAction('button');
    const { runner, replayWhenRendered } = setup({ navigated: false, alreadyOnRoute: true });

    await runner.run(CREATE, { withTour: true });

    expect(clicked).toHaveBeenCalledTimes(1);
    expect(replayWhenRendered).toHaveBeenCalledTimes(1);
  });

  it('without a tour still opens the creation form for `create`', async () => {
    const { clicked } = mountMainAction('button');
    const { runner, replayWhenRendered } = setup({ navigated: true });

    await runner.run(CREATE);

    expect(clicked).toHaveBeenCalledTimes(1);
    expect(replayWhenRendered).not.toHaveBeenCalled();
  });

  it('waits for the create control to render before activating it and starting the tour', async () => {
    const { runner, replayWhenRendered } = setup({ navigated: true });

    const done = runner.run(CREATE, { withTour: true });
    await flush();
    expect(replayWhenRendered).not.toHaveBeenCalled();

    const { clicked } = mountMainAction('button');
    await done;

    expect(clicked).toHaveBeenCalledTimes(1);
    expect(replayWhenRendered).toHaveBeenCalledTimes(1);
  });

  it('gives up on a create control that never renders, still starting the tour', async () => {
    vi.useFakeTimers();
    const { runner, replayWhenRendered } = setup({ navigated: true });

    const done = runner.run(CREATE, { withTour: true });
    await vi.advanceTimersByTimeAsync(10_000);
    await done;

    expect(replayWhenRendered).toHaveBeenCalledTimes(1);
  });

  it('sends no mutation and no query, whatever the action and options', async () => {
    mountMainAction('button');
    const { runner, apollo, replayWhenRendered } = setup({ navigated: true });

    await runner.run(CREATE, { withTour: true, onTourCompleted: () => undefined });
    replayWhenRendered.mock.calls[0][1]?.(true);
    await runner.run(OPEN, { withTour: true });

    expect(apollo.mutate).not.toHaveBeenCalled();
    expect(apollo.query).not.toHaveBeenCalled();
    expect(apollo.watchQuery).not.toHaveBeenCalled();
  });
  describe('detail mode', () => {
    const OWN_PAGE: GuidedAction = { ...CREATE, detailMode: 'view' };
    const DIALOG: GuidedAction = { ...CREATE, detailMode: 'dialog' };

    it('navigates straight to the creation route of an own-page module, without the list or its control', async () => {
      const { clicked } = mountMainAction('a');
      const { runner, navigate } = setup({ navigated: true });

      expect(await runner.run(OWN_PAGE)).toBe(true);

      expect(navigate).toHaveBeenCalledExactlyOnceWith(['/iam/account/new']);
      expect(clicked).not.toHaveBeenCalled();
    });

    it('starts the tour after arriving at the creation route', async () => {
      const { runner, order } = setup({ navigated: true });

      await runner.run(OWN_PAGE, { withTour: true });

      expect(order).toEqual(['navigate', 'tour']);
    });

    it('applies the prefill on the creation route once the form registers', async () => {
      const { runner, patch, isFormOpen, navigate } = setup({ navigated: true });
      const PREFILL = [{ field: 'priority', value: 'EXPRESS' }];

      const done = runner.run(OWN_PAGE, { prefill: PREFILL });
      await flush();
      expect(patch).not.toHaveBeenCalled();
      isFormOpen.set(true);
      await done;

      expect(navigate).toHaveBeenCalledExactlyOnceWith(['/iam/account/new']);
      expect(patch).toHaveBeenCalledExactlyOnceWith(PREFILL);
    });

    it('is already there when the router ignores a navigation to the creation route', async () => {
      const { runner } = setup({ navigated: false, alreadyOnRoute: true });

      expect(await runner.run(OWN_PAGE)).toBe(true);
    });

    it('resolves false when the navigation to the creation route is refused', async () => {
      const { runner } = setup({ navigated: false, alreadyOnRoute: false });

      expect(await runner.run(OWN_PAGE, { withTour: true })).toBe(false);
    });

    it('keeps navigating to the list and clicking the control for a dialog module', async () => {
      const { clicked } = mountMainAction('button');
      const { runner, navigate } = setup({ navigated: true });

      await runner.run(DIALOG);

      expect(navigate).toHaveBeenCalledExactlyOnceWith(['/iam/account']);
      expect(clicked).toHaveBeenCalledTimes(1);
    });

    it("keeps today's behavior for a null detail mode (a screen with no module YAML)", async () => {
      const { clicked } = mountMainAction('button');
      const { runner, navigate } = setup({ navigated: true });

      await runner.run({ ...CREATE, detailMode: null });

      expect(navigate).toHaveBeenCalledExactlyOnceWith(['/iam/account']);
      expect(clicked).toHaveBeenCalledTimes(1);
    });

    it('never rewrites the route of an `open` action', async () => {
      const { runner, navigate } = setup({ navigated: true });

      await runner.run({ ...OPEN, detailMode: 'view' });

      expect(navigate).toHaveBeenCalledExactlyOnceWith(['/iam/account']);
    });
  });

  describe('prefill', () => {
    const PREFILL = [{ field: 'priority', value: 'EXPRESS' }];

    it('waits for the form to register, then patches it with the action prefill', async () => {
      mountMainAction('button');
      const { runner, patch, isFormOpen } = setup({ navigated: true });

      const done = runner.run(CREATE, { prefill: PREFILL });
      await flush();
      expect(patch).not.toHaveBeenCalled();

      isFormOpen.set(true);
      await done;

      expect(patch).toHaveBeenCalledExactlyOnceWith(PREFILL);
    });

    it('patches right away when the form is already registered', async () => {
      mountMainAction('button');
      const { runner, patch } = setup({ navigated: true, isFormOpen: true });

      await runner.run(CREATE, { prefill: PREFILL });

      expect(patch).toHaveBeenCalledExactlyOnceWith(PREFILL);
    });

    it('writes nothing and warns once with the action id when no form ever registers', async () => {
      vi.useFakeTimers();
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      mountMainAction('button');
      const { runner, patch } = setup({ navigated: true });

      const done = runner.run(CREATE, { prefill: PREFILL });
      await vi.advanceTimersByTimeAsync(10_000);
      const arrived = await done;

      expect(arrived).toBe(true);
      expect(patch).not.toHaveBeenCalled();
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0].join(' ')).toContain(CREATE.id);
      warn.mockRestore();
    });

    it('does not retry the patch after giving up', async () => {
      vi.useFakeTimers();
      vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      mountMainAction('button');
      const { runner, patch, isFormOpen } = setup({ navigated: true });
      const done = runner.run(CREATE, { prefill: PREFILL });
      await vi.advanceTimersByTimeAsync(10_000);
      await done;

      isFormOpen.set(true);
      await vi.advanceTimersByTimeAsync(1000);

      expect(patch).not.toHaveBeenCalled();
    });

    it('watches the registry once, however many prefill runs there are (no effect leaked per run)', async () => {
      mountMainAction('button');
      const { runner, patch } = setup({ navigated: true, isFormOpen: true });
      vi.mocked(toObservable).mockClear();

      await runner.run(CREATE, { prefill: PREFILL });
      await runner.run(CREATE, { prefill: PREFILL });
      await runner.run(CREATE, { prefill: PREFILL });

      expect(patch).toHaveBeenCalledTimes(3);
      expect(toObservable).not.toHaveBeenCalled();
    });

    it('the palette path passes no prefill: it never waits, patches or warns', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      mountMainAction('button');
      const { runner, patch } = setup({ navigated: true });

      await runner.run(CREATE);
      await runner.run(CREATE, { prefill: [] });

      expect(patch).not.toHaveBeenCalled();
      expect(warn).not.toHaveBeenCalled();
      warn.mockRestore();
    });
  });
});
