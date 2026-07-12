/**
 * TDD spec for HubAppCardComponent.
 * Tests the PURE logic layer of the card: icon fallback, color fallback, name/description.
 * This spec tests the pure helpers extracted from the component logic.
 *
 * Section 2 tests the new star / favorite feature via TestBed:
 *   - Star reflects isFavorite input.
 *   - Star click emits favoriteToggle without triggering navigation.
 */
import { buildIconFallback, resolveAppIcon } from './hub-app-card.helpers';

describe('resolveAppIcon', () => {
  it('returns the icon URL when icon is provided', () => {
    const result = resolveAppIcon('https://example.com/logo.svg');
    expect(result).toBe('https://example.com/logo.svg');
  });

  it('returns null when icon is null — triggers fallback in template', () => {
    const result = resolveAppIcon(null);
    expect(result).toBeNull();
  });

  it('returns null when icon is undefined', () => {
    const result = resolveAppIcon(undefined);
    expect(result).toBeNull();
  });

  it('returns null for a whitespace-only string — falls back to the letter avatar', () => {
    // A whitespace-only icon is not a valid URL; the letter avatar must be shown.
    // This test FAILS if resolveAppIcon returns the string as-is (the old behavior).
    const result = resolveAppIcon('   ');
    expect(result).toBeNull();
  });
});

describe('buildIconFallback', () => {
  it('returns the first letter of the app name, uppercase', () => {
    const result = buildIconFallback('Facturación');
    expect(result).toBe('F');
  });

  it('returns empty string when name is empty', () => {
    const result = buildIconFallback('');
    expect(result).toBe('');
  });

  it('returns uppercase even when name starts lowercase', () => {
    const result = buildIconFallback('inventario');
    expect(result).toBe('I');
  });
});

// ── HubAppCardComponent — star / favorite feature ───────────────────────────

import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import type { HubApp } from '@src/src/app/aurora.types';
import { HubAppCardComponent } from './hub-app-card.component';

function makeApp(overrides: Partial<HubApp> = {}): HubApp {
  return {
    __typename: 'HubApp',
    id: 'app-1',
    rowId: 1,
    code: 'test',
    name: 'Test App',
    applicationId: 'app-id',
    description: 'Test description',
    url: 'https://test.example.com',
    icon: null,
    color: null,
    sort: 1,
    isActive: true,
    createdAt: null,
    updatedAt: null,
    deletedAt: null,
    ...overrides,
  };
}

describe('HubAppCardComponent — star / favorite feature', () => {
  let fixture: ComponentFixture<HubAppCardComponent>;
  let component: HubAppCardComponent;

  function setup(isFavorite = false) {
    TestBed.configureTestingModule({
      imports: [
        HubAppCardComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    });

    fixture = TestBed.createComponent(HubAppCardComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('app', makeApp());
    fixture.componentRef.setInput('isFavorite', isFavorite);
    fixture.detectChanges();
    return fixture;
  }

  it('renders a star button element in the card', () => {
    setup(false);
    const starBtn: HTMLElement | null = fixture.nativeElement.querySelector(
      '[data-testid="favorite-btn"]',
    );
    expect(starBtn).not.toBeNull();
  });

  it('star button has aria-pressed=false when isFavorite is false', () => {
    setup(false);
    const starBtn: HTMLElement = fixture.nativeElement.querySelector(
      '[data-testid="favorite-btn"]',
    );
    expect(starBtn.getAttribute('aria-pressed')).toBe('false');
  });

  it('star button has aria-pressed=true when isFavorite is true', () => {
    setup(true);
    const starBtn: HTMLElement = fixture.nativeElement.querySelector(
      '[data-testid="favorite-btn"]',
    );
    expect(starBtn.getAttribute('aria-pressed')).toBe('true');
  });

  it('emits favoriteToggle with the app when the star button is clicked', () => {
    setup(false);
    const emitted: HubApp[] = [];
    component.favoriteToggle.subscribe((app: HubApp) => emitted.push(app));

    const starBtn: HTMLElement = fixture.nativeElement.querySelector(
      '[data-testid="favorite-btn"]',
    );
    starBtn.click();

    expect(emitted).toHaveLength(1);
    expect(emitted[0].id).toBe('app-1');
  });

  it('star click does NOT trigger the card navigation link (stopPropagation)', () => {
    setup(false);
    let linkClicked = false;
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('a');
    link.addEventListener('click', () => {
      linkClicked = true;
    });

    const starBtn: HTMLElement = fixture.nativeElement.querySelector(
      '[data-testid="favorite-btn"]',
    );
    starBtn.click();

    // Because the star handler calls stopPropagation, the click must NOT bubble to the anchor.
    expect(linkClicked).toBe(false);
  });
});

// ── HubAppCardComponent — expanding top-strip drag handle ────────────────────

describe('HubAppCardComponent — drag-handle strip', () => {
  let fixture: ComponentFixture<HubAppCardComponent>;
  let component: HubAppCardComponent;

  function setup(grabbed = false) {
    TestBed.configureTestingModule({
      imports: [
        HubAppCardComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    });

    fixture = TestBed.createComponent(HubAppCardComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('app', makeApp());
    fixture.componentRef.setInput('grabbed', grabbed);
    fixture.detectChanges();
    return fixture;
  }

  function handle(): HTMLElement {
    return fixture.nativeElement.querySelector('[data-testid="drag-handle"]');
  }

  it('renders the strip with the gridstack handle class so pointer-drag starts from it', () => {
    setup();
    // The grid configures `draggable: { handle: '.au-widget-drag-handle' }` — FAILS if the
    // strip loses that class (drag would then fall back to nothing / whole-tile).
    expect(handle().classList.contains('au-widget-drag-handle')).toBe(true);
  });

  it('the handle is NOT a descendant of the open-link anchor (no nested-interactive AXE violation)', () => {
    setup();
    const anchor: HTMLAnchorElement = fixture.nativeElement.querySelector('a');
    // A role=button inside an <a> is a nested-interactive violation. The handle must be a SIBLING
    // of the anchor — FAILS (re-nesting regression) if the anchor contains the handle.
    expect(anchor.contains(handle())).toBe(false);
  });

  it('the strip is a keyboard-operable button (role=button, tabindex=0, aria-label)', () => {
    setup();
    const el = handle();
    expect(el.getAttribute('role')).toBe('button');
    expect(el.getAttribute('tabindex')).toBe('0');
    // aria-label includes the DragHandle i18n key text + the app name.
    expect(el.getAttribute('aria-label')).toBeTruthy();
    expect(el.getAttribute('aria-label')).toContain('Test App');
  });

  it('aria-pressed reflects the grabbed input (false → "false")', () => {
    setup(false);
    expect(handle().getAttribute('aria-pressed')).toBe('false');
  });

  it('aria-pressed reflects the grabbed input (true → "true")', () => {
    setup(true);
    // FAILS if `grabbed` is not wired to aria-pressed (screen readers would not announce grab).
    expect(handle().getAttribute('aria-pressed')).toBe('true');
  });

  it('emits dragHandleKeydown with the raw event on keydown', () => {
    setup();
    const emitted: KeyboardEvent[] = [];
    component.dragHandleKeydown.subscribe((e: KeyboardEvent) => emitted.push(e));

    const event = new KeyboardEvent('keydown', { key: 'Enter' });
    handle().dispatchEvent(event);

    expect(emitted).toHaveLength(1);
    expect(emitted[0].key).toBe('Enter');
  });

  it('uses app().color as the strip background when set', () => {
    TestBed.configureTestingModule({
      imports: [
        HubAppCardComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    });
    fixture = TestBed.createComponent(HubAppCardComponent);
    fixture.componentRef.setInput('app', makeApp({ color: '#ff8800' }));
    fixture.detectChanges();
    // Browser normalizes the hex to rgb in the inline style.
    expect(handle().style.backgroundColor).toBe('rgb(255, 136, 0)');
  });

  it('falls back to bg-primary when app().color is null', () => {
    setup();
    expect(handle().classList.contains('bg-primary')).toBe(true);
  });
});
