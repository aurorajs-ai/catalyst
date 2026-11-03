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

  // The detail enables Save only on a dirty form; a programmatic set does not mark it dirty.
  it('setBooleanValue() marks the value dirty and touched, as a user edit does', () => {
    component.signalForm.type().value.set(ToolsKeyValueTypeEnum.BOOLEAN);
    expect(component.signalForm.value().dirty()).toBe(false);
    component.setBooleanValue(true);
    expect(component.signalForm.value().dirty()).toBe(true);
    expect(component.signalForm.value().touched()).toBe(true);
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

  // ── SECRET edit (T-329): the API never returns the secret ───────────────────

  describe('editing a stored SECRET', () => {
    const stored = (type: ToolsKeyValueTypeEnum, value: string | null = null) =>
      ({
        id: 'a1',
        key: 'k',
        type,
        value,
        isCached: false,
        isActive: true,
        description: null,
      }) as never;

    const edit = (type: ToolsKeyValueTypeEnum, value: string | null = null) => {
      fixture.componentRef.setInput('mode', 'edit');
      fixture.componentRef.setInput('initial', stored(type, value));
    };

    it('starts with an empty value even if a SECRET row carries one', () => {
      edit(ToolsKeyValueTypeEnum.SECRET, 'leaked-ciphertext');

      expect(component.signalForm.value().value()).toBe('');
    });

    it('keeps the stored value of a non-SECRET row', () => {
      edit(ToolsKeyValueTypeEnum.STRING, 'plain');

      expect(component.signalForm.value().value()).toBe('plain');
    });

    it('does not send value when it is empty and the type stays SECRET', () => {
      edit(ToolsKeyValueTypeEnum.SECRET);
      const saved: Record<string, unknown>[] = [];
      component.save.subscribe((v) => saved.push(v as never));

      component.submit();

      expect(saved).toHaveLength(1);
      expect(saved[0]).not.toHaveProperty('value');
    });

    it('sends the new value when the user types one and the type stays SECRET', () => {
      edit(ToolsKeyValueTypeEnum.SECRET);
      const saved: Record<string, unknown>[] = [];
      component.save.subscribe((v) => saved.push(v as never));

      component.signalForm.value().value.set('new-secret');
      component.submit();

      expect(saved[0]['value']).toBe('new-secret');
    });

    it('requires a value when the type leaves SECRET and blocks save while empty', () => {
      edit(ToolsKeyValueTypeEnum.SECRET);
      const saved: unknown[] = [];
      component.save.subscribe((v) => saved.push(v));

      component.signalForm.type().value.set(ToolsKeyValueTypeEnum.STRING);
      component.submit();

      expect(component.signalForm.value().invalid()).toBe(true);
      expect(saved).toHaveLength(0);

      component.signalForm.value().value.set('plain');
      expect(component.signalForm.value().invalid()).toBe(false);
    });

    it('requires a value when the type enters SECRET', () => {
      edit(ToolsKeyValueTypeEnum.STRING, 'plain');

      component.signalForm.type().value.set(ToolsKeyValueTypeEnum.SECRET);
      component.signalForm.value().value.set('');

      expect(component.signalForm.value().invalid()).toBe(true);
    });

    it('does not require a value for a type change that does not involve SECRET', () => {
      edit(ToolsKeyValueTypeEnum.STRING, 'plain');

      component.signalForm.type().value.set(ToolsKeyValueTypeEnum.NUMBER);
      component.signalForm.value().value.set('');

      expect(component.signalForm.value().invalid()).toBe(false);
    });

    it('shows the keep-secret hint only while an edited SECRET keeps its type', () => {
      edit(ToolsKeyValueTypeEnum.SECRET);
      expect(component.keepsStoredSecret()).toBe(true);

      component.signalForm.type().value.set(ToolsKeyValueTypeEnum.STRING);
      expect(component.keepsStoredSecret()).toBe(false);
    });

    // The required error must be visible, or Save silently does nothing.
    it.each([
      ToolsKeyValueTypeEnum.BOOLEAN,
      ToolsKeyValueTypeEnum.OBJECT,
      ToolsKeyValueTypeEnum.ARRAY,
    ])(
      'renders the required error when a stored SECRET changes to %s with an empty value',
      (next) => {
        edit(ToolsKeyValueTypeEnum.SECRET);
        component.signalForm.type().value.set(next);
        component.submit();
        fixture.detectChanges();

        expect(component.signalForm.value().invalid()).toBe(true);
        const visible = Array.from<HTMLElement>(
          fixture.nativeElement.querySelectorAll('hlm-field-error'),
        ).filter((el) => !el.hidden && (el.textContent ?? '').trim() !== '');
        expect(visible.length).toBeGreaterThan(0);
      },
    );
  });
});
