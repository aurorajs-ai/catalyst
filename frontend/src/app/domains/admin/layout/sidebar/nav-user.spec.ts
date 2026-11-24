/**
 * Specs for `NavUser` (capability `frontend-current-user-display`): the user menu in the sidebar
 * footer reads the session surface (`CurrentAccountService`) for the photo, the initials and the
 * "open profile" action, and never imports IAM code. The labels it owns are translated.
 */
import '@angular/compiler';
import { signal, type Provider } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router, type UrlTree } from '@angular/router';
import { avatarColorClass, CurrentAccountService } from '@aurora';
import { ManualService } from '@aurora/modules/manual';
import { TRANSLOCO_LOADER, TRANSLOCO_SCOPE, TranslocoTestingModule } from '@jsverse/transloco';
import { BrnAvatarImage } from '@spartan-ng/brain/avatar';
import { BrnTooltip } from '@spartan-ng/brain/tooltip';
import { HlmTooltip } from '@spartan-ng/helm/tooltip';
import { of, throwError } from 'rxjs';
import { NavUser } from './nav-user';

const PHOTO = 'data:image/webp;base64,UklGRg==';

function makeAccount(
  overrides: Partial<{ accountId: string | null; avatarSrc: string | null; initials: string }> = {},
) {
  return {
    accountId: signal(overrides.accountId === undefined ? 'acc-1' : overrides.accountId),
    avatarSrc: signal(overrides.avatarSrc === undefined ? null : overrides.avatarSrc),
    initials: signal(overrides.initials ?? 'AL'),
    openProfile: vi.fn(),
  };
}

const MANUAL_INDEX = [{ id: 'tools.key-value', title: 'Key Values', route: '/tools/key-value' }];

function render(
  account: ReturnType<typeof makeAccount>,
  extraProviders: Provider[] = [],
  manualIndex: typeof MANUAL_INDEX = [],
): ComponentFixture<NavUser> {
  TestBed.configureTestingModule({
    imports: [
      NavUser,
      TranslocoTestingModule.forRoot({
        langs: {
          es: {
            navigation: {
              Account: 'Cuenta',
              LogOut: 'Cerrar sesión',
              ProfileMenu: 'Menú del perfil',
              UserManual: 'Manual de usuario',
            },
          },
        },
        translocoConfig: { defaultLang: 'es', availableLangs: ['es'] },
      }),
    ],
    providers: [
      provideRouter([]),
      { provide: CurrentAccountService, useValue: account },
      { provide: ManualService, useValue: { index: signal(manualIndex) } },
      ...extraProviders,
    ],
  });
  const fixture = TestBed.createComponent(NavUser);
  fixture.componentRef.setInput('user', { name: 'Ana López', email: 'ana@example.com' });
  fixture.detectChanges();
  return fixture;
}

async function openMenu(fixture: ComponentFixture<NavUser>): Promise<HTMLElement> {
  const trigger = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
  trigger.click();
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return document.body;
}

/**
 * Spartan's avatar keeps its `<img>` hidden until the browser fires `load`, which jsdom never
 * does: this dispatches it by hand, so the image directive's own `(load)` listener runs.
 */
function loadAvatarImage(fixture: ComponentFixture<NavUser>): HTMLImageElement {
  const image = fixture.debugElement.query(By.directive(BrnAvatarImage))
    .nativeElement as HTMLImageElement;
  image.dispatchEvent(new Event('load'));
  fixture.detectChanges();
  return image;
}

function itemByTestId(root: HTMLElement, testId: string): HTMLElement {
  return root.querySelector(`[data-testid="${testId}"]`) as HTMLElement;
}

describe('NavUser', () => {
  afterEach(() => {
    document.body.querySelectorAll('.cdk-overlay-container').forEach((el) => el.replaceChildren());
  });

  describe('avatar', () => {
    it('shows the photo as the avatar image when the session has one', () => {
      const fixture = render(makeAccount({ avatarSrc: PHOTO }));

      const image = loadAvatarImage(fixture);
      expect(image.getAttribute('src')).toBe(PHOTO);
    });

    it('shows the initials on the colour class of the account id when there is no photo', () => {
      const fixture = render(makeAccount({ accountId: 'acc-1', initials: 'AL' }));

      expect(fixture.nativeElement.querySelector('img')).toBeNull();
      const fallback = fixture.nativeElement.querySelector('[hlmAvatarFallback]') as HTMLElement;
      expect(fallback.textContent?.trim()).toBe('AL');
      expect(fallback.classList.contains(avatarColorClass('acc-1'))).toBe(true);
      expect(fallback.classList.contains('text-white')).toBe(true);
    });

    it('goes back to the initials when the photo is removed', () => {
      const account = makeAccount({ avatarSrc: PHOTO, initials: 'AL' });
      const fixture = render(account);
      loadAvatarImage(fixture);

      account.avatarSrc.set(null);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('img')).toBeNull();
      const fallback = fixture.nativeElement.querySelector('[hlmAvatarFallback]') as HTMLElement;
      expect(fallback?.textContent?.trim()).toBe('AL');
    });

    it('gives each account its own colour, the same one every time', () => {
      const first = render(makeAccount({ accountId: 'acc-1' }));
      const firstClass = avatarColorClass('acc-1');
      expect(
        first.nativeElement.querySelector('[hlmAvatarFallback]').classList.contains(firstClass),
      ).toBe(true);
      TestBed.resetTestingModule();

      // An id that maps to another class: the fallback must follow the id, not a fixed colour.
      const otherId = ['acc-2', 'acc-3', 'acc-4', 'acc-5'].find(
        (id) => avatarColorClass(id) !== firstClass,
      ) as string;
      const second = render(makeAccount({ accountId: otherId }));
      const secondFallback = second.nativeElement.querySelector('[hlmAvatarFallback]');
      expect(secondFallback.classList.contains(avatarColorClass(otherId))).toBe(true);
      expect(secondFallback.classList.contains(firstClass)).toBe(false);
    });
  });

  describe('menu', () => {
    it('calls openProfile() when "Account" is selected', async () => {
      const account = makeAccount();
      const fixture = render(account);
      const root = await openMenu(fixture);

      itemByTestId(root, 'account').click();

      expect(account.openProfile).toHaveBeenCalledOnce();
    });

    it('offers only "Account" and "Log out" when the user may read no manual chapter', async () => {
      const fixture = render(makeAccount());
      const root = await openMenu(fixture);

      const items = [...root.querySelectorAll('[hlmDropdownMenuItem]')].map((item) =>
        item.getAttribute('data-testid'),
      );
      expect(items).toEqual(['account', 'log-out']);
    });

    it('offers "User manual" between "Account" and "Log out" when the user may read a chapter', async () => {
      const fixture = render(makeAccount(), [], MANUAL_INDEX);
      const root = await openMenu(fixture);

      const items = [...root.querySelectorAll('[hlmDropdownMenuItem]')].map((item) =>
        item.getAttribute('data-testid'),
      );
      expect(items).toEqual(['account', 'user-manual', 'log-out']);
      expect(itemByTestId(root, 'user-manual').textContent).toContain('Manual de usuario');
    });

    it('opens the manual when "User manual" is selected', async () => {
      const fixture = render(makeAccount(), [], MANUAL_INDEX);
      const router = TestBed.inject(Router);
      const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
      const root = await openMenu(fixture);

      itemByTestId(root, 'user-manual').click();

      expect(router.serializeUrl(navigate.mock.calls[0][0] as UrlTree)).toBe('/manual');
    });

    it('translates the "Account" and "Log out" labels', async () => {
      const fixture = render(makeAccount());
      const root = await openMenu(fixture);

      expect(itemByTestId(root, 'account').textContent).toContain('Cuenta');
      expect(itemByTestId(root, 'log-out').textContent).toContain('Cerrar sesión');
    });

    // The manual paths of the profile menu start with this tooltip, as the header controls do with
    // theirs. An aria-label would replace the visible name and break WCAG 2.5.3 (label in name).
    it('shows the tooltip "Profile menu" on the trigger and keeps its visible name first', () => {
      const fixture = render(makeAccount());
      const item = fixture.debugElement.query(By.directive(HlmTooltip));
      const trigger = item.nativeElement.querySelector('button') as HTMLButtonElement;

      expect(item.injector.get(BrnTooltip).brnTooltip()).toBe('Menú del perfil');
      expect(trigger.getAttribute('aria-label')).toBeNull();
      expect(trigger.textContent?.trim()).toMatch(/^AL\s+Ana López[\s\S]*Menú del perfil$/);
      expect(trigger.querySelector('span.sr-only')?.textContent?.trim()).toBe('Menú del perfil');
    });

    it('keeps the sign-out navigation', async () => {
      const fixture = render(makeAccount());
      const router = TestBed.inject(Router);
      const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
      const root = await openMenu(fixture);

      itemByTestId(root, 'log-out').click();

      expect(navigate).toHaveBeenCalledOnce();
      expect(router.serializeUrl(navigate.mock.calls[0][0] as UrlTree)).toBe('/sign-out');
    });

    // The app root declares a TRANSLOCO_SCOPE ('error', from the Apollo provider) that has no
    // translation file; a menu that inherited it would never render its content.
    it('renders its items when an ancestor declares a scope that cannot load', async () => {
      const fixture = render(makeAccount(), [
        { provide: TRANSLOCO_SCOPE, useValue: 'error', multi: true },
        {
          // Like the real HTTP loader: a file that does not exist fails instead of resolving empty.
          provide: TRANSLOCO_LOADER,
          useValue: {
            getTranslation: (path: string) => {
              if (path === 'es') return of({});
              if (path === 'navigation/es')
                return of({ Account: 'Cuenta', LogOut: 'Cerrar sesión' });
              return throwError(() => new Error(`404 ${path}`));
            },
          },
        },
      ]);
      const root = await openMenu(fixture);

      expect(itemByTestId(root, 'account').textContent).toContain('Cuenta');
    });
  });
});
