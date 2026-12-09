/**
 * T-201 owner-approved extension: a managed row must stay viewable — the detail was only
 * reachable through Edit, so hiding Edit made a managed account unreachable from the UI.
 */
import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CurrentAccountService, TokenStore } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type IamAccount } from '@src/src/app/aurora.types';
import {
  FlexRenderDirective,
  flexRenderComponent,
  type CellContext,
} from '@tanstack/angular-table';
import { AccountListActionsCell } from './account-list-actions-cell.component';

function buildRow(managedBy: string | null): IamAccount {
  return { id: 'account-1', email: 'someone@example.com', managedBy } as unknown as IamAccount;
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
  readonly row = signal<IamAccount>(buildRow(null));
  readonly onRequestEdit = vi.fn();
  readonly onRequestDelete = vi.fn();
  readonly onRequestImpersonate = vi.fn();

  readonly context = (): CellContext<IamAccount, unknown> =>
    ({ row: { original: this.row() } }) as CellContext<IamAccount, unknown>;

  readonly cellContent = (_context: CellContext<IamAccount, unknown>) =>
    flexRenderComponent(AccountListActionsCell, {
      inputs: {
        onRequestEdit: this.onRequestEdit,
        onRequestDelete: this.onRequestDelete,
        onRequestImpersonate: this.onRequestImpersonate,
      },
    });
}

describe('AccountListActionsCell — managed row shows View, not Edit/Delete (T-201)', () => {
  let fixture: ComponentFixture<ActionsCellTestHost>;

  function setup(managedBy: string | null, canImpersonate = false) {
    TestBed.configureTestingModule({
      imports: [
        ActionsCellTestHost,
        TranslocoTestingModule.forRoot({
          langs: { en: {} },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
        }),
      ],
      providers: [
        {
          provide: CurrentAccountService,
          useValue: {
            hasPermission: vi.fn().mockReturnValue(canImpersonate),
            email: () => 'admin@example.com',
          },
        },
        { provide: TokenStore, useValue: { isImpersonating: () => false } },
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

  it('Impersonate keeps its own independent gating on a managed row', () => {
    setup('business-partner-portal', true);
    openMenu();

    expect(item('view-menu-item')).not.toBeNull();
    expect(item('impersonate-menu-item')).not.toBeNull();
  });

  it('hides Impersonate on a managed row without the permission', () => {
    setup('business-partner-portal', false);
    openMenu();

    expect(item('view-menu-item')).not.toBeNull();
    expect(item('impersonate-menu-item')).toBeNull();
  });
});
