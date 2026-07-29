/**
 * Tests for the Chart archetype opt-in i18n label translation (task 3.1 RED / 3.2 GREEN).
 *
 * Requirement: When `i18nLabels: true` and `i18nLabelKeyPrefix` are set, the chart
 * component translates each data-point name by composing `prefix + name` as the full
 * i18n key. When `i18nLabels` is absent or false, names pass through untranslated.
 * A missing translation falls back to the raw name.
 *
 * All tests exercise the exported pure helpers (`translateSeriesLabels`,
 * `buildChartOptions`) to avoid ECharts DOM operations in JSDOM.
 *
 * Coverage:
 *   A. i18nLabels: true + prefix → data-point name translated via composed key.
 *   B. Missing translation falls back to the raw data-point name.
 *   C. null prefix → original series reference returned unchanged.
 *   D. i18nLabels absent: buildChartOptions receives raw names, raw names appear in xAxis.
 *   E. Language change: translate() picks up the active language.
 *   F. Pie chart data-points are also translated.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';
import {
  buildChartOptions,
  translateSeriesLabels,
  type ChartSeries,
} from './chart-widget.component';

// ── Translation fixtures ──────────────────────────────────────────────────────

const EN_TRANSLATIONS = {
  'o-auth.client.GrantType.AUTHORIZATION_CODE': 'Authorization Code',
  'o-auth.client.GrantType.CLIENT_CREDENTIALS': 'Client Credentials',
  'o-auth.client.GrantType.PASSWORD': 'Password',
  'iam.account.Type.SERVICE': 'Service',
  'iam.account.Type.USER': 'User',
};

const ES_TRANSLATIONS = {
  'o-auth.client.GrantType.AUTHORIZATION_CODE': 'Código de autorización',
  'o-auth.client.GrantType.CLIENT_CREDENTIALS': 'Credenciales de cliente',
  'o-auth.client.GrantType.PASSWORD': 'Contraseña',
  'iam.account.Type.SERVICE': 'Servicio',
  'iam.account.Type.USER': 'Usuario',
};

const TRANSLOCO_TESTING = TranslocoTestingModule.forRoot({
  langs: { en: EN_TRANSLATIONS, es: ES_TRANSLATIONS },
  translocoConfig: {
    defaultLang: 'en',
    availableLangs: ['en', 'es'],
  },
});

// ── A. i18nLabels true → translated names via composed key ─────────────────────

describe('translateSeriesLabels — i18nLabels true: translates names via composed key', () => {
  it('translates each data-point name using prefix + name as the full i18n key', () => {
    TestBed.configureTestingModule({ imports: [TRANSLOCO_TESTING] });
    const transloco = TestBed.inject(TranslocoService);
    // Seed translations synchronously — TranslocoTestingModule loads via APP_INITIALIZER
    // (async); setTranslation populates the store directly for synchronous translate() calls.
    transloco.setTranslation(EN_TRANSLATIONS, 'en');

    const series: ChartSeries[] = [
      {
        data: [
          { name: 'AUTHORIZATION_CODE', value: 129 },
          { name: 'CLIENT_CREDENTIALS', value: 5 },
          { name: 'PASSWORD', value: 1 },
        ],
      },
    ];

    const result = translateSeriesLabels(series, 'o-auth.client.GrantType.', transloco);
    const names = (result[0].data as { name: string }[]).map((d) => d.name);

    // If i18n is not applied, names would remain as raw codes → FAILS.
    expect(names).toContain('Authorization Code');
    expect(names).toContain('Client Credentials');
    expect(names).toContain('Password');

    // Raw codes must NOT appear when a translation exists.
    expect(names).not.toContain('AUTHORIZATION_CODE');
    expect(names).not.toContain('CLIENT_CREDENTIALS');
    expect(names).not.toContain('PASSWORD');
  });
});

// ── B. Missing translation falls back to raw name ─────────────────────────────

describe('translateSeriesLabels — missing translation falls back to raw name', () => {
  it('preserves the raw name when the composed key has no translation', () => {
    TestBed.configureTestingModule({ imports: [TRANSLOCO_TESTING] });
    const transloco = TestBed.inject(TranslocoService);
    transloco.setTranslation(EN_TRANSLATIONS, 'en');

    const series: ChartSeries[] = [
      {
        data: [
          { name: 'AUTHORIZATION_CODE', value: 129 },
          { name: 'UNKNOWN', value: 3 }, // no translation for this key
        ],
      },
    ];

    const result = translateSeriesLabels(series, 'o-auth.client.GrantType.', transloco);
    const names = (result[0].data as { name: string }[]).map((d) => d.name);

    expect(names).toContain('Authorization Code'); // known → translated
    // Unknown key → fallback to raw name, NOT the missing-key string.
    expect(names).toContain('UNKNOWN');
    expect(names).not.toContain('o-auth.client.GrantType.UNKNOWN');
  });
});

// ── C. null prefix → original series reference unchanged ──────────────────────

describe('translateSeriesLabels — no prefix: returns series unchanged', () => {
  it('returns the original series reference when prefix is null', () => {
    TestBed.configureTestingModule({ imports: [TRANSLOCO_TESTING] });
    const transloco = TestBed.inject(TranslocoService);
    transloco.setTranslation(EN_TRANSLATIONS, 'en');

    const series: ChartSeries[] = [{ data: [{ name: 'AUTHORIZATION_CODE', value: 129 }] }];

    // null prefix signals "no translation" — the same series must be returned untouched.
    const result = translateSeriesLabels(series, null, transloco);
    expect(result).toBe(series); // identity check: no copy made
  });
});

// ── D. i18nLabels absent: buildChartOptions receives raw names ─────────────────
//
// Tests the pipeline end-to-end without mounting ChartWidgetComponent (avoids
// ECharts DOM operations in JSDOM). When i18nLabels is not set, translateSeriesLabels
// is called with prefix = null, so the series is passed through untouched, and
// buildChartOptions derives xAxis labels from the raw data-point names.

describe('buildChartOptions — i18nLabels absent: raw names reach xAxis', () => {
  it('raw enum codes appear as xAxis labels when translateSeriesLabels is skipped', () => {
    const series: ChartSeries[] = [
      {
        data: [
          { name: 'AUTHORIZATION_CODE', value: 129 },
          { name: 'PASSWORD', value: 1 },
        ],
      },
    ];

    // Simulate what the component does when i18nLabels is false:
    // translateSeriesLabels(series, null, transloco) returns the original series.
    const opts = buildChartOptions('bar', series, null, null);
    const xAxisData = (opts as { xAxis: { data: string[] } }).xAxis.data;

    // Raw codes must be preserved when i18nLabels is absent.
    expect(xAxisData).toContain('AUTHORIZATION_CODE');
    expect(xAxisData).toContain('PASSWORD');
    // Translated values must NOT appear.
    expect(xAxisData).not.toContain('Authorization Code');
  });
});

// ── E. Language change: translate() picks up the active language ───────────────

describe('translateSeriesLabels — language change: reflects new language', () => {
  // Restore 'en' after this suite so the active-lang singleton cannot leak into
  // other spec files that share a Vitest worker (FIX B — cross-file isolation).
  afterEach(() => {
    TestBed.inject(TranslocoService).setActiveLang('en');
  });

  it('translates names in Spanish after switching the active language', () => {
    TestBed.configureTestingModule({ imports: [TRANSLOCO_TESTING] });
    const transloco = TestBed.inject(TranslocoService);
    transloco.setTranslation(EN_TRANSLATIONS, 'en');
    transloco.setTranslation(ES_TRANSLATIONS, 'es');

    const series: ChartSeries[] = [{ data: [{ name: 'AUTHORIZATION_CODE', value: 129 }] }];

    // English first
    let result = translateSeriesLabels(series, 'o-auth.client.GrantType.', transloco);
    let names = (result[0].data as { name: string }[]).map((d) => d.name);
    expect(names[0]).toBe('Authorization Code');

    // Switch to Spanish and re-translate
    transloco.setActiveLang('es');
    result = translateSeriesLabels(series, 'o-auth.client.GrantType.', transloco);
    names = (result[0].data as { name: string }[]).map((d) => d.name);

    // If language switch is NOT reflected, names still read English → FAILS.
    expect(names[0]).toBe('Código de autorización');
  });
});

// ── F. Pie chart data-points are also translated ──────────────────────────────

describe('translateSeriesLabels — pie chart: translates pie slice names', () => {
  it('translates each named data-point in pie series data', () => {
    TestBed.configureTestingModule({ imports: [TRANSLOCO_TESTING] });
    const transloco = TestBed.inject(TranslocoService);
    transloco.setTranslation(EN_TRANSLATIONS, 'en');

    const series: ChartSeries[] = [
      {
        data: [
          { name: 'SERVICE', value: 5 },
          { name: 'USER', value: 3 },
        ],
      },
    ];

    const result = translateSeriesLabels(series, 'iam.account.Type.', transloco);
    const names = (result[0].data as { name: string }[]).map((d) => d.name);

    expect(names).toContain('Service');
    expect(names).toContain('User');
    expect(names).not.toContain('SERVICE');
    expect(names).not.toContain('USER');
  });
});
