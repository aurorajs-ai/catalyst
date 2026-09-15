/**
 * The control-plane handlers the runs list adds inside its `#region customizations`.
 *
 * They were reachable only by hand until now, and they are the handlers that SEND things: a launch,
 * a cancellation, and — importantly — the two paths that must send nothing at all. The pure
 * decisions live in `billing-run.derive.ts` and are tested there; what is measured here is the
 * orchestration around them, which is where a stray mutation would hide.
 *
 * The class is built inside an injection context rather than rendered for every describe block but
 * one: the assertions are about what reaches the service, and rendering would drag in the data
 * table and the rest of the Transloco bundle for no added evidence there. The exception is the
 * delete-month confirmation itself — `describe('rendering the delete-month confirmation')` below —
 * because naming the period, the cycle and the consequence is a TEMPLATE claim, not a state claim:
 * a regression dropping `{{cycle}}` from the confirmation string would leave every signal-level
 * assertion elsewhere in this file green.
 */
import '@angular/compiler';
import { ActivatedRoute, Router } from '@angular/router';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CurrentAccountService } from '@aurora';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { BillerBillingRunStateEnum as State } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of, throwError, type Observable } from 'rxjs';
import {
  BILLING_RUN_POLLING_FAILURE_BUDGET,
  BILLING_RUN_POLLING_INTERVAL_MS,
} from '../data-access/use-billing-run-polling';
import { BillingRunControlService } from '../data-access/billing-run-control.service';
import BillingRunListComponent from './billing-run-list.component';

const control = {
  launch: vi.fn(),
  cancel: vi.fn(),
  retryCustomer: vi.fn(),
  findReservingRun: vi.fn(),
  getActiveCycles: vi.fn(),
};

const apollo = { query: vi.fn(), mutate: vi.fn() };

/** Flipped by a test that wants to arrive BEFORE the account load has settled. */
const permissionsLoaded = signal(true);
const granted = signal<string[]>(['biller.billingRun.launch', 'biller.billingRun.cancel']);

function build(
  options: {
    seededRunState?: State;
    cycles?: Observable<{ id: string; code: string }[]>;
  } = {},
): BillingRunListComponent {
  const rows = options.seededRunState
    ? [{ __typename: 'BillerBillingRun', id: 'run-1', rowId: 1, state: options.seededRunState }]
    : [];

  control.launch.mockReturnValue(of({ id: 'run-9' }));
  control.cancel.mockReturnValue(of(true));
  control.findReservingRun.mockReturnValue(of(null));
  control.getActiveCycles.mockReturnValue(options.cycles ?? of([{ id: 'cycle-1', code: 'C01' }]));
  apollo.query.mockReturnValue(of({ data: { pagination: { total: 0, count: 0, rows: [] } } }));

  TestBed.configureTestingModule({
    providers: [
      { provide: BillingRunControlService, useValue: control },
      { provide: Apollo, useValue: apollo },
      {
        provide: CurrentAccountService,
        useValue: {
          permissionsLoaded,
          hasPermission: (permission: string) =>
            permissionsLoaded() && granted().includes(permission),
        },
      },
      { provide: TranslocoService, useValue: { translate: (key: string) => key } },
      { provide: Router, useValue: { navigate: vi.fn() } },
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: { data: { pagination: { total: rows.length, count: rows.length, rows } } },
        },
      },
    ],
  });

  return TestBed.runInInjectionContext(() => new BillingRunListComponent());
}

describe('BillingRunListComponent control plane', () => {
  // `vi.spyOn` on the object, not `vi.mock` on the module: this runner has `isolate: false`, where
  // module mocking is flaky.
  beforeEach(() => {
    permissionsLoaded.set(true);
    granted.set(['biller.billingRun.launch', 'biller.billingRun.cancel']);
    vi.useFakeTimers();
    vi.spyOn(toast, 'success').mockImplementation(() => 0);
    vi.spyOn(toast, 'error').mockImplementation(() => 0);
    vi.spyOn(toast, 'info').mockImplementation(() => 0);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  describe('launching', () => {
    it('launches exactly the period the controls hold', async () => {
      const component = build();

      await component.onLaunch({ period: '202611', cycle: 'C01' });

      expect(control.launch).toHaveBeenCalledExactlyOnceWith('202611', expect.any(String));
    });

    // The panel offers the cycle's CODE, but the launch mutation takes the master row's id — this
    // is only exercised once the master read has actually landed, so the effect must be ticked
    // first. Without the tick, `cycleOptions` stays null and `onLaunch` falls back to the code
    // itself, which would pass this assertion for the wrong reason.
    it('maps the selected cycle code to the master row\'s id before launching', async () => {
      const component = build({ cycles: of([{ id: 'cycle-9', code: 'C01' }]) });
      TestBed.tick();

      await component.onLaunch({ period: '202611', cycle: 'C01' });

      expect(control.launch).toHaveBeenCalledExactlyOnceWith('202611', 'cycle-9');
    });

    // Both halves of the claim, because `launching` is ALSO false before the call: asserting only
    // its final value passes even if the whole method body is replaced with `return`.
    it('holds the controls closed while in flight and re-opens them on a refusal', async () => {
      const component = build();
      let seenWhileInFlight: boolean | null = null;
      control.launch.mockImplementation(() => {
        seenWhileInFlight = component['launching']();
        return throwError(() => new Error('already billed'));
      });

      await component.onLaunch({ period: '202611', cycle: 'C01' });

      expect(seenWhileInFlight).toBe(true);
      expect(component['launching']()).toBe(false);
    });

    it('adds no message of its own on a refusal, and does not re-read the table', async () => {
      const component = build();
      const queriesBefore = apollo.query.mock.calls.length;
      control.launch.mockReturnValue(throwError(() => new Error('already billed')));

      await component.onLaunch({ period: '202611', cycle: 'C01' });

      expect(toast.success).not.toHaveBeenCalled();
      expect(toast.error).not.toHaveBeenCalled();
      expect(apollo.query.mock.calls.length).toBe(queriesBefore);
    });

    it('announces a launch it accepted, and re-reads the table', async () => {
      const component = build();
      const queriesBefore = apollo.query.mock.calls.length;

      await component.onLaunch({ period: '202611', cycle: 'C01' });

      expect(toast.success).toHaveBeenCalledOnce();
      expect(apollo.query.mock.calls.length).toBeGreaterThan(queriesBefore);
    });
  });

  // `hasPermission` answers false until the account load settles, that load is fired
  // asynchronously, and this route carries no permission guard. A constructor that merely ASKS
  // loses the race silently and for good: the master is never read, and the panel — whose own gate
  // IS reactive — then offers a launch with no cycle to pick.
  describe('reading the customer master behind the launch permission', () => {
    it('waits for the account to settle instead of asking before it has', () => {
      permissionsLoaded.set(false);
      const component = build();

      // Flush while the account is STILL unsettled: without this the effect has simply not run
      // yet, and the assertion below would hold for any effect body at all.
      TestBed.tick();
      expect(control.getActiveCycles).not.toHaveBeenCalled();
      expect(component['cycles']()).toBeNull();

      permissionsLoaded.set(true);
      TestBed.tick();

      expect(control.getActiveCycles).toHaveBeenCalledOnce();
      expect(component['cycles']()).toEqual(['C01']);
    });

    it('reads nothing for an operator who can neither launch nor delete, once the account has settled', () => {
      granted.set(['biller.billingRun.get']);
      const component = build();
      TestBed.tick();

      expect(control.getActiveCycles).not.toHaveBeenCalled();
      expect(component['cycles']()).toBeNull();
    });

    // Deleting also resolves through a cycle now, so a cancel-only operator needs the master read
    // too — the old gate (launch permission alone) would have left them with no cycle to pick.
    it('reads the master for an operator who can only delete, not launch', () => {
      granted.set(['biller.billingRun.cancel']);
      const component = build();
      TestBed.tick();

      expect(control.getActiveCycles).toHaveBeenCalledOnce();
      expect(component['cycles']()).toEqual(['C01']);
    });

    // The failure leaves the master UNKNOWN, never "empty": the panel must not claim a fact about
    // a master it could not read.
    it('records a refused read as refused, and leaves the master unknown', () => {
      const component = build({ cycles: throwError(() => new Error('403')) });
      TestBed.tick();

      expect(component['cycles']()).toBeNull();
      expect(component['cyclesFailed']()).toBe(true);
    });

    it('records no failure when the read simply answers', () => {
      const component = build();
      TestBed.tick();

      expect(component['cyclesFailed']()).toBe(false);
    });

    it('records an empty master only when the read actually answered empty', () => {
      const component = build({ cycles: of([]) });
      TestBed.tick();

      expect(component['cycles']()).toEqual([]);
    });
  });

  describe('watching a run in flight from the list', () => {
    it('re-reads the table while a visible run can still advance', () => {
      const component = build({ seededRunState: State.IN_PROGRESS });
      const before = apollo.query.mock.calls.length;

      vi.advanceTimersByTime(BILLING_RUN_POLLING_INTERVAL_MS * 2);

      expect(apollo.query.mock.calls.length).toBe(before + 2);
      expect(component).toBeDefined();
    });

    it('re-reads nothing when no visible run can advance', () => {
      build({ seededRunState: State.COMPLETED });
      const before = apollo.query.mock.calls.length;

      vi.advanceTimersByTime(BILLING_RUN_POLLING_INTERVAL_MS * 3);

      expect(apollo.query.mock.calls.length).toBe(before);
    });

    // Without a budget, a downed API is re-read every three seconds for as long as the screen
    // stays open — each tick raising an error toast AND an unhandled promise rejection, because
    // the table's refetch re-throws and the call site never caught it. The rows it left behind
    // still read as in flight, so nothing else could stop the tick either.
    it('gives up re-reading after a budget of consecutive failures', async () => {
      build({ seededRunState: State.IN_PROGRESS });
      apollo.query.mockReturnValue(throwError(() => new Error('api down')));
      const before = apollo.query.mock.calls.length;

      // `advanceTimersByTimeAsync` drains the microtasks between ticks, so each failure is counted
      // before the next tick reads the budget.
      for (let i = 0; i < BILLING_RUN_POLLING_FAILURE_BUDGET + 3; i++) {
        await vi.advanceTimersByTimeAsync(BILLING_RUN_POLLING_INTERVAL_MS);
      }

      expect(apollo.query.mock.calls.length - before).toBe(BILLING_RUN_POLLING_FAILURE_BUDGET);
    });

    // "Consecutive" has to mean consecutive. A budget that cannot be refilled turns a nine-second
    // blip into a dead screen for the rest of the visit, and the tick's own success handler cannot
    // refill it — once the budget stops the tick, nothing inside it runs again.
    it('resumes re-reading after a read lands, however it was issued', async () => {
      const component = build({ seededRunState: State.IN_PROGRESS });
      apollo.query.mockReturnValue(throwError(() => new Error('api down')));
      for (let i = 0; i < BILLING_RUN_POLLING_FAILURE_BUDGET; i++) {
        await vi.advanceTimersByTimeAsync(BILLING_RUN_POLLING_INTERVAL_MS);
      }

      apollo.query.mockReturnValue(
        of({
          data: {
            pagination: {
              total: 1,
              count: 1,
              rows: [{ __typename: 'BillerBillingRun', id: 'run-1', rowId: 1, state: State.IN_PROGRESS }],
            },
          },
        }),
      );
      await component.onLaunch({ period: '202611', cycle: 'C01' });
      const afterRecovery = apollo.query.mock.calls.length;

      await vi.advanceTimersByTimeAsync(BILLING_RUN_POLLING_INTERVAL_MS * 2);

      expect(apollo.query.mock.calls.length).toBe(afterRecovery + 2);
    });
  });

  describe('deleting a month', () => {
    it('resolves the pair through the reserving run, naming both, sending nothing yet', async () => {
      const component = build();
      control.findReservingRun.mockReturnValue(of({ id: 'run-7' }));

      await component.onRequestDeleteMonth({ period: '202607', cycle: 'C01' });

      expect(control.findReservingRun).toHaveBeenCalledExactlyOnceWith('202607', 'C01');
      expect(component['periodToDelete']()).toBe('202607');
      expect(component['cycleToDelete']()).toBe('C01');
      expect(component['runToCancel']()).toBe('run-7');
      expect(control.cancel).not.toHaveBeenCalled();
    });

    it('sends NO mutation for a pair that was never billed', async () => {
      const component = build();
      control.findReservingRun.mockReturnValue(of(null));

      await component.onRequestDeleteMonth({ period: '202612', cycle: 'C01' });

      expect(component['periodToDelete']()).toBeNull();
      expect(component['cycleToDelete']()).toBeNull();
      expect(component['runToCancel']()).toBeNull();
      expect(control.cancel).not.toHaveBeenCalled();
    });

    it('sends nothing when the operator dismisses the confirmation', async () => {
      const component = build();
      control.findReservingRun.mockReturnValue(of({ id: 'run-7' }));
      await component.onRequestDeleteMonth({ period: '202607', cycle: 'C01' });

      component.onDismissDeleteMonth();

      expect(component['periodToDelete']()).toBeNull();
      expect(component['cycleToDelete']()).toBeNull();
      expect(control.cancel).not.toHaveBeenCalled();
    });

    it('cancels the resolved run once, and only after the operator confirms', async () => {
      const component = build();
      control.findReservingRun.mockReturnValue(of({ id: 'run-7' }));
      await component.onRequestDeleteMonth({ period: '202607', cycle: 'C01' });

      await component.onConfirmDeleteMonth();

      expect(control.cancel).toHaveBeenCalledExactlyOnceWith('run-7');
      expect(component['periodToDelete']()).toBeNull();
    });

    // Mutation this catches: a cancel that reaches the backend but never re-reads the table would
    // leave the list showing the deleted run's stale row until something else happens to refetch —
    // the operator would see no evidence the month is billable again.
    it('re-reads the table once the deletion is accepted', async () => {
      const component = build();
      control.findReservingRun.mockReturnValue(of({ id: 'run-7' }));
      await component.onRequestDeleteMonth({ period: '202607', cycle: 'C01' });
      const queriesBefore = apollo.query.mock.calls.length;

      await component.onConfirmDeleteMonth();

      expect(apollo.query.mock.calls.length).toBeGreaterThan(queriesBefore);
    });

    it('cancels nothing when confirmed with no run resolved', async () => {
      const component = build();

      await component.onConfirmDeleteMonth();

      expect(control.cancel).not.toHaveBeenCalled();
    });

    it('clears the pending run even when the cancellation is refused', async () => {
      const component = build();
      control.findReservingRun.mockReturnValue(of({ id: 'run-7' }));
      await component.onRequestDeleteMonth({ period: '202607', cycle: 'C01' });
      control.cancel.mockReturnValue(throwError(() => new Error('boom')));

      await component.onConfirmDeleteMonth();

      expect(component['periodToDelete']()).toBeNull();
      expect(component['runToCancel']()).toBeNull();
    });
  });
});

describe('rendering the delete-month confirmation', () => {
  let fixture: ComponentFixture<BillingRunListComponent>;

  // Real interpolated strings, not the identity mock the rest of this file uses — a mock that
  // echoes the key back would pass even with `{{cycle}}` dropped from the template, which is
  // exactly the regression this describe block exists to catch.
  function buildRendered(): ComponentFixture<BillingRunListComponent> {
    control.launch.mockReturnValue(of({ id: 'run-9' }));
    control.cancel.mockReturnValue(of(true));
    control.findReservingRun.mockReturnValue(of({ id: 'run-7' }));
    // Both cycles exist in the master, so "does not name a sibling cycle" below actually has a
    // sibling to accidentally leak, not an absence that would pass regardless.
    control.getActiveCycles.mockReturnValue(
      of([
        { id: 'cycle-1', code: 'C01' },
        { id: 'cycle-2', code: 'C02' },
      ]),
    );
    apollo.query.mockReturnValue(of({ data: { pagination: { total: 0, count: 0, rows: [] } } }));

    TestBed.configureTestingModule({
      imports: [
        BillingRunListComponent,
        TranslocoTestingModule.forRoot({
          langs: {
            en: {
              'biller.billing-run.DeleteMonthTitle':
                'Delete the billing of {{period}} for cycle {{cycle}}',
              'biller.billing-run.DeleteMonthConfirmation':
                'The invoices, lines and remittance of period {{period}} for cycle {{cycle}} will be removed permanently. The deletion is physical and irreversible.',
            },
            es: {},
          },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en', 'es'] },
        }),
      ],
      providers: [
        { provide: BillingRunControlService, useValue: control },
        { provide: Apollo, useValue: apollo },
        {
          provide: CurrentAccountService,
          useValue: {
            permissionsLoaded,
            hasPermission: (permission: string) =>
              permissionsLoaded() && granted().includes(permission),
          },
        },
        { provide: Router, useValue: { navigate: vi.fn() } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { pagination: { total: 0, count: 0, rows: [] } } } },
        },
      ],
    });

    const created = TestBed.createComponent(BillingRunListComponent);
    created.detectChanges();
    return created;
  }

  beforeEach(() => {
    permissionsLoaded.set(true);
    granted.set(['biller.billingRun.launch', 'biller.billingRun.cancel']);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('names the period, the cycle and states the deletion is physical and irreversible', async () => {
    fixture = buildRendered();

    await fixture.componentInstance.onRequestDeleteMonth({ period: '202607', cycle: 'C01' });
    fixture.detectChanges();

    const rendered = document.body.textContent ?? '';
    expect(rendered).toContain('202607');
    expect(rendered).toContain('cycle C01');
    expect(rendered).toContain('physical and irreversible');
  });

  it('does not name a sibling cycle in the confirmation', async () => {
    fixture = buildRendered();

    await fixture.componentInstance.onRequestDeleteMonth({ period: '202607', cycle: 'C01' });
    fixture.detectChanges();

    const rendered = document.body.textContent ?? '';
    expect(rendered).not.toContain('cycle C02');
  });
});
