import '@angular/compiler';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import scopeEn from '../../../../../../../../public/i18n/business-partner-portal/en.json';
import { type ReviewTinVerdicts } from '../data-access/purchase-invoice-review.derive';
import { PurchaseInvoiceTinVerdict } from './purchase-invoice-tin-verdict.component';

function render(verdicts: Partial<ReviewTinVerdicts>) {
  TestBed.configureTestingModule({
    imports: [
      PurchaseInvoiceTinVerdict,
      TranslocoTestingModule.forRoot({
        langs: { en: { 'business-partner-portal': scopeEn } },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
  });
  const fixture = TestBed.createComponent(PurchaseInvoiceTinVerdict);
  fixture.componentRef.setInput('supplierTin', verdicts.supplierTin ?? null);
  fixture.componentRef.setInput('legalEntityTin', verdicts.legalEntityTin ?? null);
  fixture.detectChanges();

  return fixture;
}

const one = (fixture: ComponentFixture<unknown>, testId: string) =>
  fixture.nativeElement.querySelector(`[data-testid="${testId}"]`) as HTMLElement | null;

describe('PurchaseInvoiceTinVerdict', () => {
  it('warns about a supplier whose tax id differs from the one read, showing both', () => {
    const fixture = render({
      supplierTin: { verdict: 'MISMATCH', readTin: 'B-READ-1', masterTin: 'B-MASTER-2' } as never,
    });

    const alert = one(fixture, 'supplier-tin');
    expect(alert?.getAttribute('role')).toBe('alert');
    expect(alert?.textContent).toContain('B-READ-1');
    expect(alert?.textContent).toContain('B-MASTER-2');
  });

  it('shows both tax ids without a warning when they match', () => {
    const fixture = render({
      supplierTin: { verdict: 'MATCH', readTin: 'B-1', masterTin: 'B-1' } as never,
    });

    const info = one(fixture, 'supplier-tin');
    expect(info?.getAttribute('role')).not.toBe('alert');
    expect(info?.textContent).toContain('B-1');
  });

  it('shows nothing when there is nothing to compare', () => {
    const fixture = render({
      supplierTin: { verdict: 'NO_VERDICT', readTin: null, masterTin: null } as never,
      legalEntityTin: { verdict: 'NO_VERDICT', readTin: null } as never,
    });

    expect(one(fixture, 'supplier-tin')).toBeNull();
    expect(one(fixture, 'customer-tin')).toBeNull();
  });

  it('shows nothing before any verdict exists', () => {
    const fixture = render({});

    expect(one(fixture, 'supplier-tin')).toBeNull();
    expect(one(fixture, 'customer-tin')).toBeNull();
  });

  it('warns that the customer tax id read matches no legal entity, with the tax id read', () => {
    const fixture = render({
      legalEntityTin: { verdict: 'WITHOUT_LEGAL_ENTITY', readTin: 'A-CUSTOMER-9' } as never,
    });

    const alert = one(fixture, 'customer-tin');
    expect(alert?.getAttribute('role')).toBe('alert');
    expect(alert?.textContent).toContain('A-CUSTOMER-9');
  });

  it('warns about a customer without legal entity even when no tax id was read', () => {
    const fixture = render({
      legalEntityTin: { verdict: 'WITHOUT_LEGAL_ENTITY', readTin: null } as never,
    });

    expect(one(fixture, 'customer-tin')?.getAttribute('role')).toBe('alert');
  });
});
