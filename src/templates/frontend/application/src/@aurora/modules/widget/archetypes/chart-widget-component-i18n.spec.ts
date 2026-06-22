/**
 * Component-level tests for ChartWidgetComponent i18n wiring (FIX 3).
 *
 * The existing chart-widget-i18n.spec.ts exercises the pure helpers
 * (`translateSeriesLabels`, `buildChartOptions`) in isolation. Those tests pass
 * even when the i18n branch is REMOVED from `echartsOptions` — the helpers are
 * tested, but the component's gate that CALLS them is not.
 *
 * These tests exercise the component's `echartsOptions` computed directly so
 * that removing or inverting the i18n gate in the component causes test failures.
 *
 * Strategy: assert against `fixture.componentInstance.echartsOptions()` rather
 * than DOM content. ECharts crashes in JSDOM when it tries to render a canvas
 * (`TypeError: Cannot read properties of null (reading 'clearRect')`); we
 * override the `<aurora-chart>` selector with a no-op stub component to prevent
 * that crash while still exercising the component's i18n gate fully.
 *
 * Coverage:
 *   A. When i18nLabels=true and a prefix are set, echartsOptions contains
 *      TRANSLATED xAxis labels (not raw enum codes).
 *   B. When i18nLabels=false (default), echartsOptions contains RAW names.
 *   C. After setActiveLang, echartsOptions re-resolves with the new language
 *      (verifies _langTick reactivity through the component, not just the helper).
 *
 * Mutation check (self-verifying, verified during authoring):
 *   Temporarily inverting the gate in echartsOptions() to always pass null prefix
 *   makes test A fail: xAxis.data contains raw codes instead of translated labels.
 *   Temporarily removing _subscribeToLangChanges() makes test C fail: echartsOptions
 *   keeps English after setActiveLang('es').
 */
import '@angular/compiler';
import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';
import { of } from 'rxjs';
import { afterEach } from 'vitest';
import { AuroraChart } from '../../../components/chart';
import type { WidgetDataSource } from '../widget-data-source';
import { ChartWidgetComponent, type ChartSeries } from './chart-widget.component';

// ── AuroraChart stub — prevents ECharts canvas crash in JSDOM ─────────────────

/** Minimal stand-in for `<aurora-chart>` that accepts the same `options` input
 *  but does nothing — avoids the ECharts canvas crash in JSDOM. */
@Component({ selector: 'aurora-chart', template: '' })
class AuroraChartStub {
  readonly options = input<unknown>(null);
}

// ── Translation fixtures ──────────────────────────────────────────────────────

const EN_TRANSLATIONS = {
  'o-auth.client.GrantType.AUTHORIZATION_CODE': 'Authorization Code',
  'o-auth.client.GrantType.CLIENT_CREDENTIALS': 'Client Credentials',
  'o-auth.client.GrantType.PASSWORD': 'Password',
};

const ES_TRANSLATIONS = {
  'o-auth.client.GrantType.AUTHORIZATION_CODE': 'Código de autorización',
  'o-auth.client.GrantType.CLIENT_CREDENTIALS': 'Credenciales de cliente',
  'o-auth.client.GrantType.PASSWORD': 'Contraseña',
};

const TRANSLOCO_TESTING = TranslocoTestingModule.forRoot({
  langs: { en: EN_TRANSLATIONS, es: ES_TRANSLATIONS },
  translocoConfig: {
    defaultLang: 'en',
    availableLangs: ['en', 'es'],
  },
});

// ── Data helpers ──────────────────────────────────────────────────────────────

const GRANT_TYPE_SERIES: ChartSeries[] = [
  {
    data: [
      { name: 'AUTHORIZATION_CODE', value: 129 },
      { name: 'CLIENT_CREDENTIALS', value: 5 },
      { name: 'PASSWORD', value: 1 },
    ],
  },
];

function makeSource(series: ChartSeries[]): WidgetDataSource<ChartSeries[]> {
  return { kind: 'observable', connect: () => of(series) };
}

// ── A. i18nLabels=true → echartsOptions contains translated xAxis labels ──────

describe('ChartWidgetComponent — echartsOptions i18n wiring: translated labels', () => {
  it('xAxis.data contains translated labels, NOT raw enum codes, when i18nLabels=true', () => {
    TestBed.configureTestingModule({
      imports: [ChartWidgetComponent, TRANSLOCO_TESTING],
    });
    TestBed.overrideComponent(ChartWidgetComponent, {
      remove: { imports: [AuroraChart] },
      add: { imports: [AuroraChartStub] },
    });

    const transloco = TestBed.inject(TranslocoService);
    // Seed translations synchronously so translate() works inside echartsOptions().
    transloco.setTranslation(EN_TRANSLATIONS, 'en');

    const fixture = TestBed.createComponent(ChartWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('chartType', 'bar');
      fixture.componentRef.setInput('source', makeSource(GRANT_TYPE_SERIES));
      fixture.componentRef.setInput('i18nLabels', true);
      fixture.componentRef.setInput('i18nLabelKeyPrefix', 'o-auth.client.GrantType.');
    });
    fixture.detectChanges();

    const opts = fixture.componentInstance.echartsOptions();

    // echartsOptions() must not be null — data arrived synchronously from `of(...)`.
    expect(opts).not.toBeNull();

    const xAxisData = (opts as { xAxis: { data: string[] } }).xAxis.data;

    // BITE: if the i18n branch in echartsOptions() is removed (prefix always null),
    // translateSeriesLabels is skipped and raw codes appear here → FAILS.
    expect(xAxisData).toContain('Authorization Code');
    expect(xAxisData).toContain('Client Credentials');
    expect(xAxisData).toContain('Password');

    // Raw enum codes must NOT appear when i18nLabels is on.
    expect(xAxisData).not.toContain('AUTHORIZATION_CODE');
    expect(xAxisData).not.toContain('CLIENT_CREDENTIALS');
    expect(xAxisData).not.toContain('PASSWORD');
  });
});

// ── B. i18nLabels=false (default) → echartsOptions contains raw names ─────────

describe('ChartWidgetComponent — echartsOptions i18n wiring: raw labels when off', () => {
  it('xAxis.data contains raw enum codes when i18nLabels is false', () => {
    TestBed.configureTestingModule({
      imports: [ChartWidgetComponent, TRANSLOCO_TESTING],
    });
    TestBed.overrideComponent(ChartWidgetComponent, {
      remove: { imports: [AuroraChart] },
      add: { imports: [AuroraChartStub] },
    });

    const transloco = TestBed.inject(TranslocoService);
    transloco.setTranslation(EN_TRANSLATIONS, 'en');

    const fixture = TestBed.createComponent(ChartWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('chartType', 'bar');
      fixture.componentRef.setInput('source', makeSource(GRANT_TYPE_SERIES));
      // i18nLabels defaults to false — no prefix input set
    });
    fixture.detectChanges();

    const opts = fixture.componentInstance.echartsOptions();
    expect(opts).not.toBeNull();

    const xAxisData = (opts as { xAxis: { data: string[] } }).xAxis.data;

    // BITE: if the i18n gate is inverted (always translates), translated labels
    // appear here instead of raw codes → FAILS.
    expect(xAxisData).toContain('AUTHORIZATION_CODE');
    expect(xAxisData).not.toContain('Authorization Code');
  });
});

// ── C. Language change → echartsOptions re-resolves via _langTick ─────────────

describe('ChartWidgetComponent — echartsOptions i18n wiring: re-resolves after lang change', () => {
  // Restore 'en' after this suite so the active-lang singleton cannot leak into
  // other spec files that share a Vitest worker (FIX B — cross-file isolation).
  afterEach(() => {
    TestBed.inject(TranslocoService).setActiveLang('en');
  });

  it('echartsOptions reflects new language translations after setActiveLang', () => {
    TestBed.configureTestingModule({
      imports: [ChartWidgetComponent, TRANSLOCO_TESTING],
    });
    TestBed.overrideComponent(ChartWidgetComponent, {
      remove: { imports: [AuroraChart] },
      add: { imports: [AuroraChartStub] },
    });

    const transloco = TestBed.inject(TranslocoService);
    transloco.setTranslation(EN_TRANSLATIONS, 'en');
    transloco.setTranslation(ES_TRANSLATIONS, 'es');

    const fixture = TestBed.createComponent(ChartWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('chartType', 'bar');
      fixture.componentRef.setInput('source', makeSource(GRANT_TYPE_SERIES));
      fixture.componentRef.setInput('i18nLabels', true);
      fixture.componentRef.setInput('i18nLabelKeyPrefix', 'o-auth.client.GrantType.');
    });
    fixture.detectChanges();

    // English first
    let opts = fixture.componentInstance.echartsOptions();
    let xAxisData = (opts as { xAxis: { data: string[] } }).xAxis.data;
    expect(xAxisData).toContain('Authorization Code');

    // Switch to Spanish — _langTick must increment so echartsOptions recomputes.
    transloco.setActiveLang('es');
    fixture.detectChanges();

    opts = fixture.componentInstance.echartsOptions();
    xAxisData = (opts as { xAxis: { data: string[] } }).xAxis.data;

    // BITE: if _langTick is never bumped (e.g. _subscribeToLangChanges is removed),
    // echartsOptions keeps the English result → FAILS.
    expect(xAxisData).toContain('Código de autorización');
    expect(xAxisData).toContain('Credenciales de cliente');
    expect(xAxisData).not.toContain('Authorization Code');
  });
});
