import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';
import { PurchaseInvoiceHeaderStateBadge } from './purchase-invoice-header-state-badge.component';

interface Inputs {
  nameI18n: Record<string, string> | null | undefined;
  translatedLocales?: string[] | null;
  color?: string | null;
}

describe('PurchaseInvoiceHeaderStateBadge', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {}, de: {} },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en', 'es', 'de'] },
        }),
      ],
    });
  });

  function setup(inputs: Inputs) {
    const fixture = TestBed.createComponent(PurchaseInvoiceHeaderStateBadge);
    fixture.componentRef.setInput('nameI18n', inputs.nameI18n);
    fixture.componentRef.setInput('translatedLocales', inputs.translatedLocales ?? null);
    fixture.componentRef.setInput('color', inputs.color ?? null);
    fixture.detectChanges();
    return fixture;
  }

  const names = { en: 'In review', es: 'En revisión' };

  it('renders the state name in the active language', () => {
    expect(setup({ nameI18n: names }).nativeElement.textContent).toContain('In review');
  });

  it('follows the active language when it changes', async () => {
    const fixture = setup({ nameI18n: names });

    TestBed.inject(TranslocoService).setActiveLang('es');
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('En revisión');
    expect(fixture.nativeElement.textContent).not.toContain('In review');
  });

  it('falls back to the panel base language when the active one has no name', () => {
    TestBed.inject(TranslocoService).setActiveLang('de');

    const fixture = setup({ nameI18n: names, translatedLocales: ['en', 'es'] });

    expect(fixture.nativeElement.textContent).toContain('En revisión');
  });

  it('paints the dot with the color the state declares', () => {
    const dot = setup({ nameI18n: names, color: '#f59e0b' }).nativeElement.querySelector(
      '[data-testid="state-dot"]',
    ) as HTMLElement;

    expect(dot.style.backgroundColor).toBe('rgb(245, 158, 11)');
  });

  it('paints no inline color when the state has none, so the neutral token applies', () => {
    const dot = setup({ nameI18n: { es: 'Retenida' }, color: null }).nativeElement.querySelector(
      '[data-testid="state-dot"]',
    ) as HTMLElement;

    expect(dot).not.toBeNull();
    expect(dot.style.backgroundColor).toBe('');
  });

  it('renders nothing when the state is not loaded', () => {
    const element = setup({ nameI18n: undefined }).nativeElement as HTMLElement;

    expect(element.querySelector('[data-testid="state-dot"]')).toBeNull();
    expect(element.textContent?.trim()).toBe('');
  });
});
