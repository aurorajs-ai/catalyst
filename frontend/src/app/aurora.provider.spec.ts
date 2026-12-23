/** The bindings that `provideAurora()` makes. */
import '@angular/compiler';
import { vi } from 'vitest';

vi.mock('environments/environment', () => ({
  environment: {
    api: { rest: 'http://localhost:8080/api', graphql: 'http://localhost:8080/graphql' },
    authStrategy: 'local' as 'local' | 'authorization-code',
    lang: { base: 'es', fallback: 'es', langs: ['es', 'en'] },
    oAuth: { applicationCode: 'aurora' },
    production: false,
    debug: false,
  },
}));

import { AUTH_GUARD, sessionLoginGuard } from '@aurora';
import { CommandPaletteNavigation } from '@aurora/modules/command-palette';
import { SidebarCommandPaletteNavigation } from './domains/admin/layout/sidebar/sidebar-command-palette-navigation';

import { provideAurora } from './aurora.provider';

describe('provideAurora — login guard', () => {
  it('binds one login guard, whatever the authentication strategy is', () => {
    const bindings = provideAurora().filter(
      (provider) =>
        typeof provider === 'object' &&
        provider !== null &&
        'provide' in provider &&
        provider.provide === AUTH_GUARD,
    );

    expect(bindings).toEqual([{ provide: AUTH_GUARD, useValue: sessionLoginGuard }]);
  });
});

describe('provideAurora — command palette navigation port', () => {
  it('binds CommandPaletteNavigation to the sidebar adapter', () => {
    const binding = provideAurora().find(
      (provider) =>
        typeof provider === 'object' &&
        provider !== null &&
        'provide' in provider &&
        provider.provide === CommandPaletteNavigation,
    );

    expect(binding).toMatchObject({ useClass: SidebarCommandPaletteNavigation });
  });
});
