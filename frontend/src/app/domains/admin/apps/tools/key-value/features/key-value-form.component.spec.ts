/**
 * TDD spec for the rich per-type value form in KeyValueFormComponent.
 *
 * Covers:
 *   7.1 — currentType computed signal reflects the selected type
 *   7.2 — rendering mode (tested structurally via currentType + signals)
 *   7.3 — JSON validation blocks save on invalid JSON (OBJECT/ARRAY)
 *   7.4 — JSON validation passes on valid JSON
 *
 * The component template is NOT rendered (no detectChanges) so Transloco scope
 * loading and ng-icon registration are never invoked — only the form model is
 * exercised here. UI rendering is verified via the build.
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { ToolsKeyValueTypeEnum } from '@src/src/app/aurora.types';
import { KeyValueFormComponent } from './key-value-form.component';

describe('KeyValueFormComponent — rich per-type form (TDD)', () => {
  let fixture: ComponentFixture<KeyValueFormComponent>;
  let component: KeyValueFormComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        KeyValueFormComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    });
    fixture = TestBed.createComponent(KeyValueFormComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('mode', 'new');
  });

  // ── 7.1 currentType reflects the selected type ────────────────────────────

  it('currentType is null by default (no type selected)', () => {
    expect(component.currentType()).toBeNull();
  });

  it('currentType updates when type is set to BOOLEAN', () => {
    component.signalForm.type().value.set(ToolsKeyValueTypeEnum.BOOLEAN);
    expect(component.currentType()).toBe(ToolsKeyValueTypeEnum.BOOLEAN);
  });

  it('currentType updates when type is set to OBJECT', () => {
    component.signalForm.type().value.set(ToolsKeyValueTypeEnum.OBJECT);
    expect(component.currentType()).toBe(ToolsKeyValueTypeEnum.OBJECT);
  });

  it('currentType updates when type is set to SECRET', () => {
    component.signalForm.type().value.set(ToolsKeyValueTypeEnum.SECRET);
    expect(component.currentType()).toBe(ToolsKeyValueTypeEnum.SECRET);
  });

  // ── 7.3 JSON validation — invalid JSON blocks save ────────────────────────

  it('isJsonInvalid() is false when type is not OBJECT or ARRAY', () => {
    component.signalForm.type().value.set(ToolsKeyValueTypeEnum.STRING);
    component.signalForm.value().value.set('not json at all');
    expect(component.isJsonInvalid()).toBe(false);
  });

  it('isJsonInvalid() is true when type is OBJECT and value is invalid JSON', () => {
    component.signalForm.type().value.set(ToolsKeyValueTypeEnum.OBJECT);
    component.signalForm.value().value.set('{ invalid json }');
    expect(component.isJsonInvalid()).toBe(true);
  });

  it('isJsonInvalid() is true when type is ARRAY and value is invalid JSON', () => {
    component.signalForm.type().value.set(ToolsKeyValueTypeEnum.ARRAY);
    component.signalForm.value().value.set('not-json');
    expect(component.isJsonInvalid()).toBe(true);
  });

  // ── 7.4 JSON validation passes on valid JSON ───────────────────────────────

  it('isJsonInvalid() is false when type is OBJECT and value is valid JSON object', () => {
    component.signalForm.type().value.set(ToolsKeyValueTypeEnum.OBJECT);
    component.signalForm.value().value.set('{"key": "val"}');
    expect(component.isJsonInvalid()).toBe(false);
  });

  it('isJsonInvalid() is false when type is ARRAY and value is valid JSON array', () => {
    component.signalForm.type().value.set(ToolsKeyValueTypeEnum.ARRAY);
    component.signalForm.value().value.set('[1, 2, 3]');
    expect(component.isJsonInvalid()).toBe(false);
  });

  it('isJsonInvalid() is false when value is empty string (no content to validate)', () => {
    component.signalForm.type().value.set(ToolsKeyValueTypeEnum.OBJECT);
    component.signalForm.value().value.set('');
    expect(component.isJsonInvalid()).toBe(false);
  });

  // ── SECRET reveal toggle ───────────────────────────────────────────────────

  it('showValue starts false', () => {
    expect(component.showValue()).toBe(false);
  });

  it('toggleShowValue() flips showValue from false to true', () => {
    component.toggleShowValue();
    expect(component.showValue()).toBe(true);
  });

  it('toggleShowValue() flips showValue back to false on second call', () => {
    component.toggleShowValue();
    component.toggleShowValue();
    expect(component.showValue()).toBe(false);
  });

  // ── submit() blocks when JSON is invalid ──────────────────────────────────

  it('submit() does not emit save when type is OBJECT and value is invalid JSON', () => {
    const saved: unknown[] = [];
    component.save.subscribe((v) => saved.push(v));

    component.signalForm.key().value.set('my.config');
    component.signalForm.type().value.set(ToolsKeyValueTypeEnum.OBJECT);
    component.signalForm.value().value.set('{ invalid }');
    component.submit();

    expect(saved).toHaveLength(0);
  });

  it('submit() emits save when type is OBJECT and value is valid JSON', () => {
    const saved: unknown[] = [];
    component.save.subscribe((v) => saved.push(v));

    component.signalForm.key().value.set('my.config');
    component.signalForm.type().value.set(ToolsKeyValueTypeEnum.OBJECT);
    component.signalForm.value().value.set('{"a": 1}');
    component.submit();

    expect(saved).toHaveLength(1);
  });

  // ── BOOLEAN value treatment ───────────────────────────────────────────────

  it('value field starts as empty string in new mode', () => {
    expect(component.signalForm.value().value()).toBe('');
  });

  it('booleanValue() returns false when value is empty', () => {
    component.signalForm.type().value.set(ToolsKeyValueTypeEnum.BOOLEAN);
    expect(component.booleanValue()).toBe(false);
  });

  it('booleanValue() returns true when value is "true"', () => {
    component.signalForm.type().value.set(ToolsKeyValueTypeEnum.BOOLEAN);
    component.signalForm.value().value.set('true');
    expect(component.booleanValue()).toBe(true);
  });

  it('setBooleanValue(true) sets value to "true"', () => {
    component.signalForm.type().value.set(ToolsKeyValueTypeEnum.BOOLEAN);
    component.setBooleanValue(true);
    expect(component.signalForm.value().value()).toBe('true');
  });

  it('setBooleanValue(false) sets value to "false"', () => {
    component.signalForm.type().value.set(ToolsKeyValueTypeEnum.BOOLEAN);
    component.setBooleanValue(false);
    expect(component.signalForm.value().value()).toBe('false');
  });

  // ── Regression: SECRET masking CSS class driven by showValue() ──────────────
  // The input uses type="text" + [class.secret-masked]="!showValue()" (CSS
  // -webkit-text-security). This test would fail if someone reverted to
  // type="password"/[type] binding or removed the class binding.

  it('SECRET input has secret-masked class when showValue is false and loses it after reveal', () => {
    // Arrange: set type to SECRET so the @case('SECRET') branch renders.
    component.signalForm.type().value.set(ToolsKeyValueTypeEnum.SECRET);
    fixture.detectChanges();

    const input: HTMLInputElement | null = fixture.nativeElement.querySelector('#value-secret');
    expect(input).not.toBeNull();

    // showValue() is false by default → class must be present.
    expect(input!.classList.contains('secret-masked')).toBe(true);

    // After reveal → class must be absent.
    component.toggleShowValue();
    fixture.detectChanges();
    expect(input!.classList.contains('secret-masked')).toBe(false);
  });

  // ── Regression: new-form defaults (YAML defaultValue must be honoured) ────
  // isActive YAML default is true  → model must default to true (not false).
  // isCached YAML default is false → model must default to false.
  // These tests would fail if someone changed `?? true` back to `?? false` for
  // isActive, or `?? false` to `?? true` for isCached.

  it('isActive defaults to true in new mode (YAML defaultValue: true)', () => {
    // No `initial` input set — component was created with mode=new and no seed.
    expect(component.signalForm.isActive().value()).toBe(true);
  });

  it('isCached defaults to false in new mode (YAML defaultValue: false)', () => {
    expect(component.signalForm.isCached().value()).toBe(false);
  });
});
