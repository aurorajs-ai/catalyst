import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { FlexRender, flexRenderComponent } from '@tanstack/angular-table';
import rootEn from '../../../../../../../../public/i18n/en.json';
import { RulesEngineDecisionListActionsCell } from './rules-engine-decision-list-actions-cell.component';

// jsdom has no ResizeObserver / IntersectionObserver, which the overlays use.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const menuItems = () => Array.from(document.querySelectorAll<HTMLElement>('[hlmDropdownMenuItem]'));

describe('RulesEngineDecisionListActionsCell', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    document.body.innerHTML = '';
  });

  it('offers only a View item that hands the row of the cell to the view callback', async () => {
    const row = { id: 'decision-1' };
    const viewed: unknown[] = [];

    @Component({
      imports: [FlexRender],
      template: `
        <ng-container *flexRender="content; props: props()" />
      `,
    })
    class Host {
      readonly props = signal<object>({ row: { original: row } });
      readonly content = () =>
        flexRenderComponent(RulesEngineDecisionListActionsCell, {
          inputs: { onRequestView: (decision: unknown) => viewed.push(decision) },
        });
    }
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { en: rootEn },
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

    (fixture.nativeElement.querySelector('button') as HTMLButtonElement).click();
    await settle();

    const items = menuItems();
    expect(items.map((item) => (item.textContent ?? '').trim())).toEqual(['View']);

    items[0].click();
    await settle();

    expect(viewed).toEqual([row]);
  });
});
