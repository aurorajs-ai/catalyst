import { ApplicationInitStatus, ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AccountSource } from '../account';
import { ScriptedAccountSource } from '../account/testing/scripted-account-source';
import { FIRST_RUN_CLEANUP } from '../authentication/authentication.tokens';
import { SessionStorage } from '../authentication/ports/session-storage';
import { SessionStore } from '../authentication/session-store';
import { InMemorySessionStorage } from '../authentication/testing/in-memory-session-storage';
import { provideLang } from '../lang';
import { landingGuard, processGuard } from './process-access.guards';
import { ProcessDescriptor } from './process-descriptor';
import { provideProcesses } from './provide-processes';

@Component({
  selector: 'app-stub',
  template: 'stub',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Stub {}

const process = (id: string, permissions: string[]): ProcessDescriptor => ({
  id,
  route: `/${id}`,
  titleKey: `processes.${id}`,
  icon: 'data:image/svg+xml;utf8,<svg/>',
  permissions,
});

const RESOLUTION = process('resolution', ['item.get', 'item.update']);
const INVENTORY = process('inventory', ['stock.get']);

describe('process access', () => {
  async function open(
    answers: ConstructorParameters<typeof ScriptedAccountSource>[0],
    url: string,
  ) {
    const storage = new InMemorySessionStorage();
    storage.entries.set('session', JSON.stringify({ accessToken: 'a', refreshToken: 'r' }));
    const source = new ScriptedAccountSource(answers);
    TestBed.configureTestingModule({
      providers: [
        ...provideLang(),
        { provide: SessionStorage, useValue: storage },
        { provide: FIRST_RUN_CLEANUP, useValue: { run: async () => undefined } },
        { provide: AccountSource, useValue: source },
        provideProcesses([RESOLUTION, INVENTORY]),
        provideRouter([
          { path: '', canActivate: [landingGuard], component: Stub, pathMatch: 'full' },
          { path: 'resolution', canActivate: [processGuard(RESOLUTION)], component: Stub },
          { path: 'inventory', canActivate: [processGuard(INVENTORY)], component: Stub },
        ]),
      ],
    });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    await TestBed.inject(SessionStore).hydrate();
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    return { router: TestBed.inject(Router), source };
  }

  describe('after sign-in (the landing route)', () => {
    it('opens the only process the account can use', async () => {
      const { router } = await open([['item.get', 'item.update']], '/');

      expect(router.url).toBe('/resolution');
    });

    it('stays on the landing page when the account can use several, so it shows the menu', async () => {
      const { router } = await open([['item.get', 'item.update', 'stock.get']], '/');

      expect(router.url).toBe('/');
    });

    it('stays on the landing page when the account can use none, so it explains it', async () => {
      const { router } = await open([['item.get']], '/');

      expect(router.url).toBe('/');
    });

    it('stays on the landing page, not on a process, when the permissions cannot be loaded', async () => {
      const { router } = await open(['network-error'], '/');

      expect(router.url).toBe('/');
    });
  });

  describe('a direct link', () => {
    it('opens a process whose permissions the account holds', async () => {
      const { router } = await open([['item.get', 'item.update']], '/resolution');

      expect(router.url).toBe('/resolution');
    });

    it('does not show a process whose permissions the account lacks', async () => {
      const { router } = await open([['stock.get']], '/resolution');

      expect(router.url).toBe('/inventory');
    });

    it('does not show a process when the account holds only some of its permissions', async () => {
      const { router } = await open([['item.get']], '/resolution');

      expect(router.url).toBe('/');
    });

    it('does not show a process before knowing the permissions, and sends the user to retry', async () => {
      const { router } = await open(['network-error'], '/resolution');

      expect(router.url).toBe('/');
    });
  });
});
