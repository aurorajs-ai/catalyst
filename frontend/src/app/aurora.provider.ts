import {
  inject,
  provideAppInitializer,
  type EnvironmentProviders,
  type Provider,
} from '@angular/core';
// File-level alias (HR-BARRELS-004 case 9 — a declared alias table entry, not a bare deep-path),
// NOT the folder's `custom-field-capture-form` barrel: this file is eager (loaded at bootstrap),
// and that barrel ALSO `export *`s the `CustomFieldCaptureForm` Angular component (and
// transitively its Spartan combobox/date-picker/calendar deps, ~150 KB) — esbuild cannot
// tree-shake a co-exported component out of a barrel (its `ɵcmp` definition is a non-pure call),
// so importing only the class NAME still pulled the whole component in. Measured.
import { CustomFieldCatalogService } from '@aurora/components/custom-field-capture-form/custom-field-catalog.service';
import {
  AUTH_GUARD,
  AuthenticationAuroraAdapterService,
  AuthenticationService,
  CurrentAccountService,
  provideAuthenticatedInitializer,
  provideAuthentication,
  sessionLoginGuard,
} from '@aurora/modules/authentication';
import { CommandPaletteNavigation } from '@aurora/modules/command-palette/command-palette-navigation';
import { provideApollo } from '@aurora/modules/graphql';
import { LangService } from '@aurora/modules/lang';
import { ManualService } from '@aurora/modules/manual';
import { provideValidationMessages } from '@aurora/pipes';
import { auroraPortProviders } from './aurora-port.providers';
import { auroraWidgetProviders } from './aurora-widget.providers';
import { CustomFieldCatalogToolsAdapter } from './domains/admin/apps/tools/custom-field-definition/data-access/custom-field-catalog.adapter';
import { SidebarCommandPaletteNavigation } from './domains/admin/layout/sidebar/sidebar-command-palette-navigation';

export const provideAurora = (): Array<Provider | EnvironmentProviders> => [
  provideAuthentication(),
  ...provideApollo(),
  { provide: AuthenticationService, useClass: AuthenticationAuroraAdapterService },
  // The command palette lists the screens of the sidebar tree, which `@aurora` cannot import (HR-PORTS-001).
  { provide: CommandPaletteNavigation, useClass: SidebarCommandPaletteNavigation },
  // The framework ports bound to an adapter (`CurrentAccountService`) live in `aurora-port.providers.ts`.
  ...auroraPortProviders,
  // complete-custom-fields-capability (D7): the scaffold this application was generated from
  // ships with NO binding for this port — the packager strips it (task 3.5), since a scaffold
  // has no `tools` bounded context to adapt against.
  { provide: CustomFieldCatalogService, useClass: CustomFieldCatalogToolsAdapter },
  // Register every BC's Aurora widgets into the widget multi-token with one spread. The per-BC
  // `provideWidget(...)` arrays are aggregated in `aurora-widget.providers.ts`, so adding a BC's
  // widgets never touches this composition root. Consumers read them via
  // `inject(AURORA_WIDGET, { optional: true })`.
  ...auroraWidgetProviders,
  // Load the current account once the session is established (sign-in or already-valid session on
  // load) — see provideAuthenticatedInitializer. The sidebar just reads the resulting signals.
  provideAuthenticatedInitializer(() => inject(CurrentAccountService).load()),
  // The in-app manual index (current language) loads once authenticated and reloads on language change.
  provideAuthenticatedInitializer(() => inject(ManualService).start()),
  // One login guard for both strategies: the own backend runs the authorization request.
  { provide: AUTH_GUARD, useValue: sessionLoginGuard },
  provideValidationMessages({
    uniqueEmail: { key: 'Validations.UniqueEmail' },
    uniqueUsername: { key: 'Validations.UniqueUsername' },
    matchOther: { key: 'Validations.MatchOther' },
    passwordRule: { key: 'Validations.PasswordRule' },
    absoluteHttpUrl: { key: 'Validations.AbsoluteHttpUrl' },
  }),
  // Non-blocking: kick off lang load at boot. The signal hydrates synchronously
  // from SessionService localStorage; this just refreshes/warms when stale.
  // If the request fails, the app still boots and uses the cached or empty state.
  provideAppInitializer(() => {
    inject(LangService)
      .load()
      .catch((err) => {
        console.error('[LangService] initial load failed, using cached/empty state', err);
      });
  }),
];
