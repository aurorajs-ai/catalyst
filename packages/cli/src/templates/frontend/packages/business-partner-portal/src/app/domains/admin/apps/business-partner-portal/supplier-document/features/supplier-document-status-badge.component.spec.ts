import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { BusinessPartnerPortalSupplierDocumentStatusEnum } from '@src/src/app/aurora.types';
import scopeEn from '../../../../../../../../public/i18n/business-partner-portal/en.json';
import {
  SUPPLIER_DOCUMENT_STATUS_COLORS,
  SUPPLIER_DOCUMENT_STATUS_DOT_CLASSES,
} from '../supplier-document.status';
import { SupplierDocumentStatusBadge } from './supplier-document-status-badge.component';

function setup(status: string | null) {
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { en: { View: 'View', Close: 'Close' }, 'business-partner-portal/en': scopeEn },
        translocoConfig: {
          defaultLang: 'en',
          availableLangs: ['en'],
          scopes: { keepCasing: true },
        },
        preloadLangs: true,
      }),
    ],
  });
  const fixture = TestBed.createComponent(SupplierDocumentStatusBadge);
  fixture.componentRef.setInput('status', status);
  fixture.detectChanges();
  return fixture;
}

const dot = (fixture: ReturnType<typeof setup>): HTMLElement =>
  fixture.nativeElement.querySelector('[data-testid="status-dot"]');

describe('SUPPLIER_DOCUMENT_STATUS_COLORS', () => {
  it('declares a color for every status of the enum', () => {
    const statuses = Object.values(BusinessPartnerPortalSupplierDocumentStatusEnum);

    expect(Object.keys(SUPPLIER_DOCUMENT_STATUS_COLORS).sort()).toEqual([...statuses].sort());
  });
});

describe('SupplierDocumentStatusBadge', () => {
  it('renders the translated status name next to the dot', () => {
    const fixture = setup('SENT_FOR_PROCESSING');

    expect(fixture.nativeElement.textContent.trim()).toBe('Sent For Processing');
  });

  it('paints the dot with the class of the color mapped to the status', () => {
    const fixture = setup('ERROR');

    expect(dot(fixture).className).toContain(SUPPLIER_DOCUMENT_STATUS_DOT_CLASSES.red);
    expect(dot(fixture).className).toContain('bg-red-500');
  });

  it('paints different statuses with different colors', () => {
    expect(dot(setup('PROCESSED')).className).toContain('bg-green-500');
  });

  it('paints a status the map does not cover gray', () => {
    const fixture = setup('SOMETHING_NEW');

    expect(dot(fixture).className).toContain('bg-gray-400');
    expect(fixture.nativeElement.textContent.trim()).toBe('SOMETHING_NEW');
  });

  it('renders nothing without a status', () => {
    expect(setup(null).nativeElement.querySelector('[data-testid="status-dot"]')).toBeNull();
  });
});
