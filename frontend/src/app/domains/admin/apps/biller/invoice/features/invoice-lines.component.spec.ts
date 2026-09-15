import '@angular/compiler';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type BillerInvoiceLine } from '@src/src/app/aurora.types';
import { InvoiceLinesComponent } from './invoice-lines.component';

function makeLine(overrides: Partial<BillerInvoiceLine> = {}): BillerInvoiceLine {
  return {
    __typename: 'BillerInvoiceLine',
    id: 'line-1',
    rowId: 1,
    invoiceId: 'invoice-1',
    concept: 'Cuota anual',
    deviceId: 'device-1',
    device: {
      __typename: 'BillerDevice',
      id: 'device-1',
      code: 'DEV-1',
    } as BillerInvoiceLine['device'],
    deviceCount: 1,
    quantity: 1,
    netAmount: 100,
    taxRate: 0.21,
    grossAmount: 121,
    sourceRef: 'transit-42',
    sort: 1,
    ...overrides,
  } as BillerInvoiceLine;
}

describe('InvoiceLinesComponent', () => {
  let fixture: ComponentFixture<InvoiceLinesComponent>;

  function setup(lines: BillerInvoiceLine[]) {
    TestBed.configureTestingModule({
      imports: [
        InvoiceLinesComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    });

    fixture = TestBed.createComponent(InvoiceLinesComponent);
    fixture.componentRef.setInput('lines', lines);
    fixture.detectChanges();
  }

  function rows(): HTMLElement[] {
    return [...fixture.nativeElement.querySelectorAll('[data-testid="invoice-line-row"]')];
  }

  it('renders one row per line, with concept, device, quantities and amounts', () => {
    setup([makeLine()]);

    const text = rows()[0].textContent ?? '';
    expect(rows()).toHaveLength(1);
    expect(text).toContain('Cuota anual');
    expect(text).toContain('DEV-1');
    expect(text).toContain('100');
    expect(text).toContain('121');
    expect(text).toContain('transit-42');
  });

  it('renders one row for each of several lines', () => {
    setup([makeLine({ id: 'line-1' }), makeLine({ id: 'line-2', concept: 'Recargo' })]);

    expect(rows()).toHaveLength(2);
  });

  it('states explicitly that the invoice has no lines', () => {
    setup([]);

    expect(rows()).toHaveLength(0);
    expect(
      fixture.nativeElement.querySelector('[data-testid="invoice-lines-empty"]'),
    ).not.toBeNull();
  });

  it('exposes no editable or create control at all — this screen is read-only', () => {
    setup([makeLine()]);

    expect(fixture.nativeElement.querySelectorAll('button')).toHaveLength(0);
    expect(fixture.nativeElement.querySelectorAll('input, textarea, select')).toHaveLength(0);
    expect(fixture.nativeElement.querySelectorAll('form')).toHaveLength(0);
  });
});
