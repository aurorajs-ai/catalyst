import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { CustomFieldCatalogService } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import rootEn from '../../../../../../../../public/i18n/en.json';
import scopeEn from '../../../../../../../../public/i18n/business-partner-portal/en.json';
import PurchaseInvoiceHeaderListComponent from './purchase-invoice-header-list.component';

describe('PurchaseInvoiceHeaderListComponent', () => {
  it('offers no "New" action: invoices are created by the extraction, never by hand', async () => {
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { en: { ...rootEn, 'business-partner-portal': scopeEn } },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
        }),
      ],
      providers: [
        {
          provide: Apollo,
          useValue: { query: () => of({ data: { objects: [] } }), mutate: () => of({ data: {} }) },
        },
        { provide: CustomFieldCatalogService, useValue: { fetch: () => of({ groups: [] }) } },
        { provide: ActivatedRoute, useValue: { snapshot: { data: {} } } },
      ],
    });

    const fixture = TestBed.createComponent(PurchaseInvoiceHeaderListComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const actions = Array.from(element.querySelectorAll('button, a')).map(
      (node) => `${node.textContent ?? ''} ${node.getAttribute('href') ?? ''}`,
    );

    // The list rendered (its title is there), so an empty toolbar is not a failed render.
    expect(element.querySelector('h1')?.textContent).toContain(
      scopeEn['purchase-invoice-header'].Title,
    );
    expect(actions.some((action) => /\bnew\b/i.test(action))).toBe(false);
    expect('onNew' in fixture.componentInstance).toBe(false);
  });
});
