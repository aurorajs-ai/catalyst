import { DOCUMENT, inject, Service, signal } from '@angular/core';
import { environment } from '../environments/environment';

// ─── Registry ─────────────────────────────────────────────────────────────────

/** Descriptor for a single UI palette. */
export interface ThemePalette {
  /** CSS class id applied to `<body>` (e.g. `'theme-neutral'`). */
  id: string;
  /** Human-readable label shown in the palette selector UI. */
  label: string;
}

/**
 * Ordered list of available palettes.
 * Adding a palette = paste a scoped CSS block in styles.css + one entry here.
 */
export const THEME_PALETTES: readonly ThemePalette[] = [
  { id: 'theme-neutral', label: 'Neutral' },
  { id: 'theme-amber-minimal', label: 'Amber' },
] as const;

// ─── Constants ────────────────────────────────────────────────────────────────

const STORAGE_KEY = 'theme-palette';
const FALLBACK_PALETTE = 'theme-neutral';

// ─── Service ──────────────────────────────────────────────────────────────────

/**
 * Manages the active UI palette at runtime.
 *
 * Responsibilities:
 * - Holds the `palette` signal (active palette id).
 * - `set(id)` swaps the `theme-*` class on `<body>` and persists to localStorage.
 * - On construction, resolves the initial palette:
 *     localStorage → environment.appearance.theme → 'theme-neutral'.
 *
 * Lives in `@app`. Uses Angular 22's `@Service()` — the ergonomic alias for
 * `@Injectable({ providedIn: 'root' })`: a root singleton resolved via `inject()`.
 * Does NOT import from `@aurora` (the chart wrapper uses a MutationObserver).
 */
@Service()
export class ThemePaletteService {
  private readonly _document = inject(DOCUMENT);

  /** Active palette id. Updated on every `set()` call. */
  readonly palette = signal<string>(FALLBACK_PALETTE);

  constructor() {
    const resolved = this._resolveInitialPalette();
    this._applyClass(resolved);
    this.palette.set(resolved);
  }

  /**
   * Switch to the given palette id.
   * Swaps the `theme-*` class on `<body>`, updates the signal, and persists.
   */
  set(id: string): void {
    this._applyClass(id);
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
    const knownIds = new Set(THEME_PALETTES.map((p) => p.id));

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
   * Removes all existing `theme-*` classes from `<body>` and adds the new one.
   */
  private _applyClass(id: string): void {
    const body = this._document.body;
    const toRemove = Array.from(body.classList).filter((cls) => cls.startsWith('theme-'));
    body.classList.remove(...toRemove);
    body.classList.add(id);
  }
}
