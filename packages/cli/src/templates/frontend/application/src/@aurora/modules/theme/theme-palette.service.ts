import { DOCUMENT, inject, Service, signal } from '@angular/core';
import { environment } from 'environments/environment';
import type { ThemePalette } from './theme-palette.type';

// ─── Constants ────────────────────────────────────────────────────────────────

const STORAGE_KEY = 'theme-palette';
const FALLBACK_PALETTE = 'theme-neutral';

// ─── Service ──────────────────────────────────────────────────────────────────

/**
 * Manages the active UI palette at runtime.
 *
 * Responsibilities:
 * - Exposes `palettes` (from `environment.appearance.palettes`).
 * - Holds the `palette` signal (active palette id).
 * - `set(id)` swaps the `theme-*` class on `<body>` and persists to localStorage.
 * - On construction, resolves the initial palette:
 *     localStorage → environment.appearance.theme → 'theme-neutral'.
 *
 * Lives in `@aurora/modules/theme`. Uses Angular 22's `@Service()` — the ergonomic alias for
 * `@Injectable({ providedIn: 'root' })`: a root singleton resolved via `inject()`.
 */
@Service()
export class ThemePaletteService {
  private readonly _document = inject(DOCUMENT);

  /** Ordered list of available palettes, sourced from `environment.appearance.palettes`. */
  readonly palettes: readonly ThemePalette[] = environment.appearance?.palettes ?? [];

  /** Active palette id. Updated on every `set()` call. */
  readonly palette = signal<string>(FALLBACK_PALETTE);

  constructor() {
    const resolved = this._resolveInitialPalette();
    this._applyPalette(resolved);
    this.palette.set(resolved);
  }

  /**
   * Switch to the given palette id.
   * Swaps the `theme-*` class on `<body>`, loads the palette font if needed,
   * updates the signal, and persists to localStorage.
   */
  set(id: string): void {
    this._applyPalette(id);
    this.palette.set(id);
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // Storage may be unavailable (private mode / disabled). The choice still
      // applies for this session; it just won't survive a reload.
    }
  }

  // ─── Private ───────────────────────────────────────────────────────────────

  /**
   * Determines the palette to apply on startup through the single resolution point:
   *   1. Persisted user choice from localStorage (validated against registry).
   *   2. Build-time default from `environment.appearance.theme` (validated).
   *   3. Hard fallback: `'theme-neutral'`.
   */
  private _resolveInitialPalette(): string {
    const knownIds = new Set(this.palettes.map((p) => p.id));

    let persisted: string | null = null;
    try {
      persisted = localStorage.getItem(STORAGE_KEY);
    } catch {
      // Storage unavailable at bootstrap — fall through to env/default chain
      // rather than crashing app startup.
    }
    if (persisted !== null && knownIds.has(persisted)) {
      return persisted;
    }

    const envTheme = environment.appearance?.theme;
    if (envTheme !== undefined && knownIds.has(envTheme)) {
      return envTheme;
    }

    return FALLBACK_PALETTE;
  }

  /**
   * Applies the palette: swaps the `theme-*` class on `<body>` and loads the
   * palette's font stylesheet (if any) exactly once.
   */
  private _applyPalette(id: string): void {
    this._applyClass(id);

    const palette = this.palettes.find((p) => p.id === id);
    if (palette?.fontHref !== undefined) {
      this._ensureFontLoaded(id, palette.fontHref);
    }
  }

  /**
   * Removes all existing `theme-*` classes from `<body>` and adds the new one.
   */
  private _applyClass(id: string): void {
    const body = this._document.body;
    const toRemove = Array.from(body.classList).filter((cls) => cls.startsWith('theme-'));
    body.classList.remove(...toRemove);
    body.classList.add(id);
  }

  /**
   * Injects a `<link rel="stylesheet">` for the given font href into `<head>` exactly once.
   * Guards against duplicate injection: if a link with the same href already exists, it
   * is skipped. Uses `id` as a data attribute to allow future lookups without scanning hrefs.
   */
  private _ensureFontLoaded(id: string, href: string): void {
    const head = this._document.head;
    const existingLink = head.querySelector(`link[data-theme-font="${id}"]`);
    if (existingLink !== null) {
      return;
    }

    const link = this._document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.setAttribute('data-theme-font', id);
    head.appendChild(link);
  }
}
