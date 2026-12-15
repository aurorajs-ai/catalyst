import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { PermissionSource } from '@aurora/modules/account';
import { AuthenticationService } from '@aurora/modules/authentication';
import { provideLang } from '@aurora/modules/lang';
import { ProcessDescriptor, provideProcesses } from '@aurora/modules/processes';
import { provideIonicAngular } from '@ionic/angular';
import { constructOutline, cubeOutline } from 'ionicons/icons';
import { ScriptedPermissionSource } from '../../@aurora/modules/account/testing/scripted-permission-source';
import { FIRST_RUN_CLEANUP } from '../../@aurora/modules/authentication/authentication.tokens';
import { SessionStorage } from '../../@aurora/modules/authentication/ports/session-storage';
import { SessionStore } from '../../@aurora/modules/authentication/session-store';
import { InMemorySessionStorage } from '../../@aurora/modules/authentication/testing/in-memory-session-storage';
import { Launcher } from './launcher';

const RESOLUTION: ProcessDescriptor = {
  id: 'resolution',
  route: '/resolution',
  titleKey: 'fixture.itemResolution.Title',
  icon: constructOutline,
  permissions: ['item.get'],
};
const INVENTORY: ProcessDescriptor = {
  id: 'inventory',
  route: '/inventory',
  titleKey: 'fixture.itemResolution.Title',
  icon: cubeOutline,
  permissions: ['stock.get'],
};

describe('Launcher', () => {
  const signOut = vi.fn(async () => undefined);

  async function render(answers: ConstructorParameters<typeof ScriptedPermissionSource>[0]) {
    const storage = new InMemorySessionStorage();
    storage.entries.set('session', JSON.stringify({ accessToken: 'a', refreshToken: 'r' }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideIonicAngular({ mode: 'md' }),
        ...provideLang(),
        provideProcesses([RESOLUTION, INVENTORY]),
        { provide: SessionStorage, useValue: storage },
        { provide: FIRST_RUN_CLEANUP, useValue: { run: async () => undefined } },
        { provide: PermissionSource, useValue: new ScriptedPermissionSource(answers) },
        { provide: AuthenticationService, useValue: { signOut } },
      ],
    });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    await TestBed.inject(SessionStore).hydrate();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(Launcher);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const settle = async (): Promise<void> => {
      await fixture.whenStable();
      fixture.detectChanges();
    };
    return { host, navigate, settle, storage };
  }

  const text = (host: HTMLElement, testId: string) =>
    host.querySelector(`[data-testid="${testId}"]`)?.textContent?.trim();

  beforeEach(() => signOut.mockClear());

  it('explains that there is nothing to do, and offers to sign out', async () => {
    const { host } = await render([['unrelated.permission']]);

    expect(host.querySelector('[data-testid="no-process"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="process-menu"]')).toBeNull();

    (host.querySelector('[data-testid="sign-out"]') as HTMLElement).click();
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('shows a menu with only the processes the account can use', async () => {
    const { host } = await render([['stock.get']]);

    const entries = [...host.querySelectorAll('[data-testid="process-entry"]')];
    expect(entries.map((entry) => entry.getAttribute('data-process'))).toEqual(['inventory']);
  });

  it('opens the route of the process the user chooses', async () => {
    const { host, navigate } = await render([['item.get', 'stock.get']]);

    (host.querySelector('[data-process="inventory"]') as HTMLElement).click();

    expect(navigate).toHaveBeenCalledWith('/inventory');
  });

  it('asks for a retry, not the "no process" page, when the permissions cannot be loaded', async () => {
    const { host } = await render(['network-error']);

    expect(host.querySelector('[data-testid="permissions-unavailable"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="no-process"]')).toBeNull();
    expect(host.querySelector('[data-testid="retry"]')).not.toBeNull();
  });

  it('keeps the session when the permissions cannot be loaded', async () => {
    const { host, storage } = await render(['network-error']);

    expect(host.querySelector('[data-testid="permissions-unavailable"]')).not.toBeNull();
    expect(storage.entries.has('session')).toBe(true);
    expect(signOut).not.toHaveBeenCalled();
  });

  it('shows the menu when the retry succeeds', async () => {
    const { host, settle } = await render(['network-error', ['item.get', 'stock.get']]);

    (host.querySelector('[data-testid="retry"]') as HTMLElement).click();
    await settle();

    expect(host.querySelector('[data-testid="permissions-unavailable"]')).toBeNull();
    expect(host.querySelectorAll('[data-testid="process-entry"]')).toHaveLength(2);
  });

  it('opens the process directly when the retry shows that there is only one', async () => {
    const { host, navigate, settle } = await render(['network-error', ['item.get']]);

    (host.querySelector('[data-testid="retry"]') as HTMLElement).click();
    await settle();

    expect(navigate).toHaveBeenCalledWith('/resolution', { replaceUrl: true });
  });

  it('shows the retry again when the retry fails too', async () => {
    const { host, settle } = await render(['network-error', 'network-error']);

    (host.querySelector('[data-testid="retry"]') as HTMLElement).click();
    await settle();

    expect(host.querySelector('[data-testid="permissions-unavailable"]')).not.toBeNull();
  });

  it('can sign out while the permissions are unavailable', async () => {
    const { host } = await render(['network-error']);

    (host.querySelector('[data-testid="sign-out"]') as HTMLElement).click();

    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('shows the translated title of each process', async () => {
    const { host } = await render([['stock.get']]);

    expect(text(host, 'process-entry')).toBe('Resolve items');
  });
});
