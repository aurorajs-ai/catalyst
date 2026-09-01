import { computed, inject, Injectable, signal } from '@angular/core';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { type IamAccount } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { catchError, of } from 'rxjs';
import { meAccountQuery } from '../data-access/account.graphql';

/**
 * IAM adapter for the `CurrentAccountService` port: loads the authenticated account via the IAM
 * `iamMeAccount` query and exposes it as display-ready signals. Wired in `aurora.provider.ts`.
 * Best-effort: a failed load leaves the signals blank so the shell renders a neutral placeholder.
 *
 * ## Permission surface
 *
 * On a resolved `iamMeAccount`, `dPermissions.all` (a `string[]` inside the `JSON` scalar) is read
 * into `permissions` and `permissionsLoaded` flips to `true`. On a failed query, `permissions`
 * stays empty but `permissionsLoaded` still flips `true` — best-effort, never stalls consumers.
 *
 * `dPermissions` is typed as `Scalars['JSON']['output']` (i.e. `any`). We narrow `dPermissions.all`
 * to `string[]` with a local type guard rather than a double cast, per HR-ACL-001.
 */
@Injectable()
export class CurrentAccountIamAdapter extends CurrentAccountService {
  private readonly apollo = inject(Apollo);
  private readonly account = signal<IamAccount | null>(null);
  private readonly permissionsSig = signal<readonly string[]>([]);
  private readonly permissionsLoadedSig = signal(false);

  readonly displayName = computed(() => {
    const account = this.account();
    if (!account) return '';
    const name = account.user?.name;
    if (name) return account.user?.surname ? `${name} ${account.user.surname}` : name;
    return account.username ?? '';
  });

  readonly email = computed(() => this.account()?.email ?? '');
  readonly permissions = this.permissionsSig.asReadonly();
  readonly permissionsLoaded = this.permissionsLoadedSig.asReadonly();

  hasPermission(permission: string): boolean {
    if (!this.permissionsLoadedSig()) return false;
    return this.permissionsSig().includes(permission);
  }

  load(): void {
    this.apollo
      .query<{ iamMeAccount: IamAccount }>({ query: meAccountQuery })
      .pipe(catchError(() => of(null)))
      .subscribe((result) => {
        const account = result?.data?.iamMeAccount ?? null;
        this.account.set(account);
        this.permissionsSig.set(extractPermissions(account?.dPermissions));
        this.permissionsLoadedSig.set(true);
      });
  }
}

/**
 * Narrows `dPermissions.all` from the GraphQL `JSON` scalar (`any`) to `string[]`.
 * Uses a runtime type guard (not a cast) per HR-ACL-001.
 *
 * `dPermissions` shape (from backend): `{ all: string[], roles: Record<string, string[]> }`.
 * We only need `all` — the flat list of all permissions the account holds.
 */
function extractPermissions(dPermissions: unknown): readonly string[] {
  if (dPermissions === null || dPermissions === undefined) return [];
  if (typeof dPermissions !== 'object') return [];

  const maybeAll = (dPermissions as Record<string, unknown>)['all'];
  if (!Array.isArray(maybeAll)) return [];

  return maybeAll.filter((item): item is string => typeof item === 'string');
}
