/**
 * TDD spec for `LaunchPage` — the V2 view (design D8). Mirrors the Apollo-mocking pattern of
 * `backtesting.page.spec.ts`: real child components (`LaunchForm`/`PipelineStepper`), mocked
 * `Apollo`, no network. Covers the WIRING this page owns — debounced validate → peers-preview,
 * launch → SKIPPED (recent-study banner) vs QUEUED (polling starts), and that a launch is blocked
 * before the ticker is valid — the pure logic underneath (`deriveStepperState`, `pollStudyRun`) is
 * already unit-tested separately (tasks.md 6.2/6.4).
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import {
  GapFinderLaunchStudyStatusEnum,
  GapFinderStudyRunCurrentStepEnum,
  GapFinderStudyRunStatusEnum,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of, throwError } from 'rxjs';
import LaunchPage from './launch.page';
import type { LaunchSubmitEvent } from '../../ui/launch-form/launch-form.component';

function setupPage(apollo: { query: ReturnType<typeof vi.fn>; mutate: ReturnType<typeof vi.fn> }) {
  TestBed.configureTestingModule({
    imports: [
      LaunchPage,
      TranslocoTestingModule.forRoot({
        langs: { en: {}, es: {} },
        translocoConfig: { defaultLang: 'en' },
      }),
    ],
    providers: [{ provide: Apollo, useValue: apollo }, provideRouter([])],
  });

  const fixture = TestBed.createComponent(LaunchPage);
  fixture.detectChanges();
  return { fixture, component: fixture.componentInstance };
}

describe('LaunchPage — ticker validation debounce -> peers preview', () => {
  it('debounces ticker input, validates it, and loads peers preview once valid', () => {
    vi.useFakeTimers();
    const queryFn = vi.fn().mockImplementation(({ query }) => {
      const source = query.definitions[0].name.value as string;
      if (source === 'GapFinderValidateTicker') {
        return of({ data: { gapFinderValidateTicker: { valid: true, name: 'Apple', exchange: 'NASDAQ', currency: 'USD' } } });
      }
      if (source === 'GapFinderPeersPreview') {
        return of({ data: { gapFinderPeersPreview: { peers: [{ ticker: 'MSFT' }] } } });
      }
      throw new Error(`unexpected query ${source}`);
    });
    const { component } = setupPage({ query: queryFn, mutate: vi.fn() });

    TestBed.runInInjectionContext(() => component.onTickerInput('aapl'));
    expect(component['validity']()).toEqual({ status: 'idle' }); // not yet debounced

    vi.advanceTimersByTime(400);

    expect(component['validity']()).toEqual({
      status: 'valid',
      name: 'Apple',
      exchange: 'NASDAQ',
      currency: 'USD',
    });
    expect(component['proposedPeers']()).toEqual(['MSFT']);
    vi.useRealTimers();
  });

  it('marks the ticker invalid when the source does not recognize it', () => {
    vi.useFakeTimers();
    const queryFn = vi.fn().mockReturnValue(of({ data: { gapFinderValidateTicker: { valid: false } } }));
    const { component } = setupPage({ query: queryFn, mutate: vi.fn() });

    TestBed.runInInjectionContext(() => component.onTickerInput('ghost'));
    vi.advanceTimersByTime(400);

    expect(component['validity']()).toEqual({ status: 'invalid' });
    expect(component['proposedPeers']()).toEqual([]);
    vi.useRealTimers();
  });
});

describe('LaunchPage — validate error honesty (unavailable vs invalid)', () => {
  it('maps a THROWN validate error (e.g. source down / 503) to "unavailable", never "invalid"', () => {
    vi.useFakeTimers();
    const queryFn = vi.fn().mockReturnValue(throwError(() => new Error('503 source down')));
    const { component } = setupPage({ query: queryFn, mutate: vi.fn() });

    TestBed.runInInjectionContext(() => component.onTickerInput('aapl'));
    vi.advanceTimersByTime(400);

    expect(component['validity']()).toEqual({ status: 'unavailable' });
    expect(component['proposedPeers']()).toEqual([]);
    vi.useRealTimers();
  });

  it('still maps a normal {valid:false} RESPONSE (SourceNotFoundError) to "invalid", not "unavailable"', () => {
    vi.useFakeTimers();
    const queryFn = vi.fn().mockReturnValue(of({ data: { gapFinderValidateTicker: { valid: false } } }));
    const { component } = setupPage({ query: queryFn, mutate: vi.fn() });

    TestBed.runInInjectionContext(() => component.onTickerInput('ghost'));
    vi.advanceTimersByTime(400);

    expect(component['validity']()).toEqual({ status: 'invalid' });
    vi.useRealTimers();
  });
});

describe('LaunchPage — launch gating', () => {
  it('does not call launchStudy while the ticker is not valid', () => {
    const mutateFn = vi.fn();
    const { component } = setupPage({ query: vi.fn(), mutate: mutateFn });

    const event: LaunchSubmitEvent = { force: false };
    TestBed.runInInjectionContext(() => component.onLaunch(event));

    expect(mutateFn).not.toHaveBeenCalled();
  });
});

describe('LaunchPage — existingRecentStudy branch (SKIPPED vs QUEUED)', () => {
  function setupValidTicker(mutateFn: ReturnType<typeof vi.fn>) {
    vi.useFakeTimers();
    const queryFn = vi
      .fn()
      .mockReturnValue(of({ data: { gapFinderValidateTicker: { valid: true } } }));
    const { component } = setupPage({ query: queryFn, mutate: mutateFn });

    TestBed.runInInjectionContext(() => component.onTickerInput('aapl'));
    vi.advanceTimersByTime(400);
    return component;
  }

  it('SKIPPED: surfaces the recent-study warning and does NOT start polling', () => {
    const mutateFn = vi.fn().mockReturnValue(
      of({
        data: {
          gapFinderLaunchStudy: {
            runId: null,
            status: GapFinderLaunchStudyStatusEnum.SKIPPED,
            existingRecentStudy: { studyId: 'study-old', studyDate: '2024-01-01', verdict: 'FAIRLY_VALUED' },
          },
        },
      }),
    );
    const component = setupValidTicker(mutateFn);

    TestBed.runInInjectionContext(() => component.onLaunch({ force: false }));

    expect(component['recentStudy']()).toMatchObject({ studyId: 'study-old', studyDate: '2024-01-01' });
    expect(component['stepperState']()).toBeNull();
    vi.useRealTimers();
  });

  it('QUEUED: clears any recent-study warning and starts polling the run', () => {
    const mutateFn = vi.fn().mockReturnValue(
      of({
        data: {
          gapFinderLaunchStudy: { runId: 'run-1', status: GapFinderLaunchStudyStatusEnum.QUEUED, existingRecentStudy: null },
        },
      }),
    );
    const component = setupValidTicker(mutateFn);

    const pollQueryFn = vi.fn().mockReturnValue(
      of({
        data: {
          object: {
            status: GapFinderStudyRunStatusEnum.RUNNING,
            currentStep: GapFinderStudyRunCurrentStepEnum.INGESTION,
            studyId: null,
            error: null,
          },
        },
      }),
    );
    (TestBed.inject(Apollo) as unknown as { query: typeof pollQueryFn }).query = pollQueryFn;

    vi.useFakeTimers();
    TestBed.runInInjectionContext(() => component.onLaunch({ force: false }));
    vi.advanceTimersByTime(0); // pollStudyRun's tick-0 fetch

    expect(component['recentStudy']()).toBeNull();
    expect(component['stepperState']()?.status).toBe('running');
    vi.useRealTimers();
  });
});

describe('LaunchPage — double-launch / double-poll race', () => {
  function setupValidTicker(mutateFn: ReturnType<typeof vi.fn>) {
    vi.useFakeTimers();
    // Discriminate by query name (unlike the SKIPPED/QUEUED describe's helper above) because THIS
    // suite drives a run to 'done', which renders `PipelineStepper`'s "view report" `[routerLink]`
    // — reaching that template branch means `peersPreview`'s query must resolve to a real
    // `{peers:[...]}' shape too, not silently fall through to the validate-ticker mock's shape.
    const queryFn = vi.fn().mockImplementation(({ query }) => {
      const source = query.definitions[0].name.value as string;
      if (source === 'GapFinderValidateTicker') {
        return of({ data: { gapFinderValidateTicker: { valid: true } } });
      }
      if (source === 'GapFinderPeersPreview') {
        return of({ data: { gapFinderPeersPreview: { peers: [] } } });
      }
      throw new Error(`unexpected query ${source}`);
    });
    const { component } = setupPage({ query: queryFn, mutate: mutateFn });

    TestBed.runInInjectionContext(() => component.onTickerInput('aapl'));
    vi.advanceTimersByTime(400);
    return component;
  }

  it('a second launch cancels the first poll — switchMap keeps only the latest run\'s snapshot', () => {
    const mutateFn = vi
      .fn()
      .mockReturnValueOnce(
        of({
          data: {
            gapFinderLaunchStudy: { runId: 'run-1', status: GapFinderLaunchStudyStatusEnum.QUEUED, existingRecentStudy: null },
          },
        }),
      )
      .mockReturnValueOnce(
        of({
          data: {
            gapFinderLaunchStudy: { runId: 'run-2', status: GapFinderLaunchStudyStatusEnum.QUEUED, existingRecentStudy: null },
          },
        }),
      );
    const component = setupValidTicker(mutateFn);

    const pollQueryFn = vi.fn().mockImplementation(({ variables }: { variables: { id: string } }) => {
      if (variables.id === 'run-1') {
        return of({
          data: {
            object: {
              status: GapFinderStudyRunStatusEnum.RUNNING,
              currentStep: GapFinderStudyRunCurrentStepEnum.INGESTION,
              studyId: null,
              error: null,
            },
          },
        });
      }
      if (variables.id === 'run-2') {
        return of({
          data: {
            object: {
              status: GapFinderStudyRunStatusEnum.DONE,
              currentStep: null,
              studyId: 'study-2',
              error: null,
            },
          },
        });
      }
      throw new Error(`unexpected run id ${variables.id}`);
    });
    (TestBed.inject(Apollo) as unknown as { query: typeof pollQueryFn }).query = pollQueryFn;

    // First launch — starts polling run-1 (RUNNING, non-terminal, keeps polling every 1500ms).
    TestBed.runInInjectionContext(() => component.onLaunch({ force: false }));
    vi.advanceTimersByTime(0); // run-1's tick-0 fetch
    expect(pollQueryFn).toHaveBeenCalledTimes(1);
    expect(component['stepperState']()?.status).toBe('running');

    // Second launch arrives BEFORE run-1 reaches a terminal state (the double-click race) — the
    // switchMap-based cancellation must tear down run-1's poll and adopt run-2's exclusively.
    TestBed.runInInjectionContext(() => component.onLaunch({ force: false }));
    vi.advanceTimersByTime(0); // run-2's tick-0 fetch

    expect(component['stepperState']()?.status).toBe('done');
    expect(component['stepperState']()?.studyId).toBe('study-2');

    // run-2 is terminal (DONE) so polling has stopped; advancing time must NOT resurrect run-1's
    // poll (no further fetches for either run — two polls no longer fight over `stepperState`).
    const callsAfterSecondLaunch = pollQueryFn.mock.calls.length;
    vi.advanceTimersByTime(1500);
    expect(pollQueryFn).toHaveBeenCalledTimes(callsAfterSecondLaunch);

    vi.useRealTimers();
  });

  it('canLaunch reflects a non-terminal run: launching() is true while polling, false once DONE', () => {
    const mutateFn = vi.fn().mockReturnValue(
      of({
        data: {
          gapFinderLaunchStudy: { runId: 'run-1', status: GapFinderLaunchStudyStatusEnum.QUEUED, existingRecentStudy: null },
        },
      }),
    );
    const component = setupValidTicker(mutateFn);
    expect(component['launching']()).toBe(false); // nothing launched yet

    const pollQueryFn = vi
      .fn()
      .mockReturnValueOnce(
        of({
          data: {
            object: {
              status: GapFinderStudyRunStatusEnum.RUNNING,
              currentStep: GapFinderStudyRunCurrentStepEnum.INGESTION,
              studyId: null,
              error: null,
            },
          },
        }),
      )
      .mockReturnValueOnce(
        of({
          data: {
            object: {
              status: GapFinderStudyRunStatusEnum.DONE,
              currentStep: null,
              studyId: 'study-1',
              error: null,
            },
          },
        }),
      );
    (TestBed.inject(Apollo) as unknown as { query: typeof pollQueryFn }).query = pollQueryFn;

    TestBed.runInInjectionContext(() => component.onLaunch({ force: false }));
    vi.advanceTimersByTime(0);
    expect(component['launching']()).toBe(true); // RUNNING — non-terminal, launch must be gated

    vi.advanceTimersByTime(1500);
    expect(component['launching']()).toBe(false); // DONE — terminal, launch re-enabled

    vi.useRealTimers();
  });

  it('a THROWN poll fetch error fails the CURRENT run honestly (PollError copy, launching false) without killing the trigger — a later launch still polls', () => {
    const mutateFn = vi
      .fn()
      .mockReturnValueOnce(
        of({
          data: {
            gapFinderLaunchStudy: { runId: 'run-1', status: GapFinderLaunchStudyStatusEnum.QUEUED, existingRecentStudy: null },
          },
        }),
      )
      .mockReturnValueOnce(
        of({
          data: {
            gapFinderLaunchStudy: { runId: 'run-2', status: GapFinderLaunchStudyStatusEnum.QUEUED, existingRecentStudy: null },
          },
        }),
      );
    const component = setupValidTicker(mutateFn);

    const pollQueryFn = vi.fn().mockImplementation(({ variables }: { variables: { id: string } }) => {
      if (variables.id === 'run-1') {
        // ONE transient network error during polling — pre-fix this errored the OUTER trigger
        // subscription: polling dead for the page's lifetime + `launching` stuck true.
        return throwError(() => new Error('network blip'));
      }
      return of({
        data: {
          object: {
            status: GapFinderStudyRunStatusEnum.RUNNING,
            currentStep: GapFinderStudyRunCurrentStepEnum.INGESTION,
            studyId: null,
            error: null,
          },
        },
      });
    });
    (TestBed.inject(Apollo) as unknown as { query: typeof pollQueryFn }).query = pollQueryFn;

    // (a) the error is surfaced as an honest FAILED state with the PollError copy (not PollTimeout),
    // and `launching` clears so both launch buttons re-enable.
    TestBed.runInInjectionContext(() => component.onLaunch({ force: false }));
    vi.advanceTimersByTime(0); // run-1's tick-0 fetch → throws
    expect(component['stepperState']()?.status).toBe('failed');
    expect(component['stepperState']()?.error).toContain('PollError'); // TranslocoTestingModule echoes the key
    expect(component['stepperState']()?.error).not.toContain('PollTimeout');
    expect(component['launching']()).toBe(false);

    // (b) the trigger SURVIVED the error: a subsequent launch starts a NEW poll.
    const callsAfterError = pollQueryFn.mock.calls.length;
    TestBed.runInInjectionContext(() => component.onLaunch({ force: false }));
    vi.advanceTimersByTime(0); // run-2's tick-0 fetch
    expect(pollQueryFn.mock.calls.length).toBe(callsAfterError + 1);
    expect(component['stepperState']()?.status).toBe('running');

    vi.useRealTimers();
  });
});

describe('LaunchPage — query-param prefill (V1 triage cross-link, add-gap-finder-triage-view)', () => {
  function setupPageWithParams(
    params: Record<string, string>,
    apollo: { query: ReturnType<typeof vi.fn>; mutate: ReturnType<typeof vi.fn> },
  ) {
    TestBed.configureTestingModule({
      imports: [
        LaunchPage,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [
        { provide: Apollo, useValue: apollo },
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(params) } },
        },
      ],
    });

    const fixture = TestBed.createComponent(LaunchPage);
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance };
  }

  it('?ticker=AAPL seeds the ticker input and fires the live validation', () => {
    vi.useFakeTimers();
    const queryFn = vi.fn().mockImplementation(({ query }) => {
      const source = query.definitions[0].name.value as string;
      if (source === 'GapFinderValidateTicker') {
        return of({ data: { gapFinderValidateTicker: { valid: true, name: 'Apple', exchange: 'NASDAQ', currency: 'USD' } } });
      }
      if (source === 'GapFinderPeersPreview') {
        return of({ data: { gapFinderPeersPreview: { peers: [] } } });
      }
      throw new Error(`unexpected query ${source}`);
    });
    const { component } = setupPageWithParams(
      { ticker: 'AAPL', origin: 'IDEA' },
      { query: queryFn, mutate: vi.fn() },
    );

    vi.advanceTimersByTime(400); // the seeded value goes through the same debounce pipe

    expect(component['validity']()).toMatchObject({ status: 'valid', name: 'Apple' });
    vi.useRealTimers();
  });

  it('?origin=IDEA makes a subsequent launch carry origin IDEA', () => {
    vi.useFakeTimers();
    const queryFn = vi.fn().mockImplementation(({ query }) => {
      const source = query.definitions[0].name.value as string;
      if (source === 'GapFinderValidateTicker') {
        return of({ data: { gapFinderValidateTicker: { valid: true } } });
      }
      if (source === 'GapFinderPeersPreview') {
        return of({ data: { gapFinderPeersPreview: { peers: [] } } });
      }
      throw new Error(`unexpected query ${source}`);
    });
    const mutateFn = vi.fn().mockReturnValue(
      of({
        data: {
          gapFinderLaunchStudy: { runId: null, status: GapFinderLaunchStudyStatusEnum.SKIPPED, existingRecentStudy: null },
        },
      }),
    );
    const { component } = setupPageWithParams(
      { ticker: 'AAPL', origin: 'IDEA' },
      { query: queryFn, mutate: mutateFn },
    );
    vi.advanceTimersByTime(400);

    TestBed.runInInjectionContext(() => component.onLaunch({ force: false }));

    expect(mutateFn).toHaveBeenCalledTimes(1);
    expect(mutateFn.mock.calls[0][0].variables.payload.origin).toBe('IDEA');
    vi.useRealTimers();
  });

  it('an unknown origin query-param falls back to MANUAL (never trusted blindly)', () => {
    vi.useFakeTimers();
    const queryFn = vi.fn().mockImplementation(({ query }) => {
      const source = query.definitions[0].name.value as string;
      if (source === 'GapFinderValidateTicker') {
        return of({ data: { gapFinderValidateTicker: { valid: true } } });
      }
      if (source === 'GapFinderPeersPreview') {
        return of({ data: { gapFinderPeersPreview: { peers: [] } } });
      }
      throw new Error(`unexpected query ${source}`);
    });
    const mutateFn = vi.fn().mockReturnValue(
      of({
        data: {
          gapFinderLaunchStudy: { runId: null, status: GapFinderLaunchStudyStatusEnum.SKIPPED, existingRecentStudy: null },
        },
      }),
    );
    const { component } = setupPageWithParams(
      { ticker: 'AAPL', origin: 'HACKED' },
      { query: queryFn, mutate: mutateFn },
    );
    vi.advanceTimersByTime(400);

    TestBed.runInInjectionContext(() => component.onLaunch({ force: false }));

    expect(mutateFn.mock.calls[0][0].variables.payload.origin).toBe('MANUAL');
    vi.useRealTimers();
  });

  it('regression: no query params -> idle ticker and origin MANUAL on launch', () => {
    vi.useFakeTimers();
    const queryFn = vi.fn().mockImplementation(({ query }) => {
      const source = query.definitions[0].name.value as string;
      if (source === 'GapFinderValidateTicker') {
        return of({ data: { gapFinderValidateTicker: { valid: true } } });
      }
      if (source === 'GapFinderPeersPreview') {
        return of({ data: { gapFinderPeersPreview: { peers: [] } } });
      }
      throw new Error(`unexpected query ${source}`);
    });
    const mutateFn = vi.fn().mockReturnValue(
      of({
        data: {
          gapFinderLaunchStudy: { runId: null, status: GapFinderLaunchStudyStatusEnum.SKIPPED, existingRecentStudy: null },
        },
      }),
    );
    const { component } = setupPageWithParams({}, { query: queryFn, mutate: mutateFn });

    expect(component['validity']()).toEqual({ status: 'idle' }); // nothing seeded

    TestBed.runInInjectionContext(() => component.onTickerInput('msft'));
    vi.advanceTimersByTime(400);
    TestBed.runInInjectionContext(() => component.onLaunch({ force: false }));

    expect(mutateFn.mock.calls[0][0].variables.payload.origin).toBe('MANUAL');
    vi.useRealTimers();
  });
});
