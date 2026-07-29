/**
 * Tests for `JobDataDialogComponent`.
 *
 * The template is NOT rendered (no `detectChanges`) to avoid triggering the
 * lazy Transloco scope loader. Only the component's observable state — signals
 * and the `seed()` method — is exercised directly.
 *
 * Non-trivial behaviors verified:
 *   1. In 'duplicate' mode, isValid() requires a non-empty name AND valid JSON
 *      for both data and opts fields.
 *   2. In 'edit' mode, isValid() requires only valid data JSON (name and opts
 *      are not validated).
 *   3. seed() populates nameValue, dataJson, and optsJson from the given job.
 *   4. onSave() emits a JobDialogResult with the correct mode, name, and parsed data.
 *
 * Every assertion is non-tautological: each would FAIL if the corresponding
 * branch in job-data-dialog.component.ts were removed or inverted.
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import type { JobDialogResult } from './job-data-dialog.component';
import { JobDataDialogComponent } from './job-data-dialog.component';

// ── Fixture helper ────────────────────────────────────────────────────────────

function makeFixture(): ComponentFixture<JobDataDialogComponent> {
  TestBed.configureTestingModule({
    imports: [
      JobDataDialogComponent,
      TranslocoTestingModule.forRoot({
        langs: { en: {}, es: {} },
        translocoConfig: { defaultLang: 'en' },
      }),
    ],
  });
  return TestBed.createComponent(JobDataDialogComponent);
}

// ── Helpers: access protected signals via cast ────────────────────────────────

type DialogInternals = {
  nameValue: { set(v: string): void; (): string };
  dataJson: { set(v: string): void; (): string };
  optsJson: { set(v: string): void; (): string };
  dataError: { set(v: string): void; (): string };
  optsError: { set(v: string): void; (): string };
  isValid: { (): boolean };
  onSave(): void;
};

function internals(c: JobDataDialogComponent): DialogInternals {
  return c as unknown as DialogInternals;
}

// ── 1. isValid() in 'duplicate' mode ─────────────────────────────────────────

describe('JobDataDialogComponent — isValid() in duplicate mode', () => {
  let fixture: ComponentFixture<JobDataDialogComponent>;
  let component: JobDataDialogComponent;

  beforeEach(() => {
    fixture = makeFixture();
    component = fixture.componentInstance;
    fixture.componentRef.setInput('mode', 'duplicate');
  });

  it('is invalid when name is empty (default state)', () => {
    // Non-tautological: if the name-empty guard were absent, isValid() could be true → FAILS.
    expect(internals(component).isValid()).toBe(false);
  });

  it('is invalid when name has only whitespace', () => {
    const ci = internals(component);
    ci.nameValue.set('   ');
    ci.dataJson.set('{}');
    ci.optsJson.set('{}');
    expect(ci.isValid()).toBe(false);
  });

  it('is valid when name is non-empty AND both data and opts are valid JSON', () => {
    const ci = internals(component);
    ci.nameValue.set('send-email');
    ci.dataJson.set('{"to":"test@example.com"}');
    ci.optsJson.set('{"attempts":3}');
    // Non-tautological: if the guard required ALL fields to be empty, this would be false → FAILS.
    expect(ci.isValid()).toBe(true);
  });

  it('is invalid when data JSON is malformed', () => {
    const ci = internals(component);
    ci.nameValue.set('send-email');
    ci.dataJson.set('{broken json');
    ci.optsJson.set('{}');
    // Non-tautological: if JSON validation were skipped, this would be true → FAILS.
    expect(ci.isValid()).toBe(false);
  });

  it('is invalid when opts JSON is malformed', () => {
    const ci = internals(component);
    ci.nameValue.set('send-email');
    ci.dataJson.set('{}');
    ci.optsJson.set('{broken opts');
    expect(ci.isValid()).toBe(false);
  });
});

// ── 2. isValid() in 'edit' mode ───────────────────────────────────────────────

describe('JobDataDialogComponent — isValid() in edit mode', () => {
  let fixture: ComponentFixture<JobDataDialogComponent>;
  let component: JobDataDialogComponent;

  beforeEach(() => {
    fixture = makeFixture();
    component = fixture.componentInstance;
    fixture.componentRef.setInput('mode', 'edit');
  });

  it('is valid when data is valid JSON, regardless of name being empty', () => {
    const ci = internals(component);
    // nameValue starts empty — in 'edit' mode this must NOT block validity.
    ci.dataJson.set('{"status":"active"}');
    // Non-tautological: if 'edit' mode still required a name, this would be false → FAILS.
    expect(ci.isValid()).toBe(true);
  });

  it('is invalid when data JSON is malformed in edit mode', () => {
    const ci = internals(component);
    ci.dataJson.set('not valid json at all');
    expect(ci.isValid()).toBe(false);
  });

  it('opts validation is skipped in edit mode (malformed opts does NOT block validity)', () => {
    const ci = internals(component);
    ci.dataJson.set('{}');
    ci.optsJson.set('{broken'); // malformed, but irrelevant in 'edit' mode
    // Non-tautological: if opts were validated in edit mode too, this would be false → FAILS.
    expect(ci.isValid()).toBe(true);
  });
});

// ── 3. seed() populates form signals ─────────────────────────────────────────

describe('JobDataDialogComponent — seed()', () => {
  it('sets nameValue from job.name', () => {
    const fixture = makeFixture();
    const component = fixture.componentInstance;

    component.seed({
      name: 'process-invoice',
      timestamp: 0,
      attemptsMade: 0,
      failedReason: '',
      stacktrace: [],
      data: { invoiceId: 42 },
    });

    expect(internals(component).nameValue()).toBe('process-invoice');
  });

  it('serializes job.data to dataJson as formatted JSON', () => {
    const fixture = makeFixture();
    const component = fixture.componentInstance;
    const data = { invoiceId: 42, amount: 99.9 };

    component.seed({
      name: 'process-invoice',
      timestamp: 0,
      attemptsMade: 0,
      failedReason: '',
      stacktrace: [],
      data,
    });

    // Non-tautological: if seed() left dataJson as '{}', this would FAIL.
    expect(internals(component).dataJson()).toBe(JSON.stringify(data, null, 2));
  });

  it('serializes job.opts to optsJson as formatted JSON', () => {
    const fixture = makeFixture();
    const component = fixture.componentInstance;
    const opts = { attempts: 3, delay: 1000 };

    component.seed({
      name: 'task',
      timestamp: 0,
      attemptsMade: 0,
      failedReason: '',
      stacktrace: [],
      opts,
    });

    expect(internals(component).optsJson()).toBe(JSON.stringify(opts, null, 2));
  });

  it('defaults dataJson to "{}" when job.data is undefined', () => {
    const fixture = makeFixture();
    const component = fixture.componentInstance;

    component.seed({
      name: 'task',
      timestamp: 0,
      attemptsMade: 0,
      failedReason: '',
      stacktrace: [],
    });

    expect(internals(component).dataJson()).toBe(JSON.stringify({}, null, 2));
  });

  it('clears previous parse errors on seed', () => {
    const fixture = makeFixture();
    const component = fixture.componentInstance;
    const ci = internals(component);

    // Manually set an error state.
    ci.dataError.set('Unexpected token');

    component.seed({
      name: 'task',
      timestamp: 0,
      attemptsMade: 0,
      failedReason: '',
      stacktrace: [],
    });

    // Non-tautological: if seed() did not call dataError.set(''), the error would persist → FAILS.
    expect(ci.dataError()).toBe('');
  });
});

// ── 4a. re-seed on re-open of the SAME job (behavioral fix) ──────────────────

describe('JobDataDialogComponent — re-seed on re-open of same job reference', () => {
  it('shows canonical values (not previously typed values) when the same job is re-opened', () => {
    /**
     * Bug: the [job] effect only fires on reference change. If the parent re-opens
     * the dialog with the same object reference, the effect is a no-op and the user's
     * previous edits bleed into the new open.
     *
     * Fix: seed must fire on the open false→true transition, not solely on [job] change.
     *
     * Non-tautological: before the fix, the form would still show 'hacked-name'
     * because the effect did not re-run on the second open → FAILS.
     */
    const fixture = makeFixture();
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('mode', 'duplicate');

    const job = {
      name: 'original-job',
      timestamp: 0,
      attemptsMade: 0,
      failedReason: '',
      stacktrace: [],
      data: { key: 'value' },
    };

    // First open: set the job and open the dialog.
    fixture.componentRef.setInput('job', job);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    // User edits the name field.
    internals(component).nameValue.set('hacked-name');
    expect(internals(component).nameValue()).toBe('hacked-name');

    // Close the dialog.
    fixture.componentRef.setInput('open', false);
    fixture.detectChanges();

    // Re-open with the SAME job object reference (no change to [job]).
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    // The form must show the canonical job name, not the user's edit.
    expect(internals(component).nameValue()).toBe('original-job');
  });
});

// ── 4. onSave() emits JobDialogResult ────────────────────────────────────────

describe('JobDataDialogComponent — onSave() output', () => {
  it('emits a JobDialogResult with parsed data and mode=duplicate', () => {
    const fixture = makeFixture();
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('mode', 'duplicate');

    const results: JobDialogResult[] = [];
    component.save.subscribe((r) => results.push(r));

    const ci = internals(component);
    ci.nameValue.set('my-job');
    ci.dataJson.set('{"key":"value"}');
    ci.optsJson.set('{"attempts":2}');

    ci.onSave();

    expect(results).toHaveLength(1);
    expect(results[0].mode).toBe('duplicate');
    expect(results[0].name).toBe('my-job');
    expect(results[0].data).toEqual({ key: 'value' });
    expect(results[0].opts).toEqual({ attempts: 2 });
  });

  it('emits a JobDialogResult with mode=edit and opts=undefined', () => {
    const fixture = makeFixture();
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('mode', 'edit');

    const results: JobDialogResult[] = [];
    component.save.subscribe((r) => results.push(r));

    const ci = internals(component);
    ci.dataJson.set('{"status":"active"}');

    ci.onSave();

    expect(results).toHaveLength(1);
    expect(results[0].mode).toBe('edit');
    expect(results[0].data).toEqual({ status: 'active' });
    // In edit mode, opts is not set → undefined.
    // Non-tautological: if opts were always set, this would FAIL.
    expect(results[0].opts).toBeUndefined();
  });

  it('does NOT emit save and sets dataError when data JSON is malformed', () => {
    const fixture = makeFixture();
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('mode', 'edit');

    const results: JobDialogResult[] = [];
    component.save.subscribe((r) => results.push(r));

    const ci = internals(component);
    ci.dataJson.set('{malformed');

    ci.onSave();

    expect(results).toHaveLength(0);
    // Non-tautological: if error were never set, dataError() would remain '' → FAILS.
    expect(ci.dataError()).not.toBe('');
  });
});
