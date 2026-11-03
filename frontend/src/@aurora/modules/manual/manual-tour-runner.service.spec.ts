import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { provideTransloco, TranslocoService, type TranslocoLoader } from '@jsverse/transloco';
import { type Config, type DriveStep } from 'driver.js';
import { firstValueFrom, of } from 'rxjs';
import { vi, type Mock } from 'vitest';
import type { Tour } from './manual-tour';
import { TOUR_DRIVER_FACTORY, TourRunnerService } from './manual-tour-runner.service';

class LabelsLoader implements TranslocoLoader {
  getTranslation() {
    return of({ tour: { Previous: 'Anterior', Next: 'Siguiente', Done: 'Hecho' } });
  }
}

const TOUR: Tour = {
  id: 'iam.account.list',
  title: 'Accounts',
  screen: null,
  steps: [
    { target: 'iam.account.header', title: 'Header', text: 'The header' },
    { target: 'iam.account.filter', title: 'Filter', text: 'The filter' },
    { target: 'iam.account.table', title: 'Table', text: 'The table' },
  ],
};

const GENERAL_LIST: Tour = {
  id: 'general.list',
  title: 'Lists',
  screen: 'list',
  steps: [
    { target: 'header', title: 'List header', text: 'The list header' },
    { target: 'filter', title: 'List filter', text: 'The list filter' },
    { target: 'table', title: 'List table', text: 'The list table' },
  ],
};

const GENERAL_FORM: Tour = {
  id: 'general.form',
  title: 'Forms',
  screen: 'form',
  steps: [
    { target: 'header', title: 'Form header', text: 'The form header' },
    { target: 'save', title: 'Form save', text: 'The save button' },
  ],
};

function mount(...targets: string[]): void {
  for (const target of targets) {
    const element = document.createElement('div');
    element.setAttribute('data-tour', target);
    document.body.append(element);
  }
}

/** Fires the driver's `onDestroyed` hook, which it calls on finish AND on close. */
function destroyed(config: Config, reason: 'done' | 'close' = 'close'): void {
  config.onDestroyed?.(undefined, {} as DriveStep, { reason } as never);
}

function setup(options: { seen?: string[]; accountId?: string | null } = {}) {
  const configs: Config[] = [];
  const destroys: Mock[] = [];
  const drive = vi.fn();
  const tours = signal<readonly unknown[]>(options.seen ?? []);
  // Like the real port, the list changes only when the server answers; `answer` simulates that.
  const addMetaItems = vi.fn();
  const answer = (list: string[]) => tours.set(list);
  TestBed.configureTestingModule({
    providers: [
      {
        provide: CurrentAccountService,
        useValue: {
          accountId: signal<string | null>(
            options.accountId === undefined ? 'a1' : options.accountId,
          ),
          metaList: (key: string) => (key === 'tours' ? tours : signal([])),
          addMetaItems,
        },
      },
      provideRouter([{ path: 'other', children: [] }]),
      provideTransloco({
        config: { availableLangs: ['en'], defaultLang: 'en', prodMode: true },
        loader: LabelsLoader,
      }),
      {
        provide: TOUR_DRIVER_FACTORY,
        useValue: (config: Config) => {
          configs.push(config);
          // Like driver.js, `destroy` fires `onDestroyed`.
          const destroy = vi.fn(() => destroyed(config));
          destroys.push(destroy);
          return { drive, destroy };
        },
      },
    ],
  });
  const runner = TestBed.inject(TourRunnerService);
  const lastSteps = (): DriveStep[] => configs.at(-1)?.steps ?? [];
  return { runner, configs, destroys, drive, addMetaItems, answer, lastSteps };
}

describe('TourRunnerService', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    document.body.replaceChildren();
  });

  it('hands the steps to the driver in the declared order, with translated title and text', () => {
    mount('iam.account.table', 'iam.account.header', 'iam.account.filter');
    const { runner, lastSteps, drive } = setup();

    runner.replay(TOUR);

    expect(lastSteps().map((step) => step.element)).toEqual([
      '[data-tour="iam.account.header"]',
      '[data-tour="iam.account.filter"]',
      '[data-tour="iam.account.table"]',
    ]);
    expect(lastSteps().map((step) => step.popover?.title)).toEqual(['Header', 'Filter', 'Table']);
    expect(lastSteps().map((step) => step.popover?.description)).toEqual([
      'The header',
      'The filter',
      'The table',
    ]);
    expect(drive).toHaveBeenCalledTimes(1);
  });

  it('hands translated button labels from the manual scope to the driver', async () => {
    mount('iam.account.header');
    const { runner, configs } = setup();
    await firstValueFrom(TestBed.inject(TranslocoService).selectTranslation('manual'));

    runner.replay(TOUR);

    expect(configs[0].prevBtnText).toBe('Anterior');
    expect(configs[0].nextBtnText).toBe('Siguiente');
    expect(configs[0].doneBtnText).toBe('Hecho');
  });

  it('skips a step whose target is absent and keeps the rest', () => {
    mount('iam.account.header', 'iam.account.table');
    const { runner, lastSteps } = setup();

    runner.replay(TOUR);

    expect(lastSteps().map((step) => step.element)).toEqual([
      '[data-tour="iam.account.header"]',
      '[data-tour="iam.account.table"]',
    ]);
  });

  it('does not start a tour with no visible target', () => {
    const { runner, drive } = setup();

    expect(runner.replay(TOUR)).toBe(false);
    expect(drive).not.toHaveBeenCalled();
  });

  it('startIfUnseen starts when the tour id is not in the account meta', () => {
    mount('iam.account.header');
    const { runner, drive } = setup({ seen: ['other.screen.list'] });

    expect(runner.startIfUnseen([TOUR])).toBe(true);
    expect(drive).toHaveBeenCalledTimes(1);
  });

  it('startIfUnseen does not start a tour the user already saw', () => {
    mount('iam.account.header');
    const { runner, drive } = setup({ seen: [TOUR.id] });

    expect(runner.startIfUnseen([TOUR])).toBe(false);
    expect(drive).not.toHaveBeenCalled();
  });

  it('startIfUnseen does not start without a loaded account', () => {
    mount('iam.account.header');
    const { runner, drive } = setup({ accountId: null });

    expect(runner.startIfUnseen([TOUR])).toBe(false);
    expect(drive).not.toHaveBeenCalled();
  });

  it('records the tour once when it is closed or finished, even if the driver reports it twice', () => {
    mount('iam.account.header');
    const { runner, configs, addMetaItems } = setup();
    runner.startIfUnseen([TOUR]);
    expect(addMetaItems).not.toHaveBeenCalled();

    destroyed(configs[0]);
    destroyed(configs[0]);

    expect(addMetaItems).toHaveBeenCalledTimes(1);
    expect(addMetaItems).toHaveBeenCalledWith('tours', [TOUR.id]);
  });

  it('does not start the same tour again once the server answered with it in the list', () => {
    mount('iam.account.header');
    const { runner, configs, drive, answer } = setup();
    runner.startIfUnseen([TOUR]);
    destroyed(configs[0]);
    answer([TOUR.id]);

    expect(runner.startIfUnseen([TOUR])).toBe(false);
    expect(drive).toHaveBeenCalledTimes(1);
  });

  it('ignores non-string entries of the stored list', () => {
    mount('iam.account.header');
    const { runner } = setup({ seen: [42 as unknown as string] });

    expect(runner.startIfUnseen([TOUR])).toBe(true);
  });

  it('does not start a second tour while one is running', () => {
    mount('iam.account.header');
    const { runner, drive } = setup();

    runner.startIfUnseen([TOUR]);

    expect(runner.startIfUnseen([{ ...TOUR, id: 'iam.role.list' }])).toBe(false);
    expect(drive).toHaveBeenCalledTimes(1);
  });

  it('replay starts from the first step regardless of meta.tours and records nothing', () => {
    mount('iam.account.header', 'iam.account.table');
    const { runner, configs, lastSteps, addMetaItems } = setup({ seen: [TOUR.id] });

    expect(runner.replay(TOUR)).toBe(true);
    destroyed(configs[0]);

    expect(lastSteps()[0].element).toBe('[data-tour="iam.account.header"]');
    expect(addMetaItems).not.toHaveBeenCalled();
  });

  it('register() during a running tour destroys it and frees the runner for the next tour', () => {
    mount('iam.account.header');
    const { runner, destroys, drive, addMetaItems } = setup();
    runner.startIfUnseen([TOUR]);

    runner.register([]);

    expect(destroys[0]).toHaveBeenCalledTimes(1);
    expect(addMetaItems).toHaveBeenCalledWith('tours', [TOUR.id]);
    expect(runner.startIfUnseen([{ ...TOUR, id: 'iam.role.list' }])).toBe(true);
    expect(drive).toHaveBeenCalledTimes(2);
  });

  describe('general tours', () => {
    it('resolves a role target to the data-tour value that ends with that role', () => {
      mount('iam.account.header', 'hr.payroll.filter', 'hr.payroll.table');
      const { runner, lastSteps } = setup();

      runner.replay(GENERAL_LIST);

      expect(lastSteps().map((step) => step.element)).toEqual([
        '[data-tour$=".header"]',
        '[data-tour$=".filter"]',
        '[data-tour$=".table"]',
      ]);
    });

    it('does not match a role that is only the tail of a longer name', () => {
      mount('hr.payroll.subtable');
      const { runner, drive } = setup();

      expect(runner.replay(GENERAL_LIST)).toBe(false);
      expect(drive).not.toHaveBeenCalled();
    });

    it('lists as current only the general tours whose anchor role is on screen, plus the own tour', () => {
      mount('iam.account.header', 'iam.account.table');
      const { runner } = setup();

      runner.register([GENERAL_LIST, GENERAL_FORM, TOUR]);

      expect(runner.currentTours().map((tour) => tour.id)).toEqual([
        'general.list',
        'iam.account.list',
      ]);
    });

    it('lists the form tour on a screen that has the save role and no table', () => {
      mount('iam.account.header', 'iam.account.save');
      const { runner } = setup();

      runner.register([GENERAL_LIST, GENERAL_FORM]);

      expect(runner.currentTours().map((tour) => tour.id)).toEqual(['general.form']);
    });

    it('treats a page with both table and save as a form: a list embedded in a detail page', () => {
      mount('iam.account.header', 'iam.account.save', 'iam.account.table');
      const { runner, lastSteps } = setup();

      runner.register([GENERAL_LIST, GENERAL_FORM]);

      expect(runner.currentTours().map((tour) => tour.id)).toEqual(['general.form']);
      runner.replay(GENERAL_FORM);
      expect(lastSteps().map((step) => step.element)).toEqual([
        '[data-tour$=".header"]',
        '[data-tour$=".save"]',
      ]);
    });

    it('lists nothing when no tour applies, and register([]) clears the list', () => {
      mount('iam.account.header');
      const { runner } = setup();

      runner.register([GENERAL_LIST, GENERAL_FORM]);
      expect(runner.currentTours()).toEqual([]);

      mount('iam.account.table');
      runner.register([GENERAL_LIST]);
      expect(runner.currentTours()).toHaveLength(1);
      runner.register([]);
      expect(runner.currentTours()).toEqual([]);
    });
  });

  describe('first visit', () => {
    it('runs the unseen tours as ONE driver run, general steps first, then own steps', () => {
      mount('iam.account.header', 'iam.account.filter', 'iam.account.table');
      const { runner, configs, drive } = setup();

      expect(runner.startIfUnseen([TOUR, GENERAL_LIST])).toBe(true);

      expect(drive).toHaveBeenCalledTimes(1);
      expect(configs).toHaveLength(1);
      expect(configs[0].steps?.map((step) => step.popover?.title)).toEqual([
        'List header',
        'List filter',
        'List table',
        'Header',
        'Filter',
        'Table',
      ]);
    });

    it('records every tour id of the run once, when the run is closed', () => {
      mount('iam.account.header', 'iam.account.table');
      const { runner, configs, addMetaItems } = setup();
      runner.startIfUnseen([TOUR, GENERAL_LIST]);
      expect(addMetaItems).not.toHaveBeenCalled();

      destroyed(configs[0]);
      destroyed(configs[0]);

      expect(addMetaItems).toHaveBeenCalledTimes(1);
      expect(addMetaItems).toHaveBeenCalledWith('tours', ['general.list', 'iam.account.list']);
    });

    it('drops the seen tours: a later screen runs only its own steps', () => {
      mount('iam.account.header', 'iam.account.table');
      const { runner, configs, addMetaItems } = setup({ seen: ['general.list'] });

      expect(runner.startIfUnseen([GENERAL_LIST, TOUR])).toBe(true);
      destroyed(configs[0]);

      expect(configs[0].steps?.map((step) => step.popover?.title)).toEqual(['Header', 'Table']);
      expect(addMetaItems).toHaveBeenCalledTimes(1);
      expect(addMetaItems).toHaveBeenCalledWith('tours', ['iam.account.list']);
    });

    it('starts nothing when every tour was seen, and records nothing', () => {
      mount('iam.account.header', 'iam.account.table');
      const { runner, drive, addMetaItems } = setup({ seen: ['general.list', 'iam.account.list'] });

      expect(runner.startIfUnseen([GENERAL_LIST, TOUR])).toBe(false);
      expect(drive).not.toHaveBeenCalled();
      expect(addMetaItems).not.toHaveBeenCalled();
    });

    it('leaves a general tour out of the run when its anchor role is not on screen', () => {
      mount('iam.account.header');
      const { runner, configs, addMetaItems } = setup();

      expect(runner.startIfUnseen([GENERAL_LIST, TOUR])).toBe(true);
      destroyed(configs[0]);

      expect(configs[0].steps?.map((step) => step.popover?.title)).toEqual(['Header']);
      expect(addMetaItems).toHaveBeenCalledTimes(1);
      expect(addMetaItems).toHaveBeenCalledWith('tours', ['iam.account.list']);
    });

    it('runs the general form tour as one walk-through on a form screen and records it on close', () => {
      mount('iam.account.header', 'iam.account.save');
      const { runner, configs, drive, addMetaItems } = setup();

      expect(runner.startIfUnseen([GENERAL_LIST, GENERAL_FORM])).toBe(true);
      expect(drive).toHaveBeenCalledTimes(1);
      expect(configs[0].steps?.map((step) => step.popover?.title)).toEqual([
        'Form header',
        'Form save',
      ]);
      destroyed(configs[0]);

      expect(addMetaItems).toHaveBeenCalledTimes(1);
      expect(addMetaItems).toHaveBeenCalledWith('tours', ['general.form']);
    });

    it('starts nothing on a list whose general tour was seen and that has no own tour', () => {
      mount('iam.account.header', 'iam.account.table');
      const { runner, drive, addMetaItems } = setup({ seen: ['general.list'] });

      expect(runner.startIfUnseen([GENERAL_LIST])).toBe(false);
      expect(drive).not.toHaveBeenCalled();
      expect(addMetaItems).not.toHaveBeenCalled();
    });

    it('replay runs one chosen tour with only its steps and records nothing', () => {
      mount('iam.account.header', 'iam.account.table');
      const { runner, configs, addMetaItems } = setup();
      runner.register([GENERAL_LIST, TOUR]);

      expect(runner.replay(GENERAL_LIST)).toBe(true);
      destroyed(configs[0]);

      expect(configs[0].steps?.map((step) => step.popover?.title)).toEqual([
        'List header',
        'List table',
      ]);
      expect(addMetaItems).not.toHaveBeenCalled();
    });

    it('startWhenRendered runs the unseen tours once the screen rendered, as one run', async () => {
      mount('iam.account.header', 'iam.account.table');
      const { runner, configs, drive } = setup();
      await firstValueFrom(TestBed.inject(TranslocoService).selectTranslation('manual'));

      runner.startWhenRendered([TOUR, GENERAL_LIST]);
      TestBed.tick();

      expect(drive).toHaveBeenCalledTimes(1);
      expect(configs[0].steps).toHaveLength(4);
      expect(runner.currentTours().map((tour) => tour.id)).toEqual([
        'general.list',
        'iam.account.list',
      ]);
    });

    it('startWhenRendered refreshes the listed tours even when every tour was seen', async () => {
      mount('iam.account.header');
      const { runner, drive } = setup({ seen: ['general.list', 'iam.account.list'] });
      await firstValueFrom(TestBed.inject(TranslocoService).selectTranslation('manual'));
      runner.register([GENERAL_LIST, TOUR]);
      expect(runner.currentTours().map((tour) => tour.id)).toEqual(['iam.account.list']);
      mount('iam.account.table');

      runner.startWhenRendered([GENERAL_LIST, TOUR]);
      TestBed.tick();

      expect(drive).not.toHaveBeenCalled();
      expect(runner.currentTours().map((tour) => tour.id)).toEqual([
        'general.list',
        'iam.account.list',
      ]);
    });
  });

  describe('requested tours', () => {
    it('isTourRunning is true from the start of a tour until the driver is destroyed', () => {
      mount('iam.account.header');
      const { runner, configs } = setup();
      expect(runner.isTourRunning()).toBe(false);

      runner.replay(TOUR);
      expect(runner.isTourRunning()).toBe(true);

      destroyed(configs[0]);
      expect(runner.isTourRunning()).toBe(false);
    });

    it('isTourRunning stays false when the tour has no visible target', () => {
      const { runner } = setup();

      runner.replay(TOUR);

      expect(runner.isTourRunning()).toBe(false);
    });

    it('replay tells its caller whether the tour was completed or closed', () => {
      mount('iam.account.header');
      const { runner, configs } = setup();
      const ended = vi.fn();

      runner.replay(TOUR, ended);
      destroyed(configs[0], 'done');
      runner.replay(TOUR, ended);
      destroyed(configs[1], 'close');

      expect(ended.mock.calls).toEqual([[true], [false]]);
    });

    it('replayWhenRendered waits for a target and then replays without recording', async () => {
      const { runner, drive, configs, addMetaItems } = setup({ seen: [TOUR.id] });
      await firstValueFrom(TestBed.inject(TranslocoService).selectTranslation('manual'));
      const ended = vi.fn();

      runner.replayWhenRendered(TOUR, ended);
      await new Promise((resolve) => setTimeout(resolve));
      expect(drive).not.toHaveBeenCalled();

      mount('iam.account.header');
      await vi.waitFor(() => expect(drive).toHaveBeenCalledTimes(1));
      destroyed(configs[0], 'done');

      expect(ended).toHaveBeenCalledWith(true);
      expect(addMetaItems).not.toHaveBeenCalled();
    });

    it('a first-visit wait does not replace a requested one: the tour starts once and reports', async () => {
      const { runner, drive, configs } = setup();
      await firstValueFrom(TestBed.inject(TranslocoService).selectTranslation('manual'));
      const ended = vi.fn();

      // The assistant's replay and the help panel's first-visit start overlap on the same screen.
      runner.replayWhenRendered(TOUR, ended);
      runner.startWhenRendered([TOUR]);
      await new Promise((resolve) => setTimeout(resolve));
      expect(drive).not.toHaveBeenCalled();

      mount('iam.account.header');
      await vi.waitFor(() => expect(drive).toHaveBeenCalledTimes(1));
      destroyed(configs[0], 'done');

      mount('iam.account.table');
      await new Promise((resolve) => setTimeout(resolve));

      expect(drive).toHaveBeenCalledTimes(1);
      expect(ended).toHaveBeenCalledWith(true);
    });

    it('a requested tour survives the register and first-visit start of its own screen', async () => {
      const { runner, drive, configs } = setup();
      await firstValueFrom(TestBed.inject(TranslocoService).selectTranslation('manual'));
      const ended = vi.fn();

      // The real order: the assistant asks after the navigation, then the help panel's effect runs.
      runner.replayWhenRendered(TOUR, ended);
      runner.register([TOUR]);
      runner.startWhenRendered([TOUR]);
      mount('iam.account.header');

      await vi.waitFor(() => expect(drive).toHaveBeenCalledTimes(1));
      await new Promise((resolve) => setTimeout(resolve));
      expect(drive).toHaveBeenCalledTimes(1);
      destroyed(configs[0], 'done');

      expect(ended).toHaveBeenCalledWith(true);
    });

    it('a requested tour leaves the screen tours listed once the screen renders', async () => {
      const { runner, drive } = setup();
      await firstValueFrom(TestBed.inject(TranslocoService).selectTranslation('manual'));

      // The screen registers before its content arrives, so no general tour applies yet.
      runner.replayWhenRendered(TOUR, vi.fn());
      runner.register([GENERAL_LIST, TOUR]);
      runner.startWhenRendered([GENERAL_LIST, TOUR]);
      mount('iam.account.header', 'iam.account.table');

      await vi.waitFor(() => expect(drive).toHaveBeenCalledTimes(1));
      expect(runner.currentTours().map((tour) => tour.id)).toEqual([
        'general.list',
        'iam.account.list',
      ]);
    });

    it('a requested tour the user already saw still starts after its screen registers', async () => {
      const { runner, drive } = setup({ seen: [TOUR.id] });
      await firstValueFrom(TestBed.inject(TranslocoService).selectTranslation('manual'));

      runner.replayWhenRendered(TOUR, vi.fn());
      runner.register([TOUR]);
      runner.startWhenRendered([TOUR]);
      mount('iam.account.header');

      await vi.waitFor(() => expect(drive).toHaveBeenCalledTimes(1));
    });

    it('register() on another screen cancels a requested tour', async () => {
      const { runner, drive } = setup();
      await firstValueFrom(TestBed.inject(TranslocoService).selectTranslation('manual'));
      const ended = vi.fn();

      runner.replayWhenRendered(TOUR, ended);
      await TestBed.inject(Router).navigateByUrl('/other');
      runner.register([]);
      mount('iam.account.header');
      await new Promise((resolve) => setTimeout(resolve));

      expect(drive).not.toHaveBeenCalled();
      expect(ended).not.toHaveBeenCalled();
    });

    it('a new requested tour cancels the previous request', async () => {
      const { runner, drive, configs } = setup();
      await firstValueFrom(TestBed.inject(TranslocoService).selectTranslation('manual'));
      const first = vi.fn();
      const second = vi.fn();

      runner.replayWhenRendered(TOUR, first);
      runner.replayWhenRendered(TOUR, second);
      mount('iam.account.header');
      await vi.waitFor(() => expect(drive).toHaveBeenCalledTimes(1));
      await new Promise((resolve) => setTimeout(resolve));
      destroyed(configs[0], 'done');

      expect(drive).toHaveBeenCalledTimes(1);
      expect(first).not.toHaveBeenCalled();
      expect(second).toHaveBeenCalledWith(true);
    });

    it('a requested tour closes a first-visit tour already on screen and replaces it', async () => {
      mount('iam.account.header');
      const { runner, drive, configs, destroys, addMetaItems } = setup();
      await firstValueFrom(TestBed.inject(TranslocoService).selectTranslation('manual'));
      const ended = vi.fn();

      runner.startWhenRendered([TOUR]);
      await vi.waitFor(() => expect(drive).toHaveBeenCalledTimes(1));

      runner.replayWhenRendered({ ...TOUR, id: 'iam.account.detail' }, ended);
      await vi.waitFor(() => expect(drive).toHaveBeenCalledTimes(2));
      destroyed(configs[1], 'done');

      expect(destroys[0]).toHaveBeenCalledTimes(1);
      expect(addMetaItems).toHaveBeenCalledWith('tours', [TOUR.id]);
      expect(ended).toHaveBeenCalledWith(true);
    });
  });
});
