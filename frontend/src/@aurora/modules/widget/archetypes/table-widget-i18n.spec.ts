/**
 * Tests for the Table archetype i18n header resolution (task 2.1 RED / 2.2 GREEN).
 *
 * Requirement: `TableColumnDef.header` is a full i18n key.
 * The `table-widget` archetype MUST resolve it at render time and MUST
 * re-resolve on language change. A test that passes when headers are
 * rendered literally would be tautological — these tests fail on literal rendering.
 *
 * Coverage:
 *   A. Header key renders its translation, NOT the raw key string.
 *   B. Multiple columns each render their own translated header.
 *   C. A language change causes headers to re-render in the new language.
 *
 * Translation data is provided as a flat map that mirrors how TranslocoService
 * stores scope translations after `transloco.load('o-auth/en')` merges them:
 * key `access-token.RowId` becomes `o-auth.access-token.RowId` in the store.
 *
 * IMPORTANT: `availableLangs` MUST be set in `translocoConfig`.
 * Without it, TranslocoService treats 'en' as a scope (not a lang), prepends
 * it to every key, and all lookups fail — producing 'en.o-auth.…' as the
 * missing-key fallback. This is a Transloco testing gotcha.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';
import { of } from 'rxjs';
import type { WidgetDataSource } from '../widget-data-source';
import { TableWidgetComponent } from './table-widget.component';

// ── Translation fixtures (flat keys as stored internally by TranslocoService) ──

const EN_TRANSLATIONS = {
  'o-auth.access-token.RowId': 'Row ID',
  'o-auth.access-token.IsRevoked': 'Revoked',
  'o-auth.access-token.ExpiresAt': 'Expires At',
};

const ES_TRANSLATIONS = {
  'o-auth.access-token.RowId': 'ID de fila',
  'o-auth.access-token.IsRevoked': 'Revocado',
  'o-auth.access-token.ExpiresAt': 'Caduca el',
};

/** Shared Transloco testing setup. `availableLangs` prevents 'en' from being
 *  treated as a scope (which would prefix all keys with 'en.' and break lookups). */
const TRANSLOCO_TESTING = TranslocoTestingModule.forRoot({
  langs: { en: EN_TRANSLATIONS, es: ES_TRANSLATIONS },
  translocoConfig: {
    defaultLang: 'en',
    availableLangs: ['en', 'es'],
  },
});

// ── Data helpers ──────────────────────────────────────────────────────────────

const ROWS: Record<string, unknown>[] = [
  { rowId: 'abc123', isRevoked: false, expiresAt: '2025-01-01' },
];

const I18N_COLUMNS = [
  { key: 'rowId', header: 'o-auth.access-token.RowId' },
  { key: 'isRevoked', header: 'o-auth.access-token.IsRevoked' },
  { key: 'expiresAt', header: 'o-auth.access-token.ExpiresAt' },
];

// ── A. Header key renders translation, NOT the raw key ────────────────────────

describe('TableWidgetComponent — header i18n: key renders translated text', () => {
  it('renders the English translation of the header key, not the literal key string', () => {
    const source: WidgetDataSource<Record<string, unknown>[]> = {
      kind: 'observable',
      connect: () => of(ROWS),
    };

    TestBed.configureTestingModule({
      imports: [TableWidgetComponent, TRANSLOCO_TESTING],
    });

    const fixture = TestBed.createComponent(TableWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('source', source);
      fixture.componentRef.setInput('columns', I18N_COLUMNS);
    });
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    const headers = Array.from(el.querySelectorAll('th')).map((th) => th.textContent?.trim());

    // If headers are rendered literally, this would contain 'o-auth.access-token.RowId' → FAILS.
    expect(headers).toContain('Row ID');
    expect(headers).toContain('Revoked');
    expect(headers).toContain('Expires At');

    // The raw key string must NOT appear as a visible header.
    expect(headers).not.toContain('o-auth.access-token.RowId');
    expect(headers).not.toContain('o-auth.access-token.IsRevoked');
    expect(headers).not.toContain('o-auth.access-token.ExpiresAt');
  });
});

// ── B. Multiple columns each render their own translation ─────────────────────

describe('TableWidgetComponent — header i18n: all columns translated', () => {
  it('each column header key independently resolves to its translated text', () => {
    const source: WidgetDataSource<Record<string, unknown>[]> = {
      kind: 'observable',
      connect: () => of(ROWS),
    };

    TestBed.configureTestingModule({
      imports: [TableWidgetComponent, TRANSLOCO_TESTING],
    });

    const fixture = TestBed.createComponent(TableWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('source', source);
      fixture.componentRef.setInput('columns', I18N_COLUMNS);
    });
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    const headers = Array.from(el.querySelectorAll('th')).map((th) => th.textContent?.trim());

    expect(headers).toHaveLength(3);
    expect(headers[0]).toBe('Row ID');
    expect(headers[1]).toBe('Revoked');
    expect(headers[2]).toBe('Expires At');
  });
});

// ── C. Language change re-renders headers in the new language ─────────────────

describe('TableWidgetComponent — header i18n: language change re-renders headers', () => {
  // Restore 'en' after this suite so the active-lang singleton cannot leak into
  // other spec files that share a Vitest worker (FIX B — cross-file isolation).
  afterEach(() => {
    TestBed.inject(TranslocoService).setActiveLang('en');
  });

  it('re-renders headers in Spanish after switching language from English', () => {
    const source: WidgetDataSource<Record<string, unknown>[]> = {
      kind: 'observable',
      connect: () => of(ROWS),
    };

    TestBed.configureTestingModule({
      imports: [TableWidgetComponent, TRANSLOCO_TESTING],
    });

    const fixture = TestBed.createComponent(TableWidgetComponent);
    const transloco = TestBed.inject(TranslocoService);

    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('source', source);
      fixture.componentRef.setInput('columns', I18N_COLUMNS);
    });
    fixture.detectChanges();

    // Confirm English renders first
    const el: HTMLElement = fixture.nativeElement;
    let headers = Array.from(el.querySelectorAll('th')).map((th) => th.textContent?.trim());
    expect(headers[0]).toBe('Row ID');

    // Switch to Spanish — TranslocoService emits selectTranslation(), which bumps
    // _langTick, which Angular re-evaluates in the next CD cycle.
    transloco.setActiveLang('es');
    fixture.detectChanges();

    headers = Array.from(el.querySelectorAll('th')).map((th) => th.textContent?.trim());

    // If re-rendering on language change is NOT implemented, headers still show English → FAILS.
    expect(headers[0]).toBe('ID de fila');
    expect(headers[1]).toBe('Revocado');
    expect(headers[2]).toBe('Caduca el');
  });
});
