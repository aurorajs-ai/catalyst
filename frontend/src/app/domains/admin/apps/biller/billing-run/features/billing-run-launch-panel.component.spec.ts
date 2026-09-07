import '@angular/compiler';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { CurrentAccountService } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { BillingRunLaunchPanelComponent } from './billing-run-launch-panel.component';

const LAUNCH = 'biller.billingRun.launch';
const CANCEL = 'biller.billingRun.cancel';

describe('BillingRunLaunchPanelComponent', () => {
  let fixture: ComponentFixture<BillingRunLaunchPanelComponent>;

  function setup(
    options: { cycles?: string[] | null; launching?: boolean; permissions?: string[] } = {},
  ) {
    const { cycles = ['C01'], launching = false, permissions = [LAUNCH, CANCEL] } = options;

    TestBed.configureTestingModule({
      imports: [
        BillingRunLaunchPanelComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [
        {
          provide: CurrentAccountService,
          useValue: { hasPermission: (p: string) => permissions.includes(p) },
        },
      ],
    });

    fixture = TestBed.createComponent(BillingRunLaunchPanelComponent);
    fixture.componentRef.setInput('cycles', cycles);
    fixture.componentRef.setInput('launching', launching);
    fixture.detectChanges();
  }

  function byTestId<T extends HTMLElement>(id: string): T | null {
    return fixture.nativeElement.querySelector(`[data-testid="${id}"]`);
  }

  function typeMonth(value: string): void {
    const input = byTestId<HTMLInputElement>('launch-period')!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  it('emits launch with the period and cycle the controls hold', () => {
    setup({ cycles: ['C01'] });
    const emitted: unknown[] = [];
    fixture.componentInstance.launch.subscribe((value) => emitted.push(value));

    typeMonth('2026-07');
    byTestId<HTMLButtonElement>('launch-button')!.click();

    expect(emitted).toEqual([{ period: '202607', cycle: 'C01' }]);
  });

  it('disables the launch action while a launch is in flight', () => {
    setup({ cycles: ['C01'], launching: true });
    typeMonth('2026-07');

    expect(byTestId<HTMLButtonElement>('launch-button')!.disabled).toBe(true);
  });

  it('disables the launch action while the period is empty', () => {
    setup({ cycles: ['C01'] });

    expect(byTestId<HTMLButtonElement>('launch-button')!.disabled).toBe(true);
  });

  it('keeps the operator selection after a refused launch re-enables the action', () => {
    setup({ cycles: ['C01'], launching: true });
    typeMonth('2026-07');

    fixture.componentRef.setInput('launching', false);
    fixture.detectChanges();

    expect(byTestId<HTMLInputElement>('launch-period')!.value).toBe('2026-07');
    expect(byTestId<HTMLButtonElement>('launch-button')!.disabled).toBe(false);
  });

  it('preselects the only cycle in the customer master', () => {
    setup({ cycles: ['C02'] });
    const emitted: unknown[] = [];
    fixture.componentInstance.launch.subscribe((value) => emitted.push(value));

    typeMonth('2026-07');
    byTestId<HTMLButtonElement>('launch-button')!.click();

    expect(emitted).toEqual([{ period: '202607', cycle: 'C02' }]);
  });

  it('preselects nothing when several cycles are offered, and keeps the launch unavailable', () => {
    setup({ cycles: ['C01', 'C02'] });
    typeMonth('2026-07');

    expect(fixture.componentInstance.cycle()).toBe('');
    expect(byTestId<HTMLButtonElement>('launch-button')!.disabled).toBe(true);
  });

  it('tells the operator there is no cycle to bill on an empty customer master', () => {
    setup({ cycles: [] });
    typeMonth('2026-07');

    expect(byTestId('no-cycle-message')).not.toBeNull();
    expect(byTestId<HTMLButtonElement>('launch-button')!.disabled).toBe(true);
  });

  it('shows no such message when a cycle is available', () => {
    setup({ cycles: ['C01'] });

    expect(byTestId('no-cycle-message')).toBeNull();
  });

  it('emits the delete request for the period the controls hold', () => {
    setup();
    const emitted: unknown[] = [];
    fixture.componentInstance.deleteMonth.subscribe((value) => emitted.push(value));

    typeMonth('2026-07');
    byTestId<HTMLButtonElement>('delete-month-button')!.click();

    expect(emitted).toEqual([{ period: '202607' }]);
  });

  it('disables the delete action while the period is empty', () => {
    setup();

    expect(byTestId<HTMLButtonElement>('delete-month-button')!.disabled).toBe(true);
  });

  // Three states, not two. "No cycle to bill: no customer carries a billing cycle" is a claim about
  // the customer master, and it must not be made when the master was never read — a cycles request
  // that has not answered yet, or that was refused, is not an empty master.
  it('says nothing about the customer master while the cycles are not known', () => {
    setup({ cycles: null });

    expect(byTestId('no-cycle-message')).toBeNull();
    expect(byTestId('cycles-unknown-message')).not.toBeNull();
    expect(byTestId('launch-cycle')).toBeNull();
  });

  it('keeps the launch unavailable while the cycles are not known', () => {
    setup({ cycles: null });
    typeMonth('2026-07');

    expect(byTestId<HTMLButtonElement>('launch-button')!.disabled).toBe(true);
  });

  it('claims an empty master only once the master was actually read', () => {
    setup({ cycles: [] });

    expect(byTestId('no-cycle-message')).not.toBeNull();
    expect(byTestId('cycles-unknown-message')).toBeNull();
  });

  it('offers no launch control without the launch permission', () => {
    setup({ permissions: [CANCEL] });

    expect(byTestId('launch-button')).toBeNull();
  });

  it('offers no delete action without the cancel permission', () => {
    setup({ permissions: [LAUNCH] });

    expect(byTestId('delete-month-button')).toBeNull();
  });

  it('renders nothing at all for an operator holding neither permission', () => {
    setup({ permissions: [] });

    expect(byTestId('launch-button')).toBeNull();
    expect(byTestId('delete-month-button')).toBeNull();
    expect(byTestId('launch-period')).toBeNull();
  });
});
