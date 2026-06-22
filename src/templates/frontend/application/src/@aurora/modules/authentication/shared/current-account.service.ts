import type { Signal } from '@angular/core';

/**
 * Port: surfaces the current authenticated account for the shell (sidebar user menu).
 *
 * The concrete adapter is IAM-coupled — it runs the `iamMeAccount` query, which belongs to the
 * IAM bounded context — and therefore lives in APP code, wired via DI in `aurora.provider.ts`.
 * The framework owns only this contract, so shell consumers depend on the abstraction rather than
 * on IAM data-access, keeping `@aurora` free of an `@aurora → app` dependency. Mirrors the
 * `AuthenticationService` port + adapter pattern.
 *
 * ## Permission surface (extended for permission-gated navigation)
 *
 * `permissions`, `permissionsLoaded`, and `hasPermission()` are the framework's authorization
 * surface. They mirror the backend `dPermissions.all` convention but remain IAM-free in `@aurora`:
 * only the population of these signals (reading `iamMeAccount.dPermissions`) is IAM-coupled and
 * lives in the app-side adapter.
 *
 * ### Usage example (sidebar filtering)
 * ```typescript
 * const visible = computed(() => {
 *   if (!account.permissionsLoaded()) return []; // wait out the async window
 *   return items.filter(item => !item.permission || account.hasPermission(item.permission));
 * });
 * ```
 *
 * ### Usage example (permission guard)
 * ```typescript
 * if (!account.permissionsLoaded()) await firstValueFrom(toObservable(account.permissionsLoaded).pipe(filter(Boolean)));
 * return account.hasPermission('hub.launchpad.access') ? true : router.parseUrl('/');
 * ```
 */
export abstract class CurrentAccountService {
  /** Display name (name + surname, or username), blank until `load()` resolves. */
  abstract readonly displayName: Signal<string>;
  /** Account email, blank until `load()` resolves. */
  abstract readonly email: Signal<string>;
  /**
   * Flattened permission strings the session holds (mirrors backend `dPermissions.all`).
   * Empty array until `load()` resolves. `readonly` to prevent consumer mutation of the
   * session permission set.
   */
  abstract readonly permissions: Signal<readonly string[]>;
  /**
   * True once `load()` has settled (success OR best-effort failure). Lets consumers — the
   * sidebar and the permission guard — wait out the async post-login window before acting on
   * the permission set. Without this flag, an empty `permissions()` is ambiguous: it could
   * mean "not yet loaded" or "genuinely no permissions".
   */
  abstract readonly permissionsLoaded: Signal<boolean>;
  /**
   * Pure derivation over `permissions()`. Returns `false` while not loaded or when the
   * permission is absent. Callers wrap calls in their own `computed()` for reactivity.
   *
   * @param permission - The permission key to check (e.g. `'hub.launchpad.access'`).
   * @returns `true` only when `permissionsLoaded()` is `true` AND `permissions()` contains
   *          the requested key.
   */
  abstract hasPermission(permission: string): boolean;
  /** Best-effort load of the current account; failures leave the signals blank. */
  abstract load(): void;
}
