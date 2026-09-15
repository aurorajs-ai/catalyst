import '@angular/compiler';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { CurrentAccountService } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { BillingRunLaunchPanelComponent } from './billing-run-launch-panel.component';

const LAUNCH = 'biller.billingRun.launch';
const CANCEL = 'biller.billingRun.cancel';

// jsdom has neither. Opening the select's overlay drives `ActiveDescendantKeyManager`, which reads
// both on the highlighted item — a scoped, disposable stub, not a global test-environment change.
class FakeResizeObserver {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}

describe('BillingRunLaunchPanelComponent', () => {
  let fixture: ComponentFixture<BillingRunLaunchPanelComponent>;
  const originalResizeObserver = globalThis.ResizeObserver;
  const originalScrollIntoView = Element.prototype.scrollIntoView;

  beforeAll(() => {
    globalThis.ResizeObserver = FakeResizeObserver as unknown as typeof ResizeObserver;
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterAll(() => {
    if (originalResizeObserver) globalThis.ResizeObserver = originalResizeObserver;
    Element.prototype.scrollIntoView = originalScrollIntoView;
  });

  function setup(
    options: {
      cycles?: string[] | null;
      cyclesFailed?: boolean;
      launching?: boolean;
      permissions?: string[];
    } = {},
  ) {
    const {
      cycles = ['C01'],
      cyclesFailed = false,
      launching = false,
      permissions = [LAUNCH, CANCEL],
    } = options;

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
    fixture.componentRef.setInput('cyclesFailed', cyclesFailed);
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

  it('offers every active cycle exactly once when several are held', () => {
    setup({ cycles: ['C01', 'C02', 'C03'] });

    document.getElementById('billing-run-cycle')!.click();
    fixture.detectChanges();

    const rendered = Array.from(document.querySelectorAll('hlm-select-item')).map((item) =>
      item.textContent?.trim(),
    );

    expect(rendered).toEqual(['C01', 'C02', 'C03']);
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

  it('emits the delete request for the period and cycle the controls hold', () => {
    setup({ cycles: ['C01'] });
    const emitted: unknown[] = [];
    fixture.componentInstance.deleteMonth.subscribe((value) => emitted.push(value));

    typeMonth('2026-07');
    byTestId<HTMLButtonElement>('delete-month-button')!.click();

    expect(emitted).toEqual([{ period: '202607', cycle: 'C01' }]);
  });

  it('emits the cycle the operator picked when several are offered', () => {
    setup({ cycles: ['C01', 'C02'] });
    const emitted: unknown[] = [];
    fixture.componentInstance.deleteMonth.subscribe((value) => emitted.push(value));

    typeMonth('2026-07');
    fixture.componentInstance.cycle.set('C02');
    fixture.detectChanges();
    byTestId<HTMLButtonElement>('delete-month-button')!.click();

    expect(emitted).toEqual([{ period: '202607', cycle: 'C02' }]);
  });

  it('disables the delete action while the period is empty', () => {
    setup();

    expect(byTestId<HTMLButtonElement>('delete-month-button')!.disabled).toBe(true);
  });

  it('disables the delete action while several cycles are offered and none is picked', () => {
    setup({ cycles: ['C01', 'C02'] });
    typeMonth('2026-07');

    expect(byTestId<HTMLButtonElement>('delete-month-button')!.disabled).toBe(true);
  });

  it('offers the cycle control to an operator who can only delete, not launch', () => {
    setup({ permissions: [CANCEL], cycles: ['C01', 'C02'] });

    expect(byTestId('launch-cycle')).not.toBeNull();
  });

  // Three states, not two, and the third splits again. "No cycle to bill: no customer carries a
  // billing cycle" is a claim about the customer master and must not be made when the master was
  // never read. "Could not be read, reload the screen" is a claim about the REQUEST, and must not
  // be made while it is simply still in flight.
  it('says nothing at all while the cycles have not answered yet', () => {
    setup({ cycles: null });

    expect(byTestId('no-cycle-message')).toBeNull();
    expect(byTestId('cycles-failed-message')).toBeNull();
    expect(byTestId('launch-cycle')).toBeNull();
  });

  it('keeps the launch unavailable while the cycles have not answered yet', () => {
    setup({ cycles: null });
    typeMonth('2026-07');

    expect(byTestId<HTMLButtonElement>('launch-button')!.disabled).toBe(true);
  });

  it('reports a refused read as a refused read, not as an empty master', () => {
    setup({ cycles: null, cyclesFailed: true });

    expect(byTestId('cycles-failed-message')).not.toBeNull();
    expect(byTestId('no-cycle-message')).toBeNull();
    expect(byTestId('launch-cycle')).toBeNull();
  });

  it('claims an empty master only once the master was actually read', () => {
    setup({ cycles: [] });

    expect(byTestId('no-cycle-message')).not.toBeNull();
    expect(byTestId('cycles-failed-message')).toBeNull();
  });

  // The label has to name the control the operator focuses, which is the button the select renders
  // — the host custom element is not labelable, so pointing at it names nothing.
  it('names the cycle control with the caption above it', () => {
    setup({ cycles: ['C01', 'C02'] });

    const label = fixture.nativeElement.querySelector('label[for="billing-run-cycle"]');
    expect(label).not.toBeNull();
    expect(document.getElementById('billing-run-cycle')!.tagName).toBe('BUTTON');
  });

  it('points the caption at nothing when there is no control to point at', () => {
    setup({ cycles: [] });

    expect(fixture.nativeElement.querySelector('label[for="billing-run-cycle"]')).toBeNull();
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
