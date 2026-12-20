/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { Component, computed, inject, input } from '@angular/core';
import { CurrentAccountService, TokenStore } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideEye,
  lucideMoreHorizontal,
  lucidePencil,
  lucideTrash2,
  lucideUserX,
  lucideVenetianMask,
} from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { type IamAccount } from '@src/src/app/aurora.types';
import { injectFlexRenderContext, type CellContext } from '@tanstack/angular-table';
import { canShowImpersonateAction } from '../data-access/account.derive';

@Component({
  selector: 'au-account-list-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [
    provideIcons({
      lucideEye,
      lucideMoreHorizontal,
      lucidePencil,
      lucideTrash2,
      lucideUserX,
      lucideVenetianMask,
    }),
    provideTranslocoScope('iam'),
  ],
  template: `
    <ng-container *transloco="let t; scope: 'iam'">
      <div class="flex">
        <button
          class="h-6 w-6 p-0.5"
          [hlmDropdownMenuTrigger]="menu"
          align="start"
          hlmBtn
          variant="ghost"
        >
          <ng-icon name="lucideMoreHorizontal" />
          <span class="sr-only">{{ t('OpenMenu') }}</span>
        </button>
        <ng-template #menu>
          <hlm-dropdown-menu class="w-40">
            <!-- #region AI customizations — managed row opens read-only View instead of
            Edit/Delete (T-201): View reuses the SAME onRequestEdit callback, since it opens
            the identical route and the read-only lock is derived from the loaded record's
            managedBy, not from which action opened the detail. -->
            @if (isManaged()) {
              <button
                data-testid="view-menu-item"
                hlmDropdownMenuItem
                (click)="onView()"
              >
                <ng-icon
                  name="lucideEye"
                  class="mr-2"
                />
                {{ t('View') }}
              </button>
            } @else {
              <button
                data-testid="edit-menu-item"
                hlmDropdownMenuItem
                (click)="onEdit()"
              >
                <ng-icon
                  name="lucidePencil"
                  class="mr-2"
                />
                {{ t('Edit') }}
              </button>
            }
            <!-- #endregion -->
            @if (canImpersonate()) {
              <button
                data-testid="impersonate-menu-item"
                hlmDropdownMenuItem
                (click)="onImpersonate()"
              >
                <ng-icon
                  name="lucideVenetianMask"
                  class="mr-2"
                />
                {{ t('iam.account.Impersonate') }}
              </button>
            }
            @if (canDeleteUser()) {
              <button
                data-testid="delete-user-menu-item"
                class="text-destructive"
                hlmDropdownMenuItem
                (click)="onDeleteUser()"
              >
                <ng-icon
                  name="lucideUserX"
                  class="mr-2"
                />
                {{ t('iam.account.DeleteUser') }}
              </button>
            }
            @if (!isManaged()) {
              <button
                data-testid="delete-menu-item"
                class="text-destructive"
                hlmDropdownMenuItem
                (click)="onDelete()"
              >
                <ng-icon
                  name="lucideTrash2"
                  class="mr-2"
                />
                {{ t('Delete') }}
              </button>
            }
          </hlm-dropdown-menu>
        </ng-template>
      </div>
    </ng-container>
  `,
})
export class AccountListActionsCell {
  // injections
  private readonly context = injectFlexRenderContext<CellContext<IamAccount, unknown>>();
  private readonly currentAccount = inject(CurrentAccountService);
  private readonly tokenStore = inject(TokenStore);

  // inputs
  readonly onRequestEdit = input.required<(account: IamAccount) => void>();
  readonly onRequestDelete = input.required<(account: IamAccount) => void>();
  readonly onRequestImpersonate = input.required<(account: IamAccount) => void>();
  readonly onRequestDeleteUser = input.required<(account: IamAccount) => void>();

  // A non-null managedBy means another module owns this row (design D7): the menu offers
  // View instead of Edit/Delete — the detail is otherwise unreachable for a managed record.
  protected readonly isManaged = computed(() => this.context.row.original.managedBy != null);

  // Permission-gated, hidden while impersonating, hidden on the operator's own row (design D8).
  // Independent of `isManaged` — Impersonate keeps its own gating regardless of managed status.
  protected readonly canImpersonate = computed(() =>
    canShowImpersonateAction(this.context.row.original.email, {
      hasImpersonatePermission: this.currentAccount.hasPermission('oAuth.credential.impersonalize'),
      isImpersonating: this.tokenStore.isImpersonating(),
      currentEmail: this.currentAccount.email(),
    }),
  );

  // The backend refuses a managed account's user (BR-IAM-ACCOUNT-014) and a caller without the
  // permission; the menu only offers the action when it can succeed.
  protected readonly canDeleteUser = computed(
    () =>
      !this.isManaged() &&
      this.context.row.original.user != null &&
      this.currentAccount.hasPermission('iam.user.delete'),
  );

  onEdit() {
    this.onRequestEdit()(this.context.row.original);
  }

  // View opens the SAME account detail route Edit would; the route derives its own
  // read-only lock from the loaded record's managedBy (T-201).
  onView() {
    this.onRequestEdit()(this.context.row.original);
  }

  onDelete() {
    this.onRequestDelete()(this.context.row.original);
  }

  onDeleteUser() {
    this.onRequestDeleteUser()(this.context.row.original);
  }

  onImpersonate() {
    this.onRequestImpersonate()(this.context.row.original);
  }
}
