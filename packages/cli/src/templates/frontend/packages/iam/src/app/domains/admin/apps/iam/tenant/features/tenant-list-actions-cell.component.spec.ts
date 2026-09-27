/**
 * T-201 owner-approved extension: a managed row must stay viewable — the detail was only
 * reachable through Edit, so hiding Edit made a managed tenant unreachable from the UI.
 */
import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type IamTenant } from '@src/src/app/aurora.types';
import {
  FlexRenderDirective,
  flexRenderComponent,
  type CellContext,
} from '@tanstack/angular-table';
import { TenantListActionsCell } from './tenant-list-actions-cell.component';

function buildRow(managedBy: string | null): IamTenant {
  return { id: 'tenant-1', name: 'Acme', managedBy } as unknown as IamTenant;
}

/**
 * Renders the cell through the real `FlexRenderDirective` so `injectFlexRenderContext()`
 * resolves without manual DI setup (see `production-order-header-list-actions-cell.component.spec.ts`).
 */
@Component({
  imports: [FlexRenderDirective],
  template: `
    <ng-container *flexRender="cellContent; props: context()" />
  `,
})
class ActionsCellTestHost {
  readonly row = signal<IamTenant>(buildRow(null));
  readonly onRequestEdit = vi.fn();
  readonly onRequestDelete = vi.fn();

  readonly context = (): CellContext<IamTenant, unknown> =>
    ({ row: { original: this.row() } }) as CellContext<IamTenant, unknown>;

  readonly cellContent = (_context: CellContext<IamTenant, unknown>) =>
    flexRenderComponent(TenantListActionsCell, {
      inputs: {
        onRequestEdit: this.onRequestEdit,
        onRequestDelete: this.onRequestDelete,
      },
    });
}

describe('TenantListActionsCell — managed row shows View, not Edit/Delete (T-201)', () => {
  let fixture: ComponentFixture<ActionsCellTestHost>;

  function setup(managedBy: string | null) {
    TestBed.configureTestingModule({
      imports: [
        ActionsCellTestHost,
        TranslocoTestingModule.forRoot({
          langs: { en: {} },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
        }),
      ],
    });
    fixture = TestBed.createComponent(ActionsCellTestHost);
    fixture.componentInstance.row.set(buildRow(managedBy));
    fixture.detectChanges();
  }

  function openMenu() {
    const trigger: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    trigger.click();
    fixture.detectChanges();
  }

  function item(testId: string): HTMLElement | null {
    return document.querySelector(`[data-testid="${testId}"]`);
  }

  afterEach(() => {
    // the dropdown portals into a CDK overlay container appended to document.body
    document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove());
  });

  it('offers only View for a managed row, never Edit nor Delete', () => {
    setup('business-partner-portal');
    openMenu();

    expect(item('view-menu-item')).not.toBeNull();
    expect(item('edit-menu-item')).toBeNull();
    expect(item('delete-menu-item')).toBeNull();
  });

  it('clicking View invokes the same callback Edit would (onRequestEdit)', () => {
    setup('business-partner-portal');
    openMenu();

    item('view-menu-item')?.click();

    expect(fixture.componentInstance.onRequestEdit).toHaveBeenCalledWith(
      buildRow('business-partner-portal'),
    );
  });

  it('keeps Edit and Delete for an IAM-managed row (managedBy = null)', () => {
    setup(null);
    openMenu();

    expect(item('edit-menu-item')).not.toBeNull();
    expect(item('delete-menu-item')).not.toBeNull();
    expect(item('view-menu-item')).toBeNull();
  });

  it('always shows the menu trigger, managed or not', () => {
    setup('business-partner-portal');
    const trigger: HTMLButtonElement | null = fixture.nativeElement.querySelector('button');
    expect(trigger).not.toBeNull();
  });
});
