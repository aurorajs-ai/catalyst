import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { FlexRender, flexRenderComponent } from '@tanstack/angular-table';
import scopeEn from '../../../../../../../../public/i18n/business-partner-portal/en.json';
import rootEn from '../../../../../../../../public/i18n/en.json';
import { PurchaseInvoiceHeaderListActionsCell } from './purchase-invoice-header-list-actions-cell.component';

// jsdom has no ResizeObserver / IntersectionObserver, which the overlays use.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const menuItems = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[hlmDropdownMenuItem]')).map((node) =>
    (node.textContent ?? '').trim(),
  );

const invoice = (code: string) => ({ state: { code }, issues: [] });

describe('PurchaseInvoiceHeaderListActionsCell', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    document.body.innerHTML = '';
  });

  it('follows the row of the flexRender context when the table reuses the cell', async () => {
    @Component({
      imports: [FlexRender],
      template: `
        <ng-container *flexRender="content; props: props()" />
      `,
    })
    class Host {
      readonly props = signal<object>({ row: { original: invoice('ERROR') } });
      readonly content = () =>
        flexRenderComponent(PurchaseInvoiceHeaderListActionsCell, {
          inputs: {
            onRequestEdit: () => undefined,
            onRequestDelete: () => undefined,
            onRequestReprocess: () => undefined,
          },
        });
    }
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { en: { ...rootEn, 'business-partner-portal': scopeEn } },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
        }),
      ],
    });
    const fixture = TestBed.createComponent(Host);
    const settle = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    await settle();
    const trigger = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

    trigger.click();
    await settle();
    expect(menuItems()).toContain('Reprocess');

    trigger.click();
    await settle();
    fixture.componentInstance.props.set({ row: { original: invoice('SENT') } });
    await settle();
    expect(fixture.nativeElement.querySelector('button')).toBe(trigger);
    trigger.click();
    await settle();

    expect(menuItems()).toContain('Edit');
    expect(menuItems()).not.toContain('Reprocess');
  });
});
