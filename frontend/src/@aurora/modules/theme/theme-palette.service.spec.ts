/**
 * TDD spec for ThemePaletteService.
 *
 * Tests cover:
 *  A. set(id) swaps the theme-* class on <body> and removes the others
 *  B. set(id) persists the choice to localStorage
 *  C. init resolves: localStorage → environment.appearance.theme → 'theme-neutral'
 *  D. invalid persisted id falls back to environment default / 'theme-neutral'
 *  E. palette registry comes from environment.appearance.palettes
 *  F. font loading — injects <link> for palettes with fontHref, idempotent, none for palettes without
 */

import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { environment } from 'environments/environment';
import { ThemePaletteService } from './theme-palette.service';

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Returns a list of theme-* classes on the current <body> element. */
function bodyThemeClasses(): string[] {
  return Array.from(document.body.classList).filter((cls) => cls.startsWith('theme-'));
}

// ─── Suite ───────────────────────────────────────────────────────────────────

describe('ThemePaletteService', () => {
  const KNOWN_PALETTE_IDS = (environment.appearance?.palettes ?? []).map((p) => p.id);

  beforeEach(() => {
    // Reset body classes before each test to prevent state leaking between tests.
    document.body.className = '';
    localStorage.clear();

    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    document.body.className = '';
    localStorage.clear();
  });

  // ─── A. set() swaps body class ───────────────────────────────────────────

  describe('set(id) — body class swap', () => {
    it('adds the given theme class to <body>', () => {
      const service = TestBed.inject(ThemePaletteService);
      service.set('theme-neutral');
      expect(document.body.classList.contains('theme-neutral')).toBe(true);
    });

    it('removes the previous theme class when switching', () => {
      const service = TestBed.inject(ThemePaletteService);
      service.set('theme-neutral');
      service.set('theme-amber-minimal');
      expect(document.body.classList.contains('theme-neutral')).toBe(false);
      expect(document.body.classList.contains('theme-amber-minimal')).toBe(true);
    });

    it('ensures only ONE theme-* class is present after set()', () => {
      const service = TestBed.inject(ThemePaletteService);
      // Pre-contaminate body with multiple theme classes.
      document.body.classList.add('theme-neutral', 'theme-amber-minimal');
      service.set('theme-neutral');
      expect(bodyThemeClasses()).toEqual(['theme-neutral']);
    });

    it('updates the palette signal to the new id', () => {
      const service = TestBed.inject(ThemePaletteService);
      service.set('theme-amber-minimal');
      expect(service.palette()).toBe('theme-amber-minimal');
    });
  });

  // ─── B. set() persists to localStorage ──────────────────────────────────

  describe('set(id) — localStorage persistence', () => {
    it('writes the palette id to localStorage', () => {
      const service = TestBed.inject(ThemePaletteService);
      service.set('theme-neutral');
      expect(localStorage.getItem('theme-palette')).toBe('theme-neutral');
    });

    it('overwrites the previous persisted value', () => {
      const service = TestBed.inject(ThemePaletteService);
      service.set('theme-neutral');
      service.set('theme-amber-minimal');
      expect(localStorage.getItem('theme-palette')).toBe('theme-amber-minimal');
    });
  });

  // ─── C. init resolution chain ───────────────────────────────────────────

  describe('init — resolution chain', () => {
    it('restores from localStorage when a valid id is persisted', () => {
      localStorage.setItem('theme-palette', 'theme-amber-minimal');
      const service = TestBed.inject(ThemePaletteService);
      expect(service.palette()).toBe('theme-amber-minimal');
      expect(document.body.classList.contains('theme-amber-minimal')).toBe(true);
    });

    it('uses environment.appearance.theme when localStorage is empty', () => {
      // Set the env default to a known palette DIFFERENT from the hard fallback
      // ('theme-neutral'), so this exercises the env-theme branch specifically and
      // would fail if that branch were removed.
      const appearance = environment.appearance!;
      const original = appearance.theme;
      appearance.theme = 'theme-amber-minimal';
      try {
        const service = TestBed.inject(ThemePaletteService);
        expect(service.palette()).toBe('theme-amber-minimal');
      } finally {
        appearance.theme = original;
      }
    });

    it('falls back to theme-neutral when the environment default is not a known palette', () => {
      // Arrange the actual condition: localStorage empty (beforeEach) AND an
      // environment default that is NOT in the registry. The resolver must then
      // return 'theme-neutral'. Without the fallback branch this test would fail.
      const appearance = environment.appearance!;
      const original = appearance.theme;
      appearance.theme = 'theme-not-a-real-palette';
      try {
        const service = TestBed.inject(ThemePaletteService);
        expect(service.palette()).toBe('theme-neutral');
        expect(document.body.classList.contains('theme-not-a-real-palette')).toBe(false);
      } finally {
        appearance.theme = original;
      }
    });
  });

  // ─── D. invalid persisted id falls back ─────────────────────────────────

  describe('invalid persisted id', () => {
    it('falls back when the persisted id is not in the registry', () => {
      localStorage.setItem('theme-palette', 'theme-does-not-exist');
      const service = TestBed.inject(ThemePaletteService);
      // Must not apply the invalid class; must resolve to a known palette.
      expect(bodyThemeClasses().every((cls) => KNOWN_PALETTE_IDS.includes(cls))).toBe(true);
      expect(KNOWN_PALETTE_IDS).toContain(service.palette());
    });

    it('does NOT set an unknown theme class on body', () => {
      localStorage.setItem('theme-palette', 'theme-invalid');
      TestBed.inject(ThemePaletteService);
      expect(document.body.classList.contains('theme-invalid')).toBe(false);
    });
  });

  // ─── E. Palette registry (from environment.appearance.palettes) ──────────

  describe('palette registry', () => {
    it('exposes the palettes from environment.appearance.palettes', () => {
      const service = TestBed.inject(ThemePaletteService);
      expect(service.palettes.map((p) => p.id)).toEqual(KNOWN_PALETTE_IDS);
    });

    it('contains theme-neutral and theme-amber-minimal', () => {
      expect(KNOWN_PALETTE_IDS).toContain('theme-neutral');
      expect(KNOWN_PALETTE_IDS).toContain('theme-amber-minimal');
    });

    it('every palette has a non-empty label', () => {
      for (const palette of environment.appearance?.palettes ?? []) {
        expect(palette.label.length).toBeGreaterThan(0);
      }
    });
  });

  // ─── F. Font loading via fontHref ────────────────────────────────────────

  describe('font loading — fontHref', () => {
    /** Remove all <link data-theme-font> elements injected by the service. */
    function cleanupFontLinks(): void {
      document.head.querySelectorAll('link[data-theme-font]').forEach((el) => el.remove());
    }

    beforeEach(() => cleanupFontLinks());
    afterEach(() => cleanupFontLinks());

    it('injects exactly one <link> into document.head when the active palette has fontHref', () => {
      // Ensure theme-amber-minimal has a fontHref in the test environment.
      const appearance = environment.appearance!;
      const originalPalettes = appearance.palettes;
      appearance.palettes = [
        { id: 'theme-neutral', label: 'Neutral' },
        { id: 'theme-font-test', label: 'Font Test', fontHref: 'https://example.com/font.css' },
      ];
      appearance.theme = 'theme-font-test';

      try {
        TestBed.inject(ThemePaletteService);
        const links = document.head.querySelectorAll('link[data-theme-font="theme-font-test"]');
        expect(links.length).toBe(1);
        expect((links[0] as HTMLLinkElement).href).toContain('https://example.com/font.css');
      } finally {
        appearance.palettes = originalPalettes;
        appearance.theme = 'theme-neutral';
      }
    });

    it('does NOT inject a duplicate <link> when applying the same palette twice', () => {
      const appearance = environment.appearance!;
      const originalPalettes = appearance.palettes;
      appearance.palettes = [
        { id: 'theme-neutral', label: 'Neutral' },
        { id: 'theme-font-test', label: 'Font Test', fontHref: 'https://example.com/font.css' },
      ];

      try {
        const service = TestBed.inject(ThemePaletteService);
        service.set('theme-font-test');
        service.set('theme-font-test');
        const links = document.head.querySelectorAll('link[data-theme-font="theme-font-test"]');
        expect(links.length).toBe(1);
      } finally {
        appearance.palettes = originalPalettes;
      }
    });

    it('injects no <link> when the palette does not have fontHref', () => {
      // theme-neutral has no fontHref — verify no link is injected.
      const appearance = environment.appearance!;
      const originalPalettes = appearance.palettes;
      appearance.palettes = [{ id: 'theme-neutral', label: 'Neutral' }];
      appearance.theme = 'theme-neutral';

      try {
        TestBed.inject(ThemePaletteService);
        const links = document.head.querySelectorAll('link[data-theme-font]');
        expect(links.length).toBe(0);
      } finally {
        appearance.palettes = originalPalettes;
        appearance.theme = 'theme-neutral';
      }
    });
  });
});
