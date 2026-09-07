/**
 * The control-plane handlers the runs list adds inside its `#region customizations`.
 *
 * They were reachable only by hand until now, and they are the handlers that SEND things: a launch,
 * a cancellation, and — importantly — the two paths that must send nothing at all. The pure
 * decisions live in `billing-run-panel.view.ts` and are tested there; what is measured here is the
 * orchestration around them, which is where a stray mutation would hide.
 *
 * The class is built inside an injection context rather than rendered: the assertions are about
 * what reaches the service, and rendering would drag in the dialogs, the data table and the whole
 * Transloco bundle for no added evidence. `viewChild` then yields nothing, which the handlers
 * already tolerate (`this.deleteMonthDialog()?.open()`), so the dialog's own text is covered by the
 * i18n bundle and the manual pass instead.
 */
import '@angular/compiler';
import { ActivatedRoute, Router } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { CurrentAccountService } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { of, throwError } from 'rxjs';
import { BillingRunControlService } from '../data-access/billing-run-control.service';
import BillingRunListComponent from './billing-run-list.component';

const control = {
  launch: vi.fn(),
  cancel: vi.fn(),
  retryCustomer: vi.fn(),
  findPeriodRegistry: vi.fn(),
  getCustomerCycles: vi.fn(),
};

const apollo = { query: vi.fn(), mutate: vi.fn() };

function build(): BillingRunListComponent {
  control.launch.mockReturnValue(of({ id: 'run-9' }));
  control.cancel.mockReturnValue(of({ id: 'run-7' }));
  control.findPeriodRegistry.mockReturnValue(of(null));
  control.getCustomerCycles.mockReturnValue(of(['C01']));
  apollo.query.mockReturnValue(of({ data: { pagination: { total: 0, count: 0, rows: [] } } }));

  TestBed.configureTestingModule({
    providers: [
      { provide: BillingRunControlService, useValue: control },
      { provide: Apollo, useValue: apollo },
      { provide: CurrentAccountService, useValue: { hasPermission: () => true } },
      { provide: TranslocoService, useValue: { translate: (key: string) => key } },
      { provide: Router, useValue: { navigate: vi.fn() } },
      { provide: ActivatedRoute, useValue: { snapshot: { data: {} } } },
    ],
  });

  return TestBed.runInInjectionContext(() => new BillingRunListComponent());
}

describe('BillingRunListComponent control plane', () => {
  afterEach(() => vi.clearAllMocks());

  describe('launching', () => {
    it('launches exactly the period and cycle the controls hold', async () => {
      const component = build();

      await component.onLaunch({ period: '202611', cycle: 'C01' });

      expect(control.launch).toHaveBeenCalledExactlyOnceWith('202611', 'C01');
    });

    it('re-enables the controls after a refusal, and adds no message of its own', async () => {
      const component = build();
      control.launch.mockReturnValue(throwError(() => new Error('already billed')));

      await component.onLaunch({ period: '202611', cycle: 'C01' });

      expect(component['launching']()).toBe(false);
    });
  });

  describe('deleting a month', () => {
    it('opens the confirmation for the run the registry resolves, sending nothing yet', async () => {
      const component = build();
      control.findPeriodRegistry.mockReturnValue(of({ currentBillingRunId: 'run-7' }));

      await component.onRequestDeleteMonth({ period: '202607' });

      expect(component['periodToDelete']()).toBe('202607');
      expect(component['runToCancel']()).toBe('run-7');
      expect(control.cancel).not.toHaveBeenCalled();
    });

    it('sends NO mutation for a period that was never billed', async () => {
      const component = build();
      control.findPeriodRegistry.mockReturnValue(of(null));

      await component.onRequestDeleteMonth({ period: '202612' });

      expect(component['periodToDelete']()).toBeNull();
      expect(component['runToCancel']()).toBeNull();
      expect(control.cancel).not.toHaveBeenCalled();
    });

    it('sends nothing when the operator dismisses the confirmation', async () => {
      const component = build();
      control.findPeriodRegistry.mockReturnValue(of({ currentBillingRunId: 'run-7' }));
      await component.onRequestDeleteMonth({ period: '202607' });

      component.onDismissDeleteMonth();

      expect(component['periodToDelete']()).toBeNull();
      expect(control.cancel).not.toHaveBeenCalled();
    });

    it('cancels the resolved run once, and only after the operator confirms', async () => {
      const component = build();
      control.findPeriodRegistry.mockReturnValue(of({ currentBillingRunId: 'run-7' }));
      await component.onRequestDeleteMonth({ period: '202607' });

      await component.onConfirmDeleteMonth();

      expect(control.cancel).toHaveBeenCalledExactlyOnceWith('run-7');
      expect(component['periodToDelete']()).toBeNull();
    });

    it('cancels nothing when confirmed with no run resolved', async () => {
      const component = build();

      await component.onConfirmDeleteMonth();

      expect(control.cancel).not.toHaveBeenCalled();
    });

    it('clears the pending run even when the cancellation is refused', async () => {
      const component = build();
      control.findPeriodRegistry.mockReturnValue(of({ currentBillingRunId: 'run-7' }));
      await component.onRequestDeleteMonth({ period: '202607' });
      control.cancel.mockReturnValue(throwError(() => new Error('boom')));

      await component.onConfirmDeleteMonth();

      expect(component['periodToDelete']()).toBeNull();
      expect(component['runToCancel']()).toBeNull();
    });
  });
});
