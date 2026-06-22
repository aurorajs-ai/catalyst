import '@angular/compiler';
import { ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ColorPicker } from './color-picker.component';

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Get a protected/private member via `any` cast — standard Angular test pattern. */
// biome-ignore lint/suspicious/noExplicitAny: test-only access to internals
function priv(component: ColorPicker): any {
  return component as unknown as Record<string, unknown>;
}

// ─── Suite ────────────────────────────────────────────────────────────────────

describe('ColorPicker', () => {
  let fixture: ComponentFixture<ColorPicker>;
  let component: ColorPicker;
  let componentRef: ComponentRef<ColorPicker>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ColorPicker],
    });

    fixture = TestBed.createComponent(ColorPicker);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
    fixture.detectChanges();
  });

  // ─── API surface: inputs ──────────────────────────────────────────────────

  describe('value input', () => {
    it('should default to null', () => {
      expect(component.value()).toBeNull();
    });

    it('should accept a valid #RRGGBB string', () => {
      componentRef.setInput('value', '#3B82F6');
      fixture.detectChanges();
      expect(component.value()).toBe('#3B82F6');
    });

    it('should sync rawText to the incoming value', () => {
      componentRef.setInput('value', '#FF0000');
      fixture.detectChanges();
      expect(priv(component).rawText()).toBe('#FF0000');
    });

    it('should set rawText to empty string when value is null', () => {
      componentRef.setInput('value', null);
      fixture.detectChanges();
      expect(priv(component).rawText()).toBe('');
    });

    it('should update rawText when value changes from parent', () => {
      componentRef.setInput('value', '#FF0000');
      fixture.detectChanges();
      componentRef.setInput('value', '#ABCDEF');
      fixture.detectChanges();
      expect(priv(component).rawText()).toBe('#ABCDEF');
    });
  });

  describe('variant input', () => {
    it('should default to "selector"', () => {
      expect(component.variant()).toBe('selector');
    });

    it('should render the basic field row when variant is "basic"', () => {
      componentRef.setInput('variant', 'basic');
      fixture.detectChanges();
      const input = fixture.nativeElement.querySelector('input[type="text"]') as HTMLInputElement;
      expect(input).not.toBeNull();
    });

    it('should render the selector layout with a chevron button when variant is "selector"', () => {
      componentRef.setInput('variant', 'selector');
      fixture.detectChanges();
      const textInput = fixture.nativeElement.querySelector('input[type="text"]');
      expect(textInput).not.toBeNull();
    });
  });

  describe('disabled input', () => {
    it('should default to false', () => {
      expect(component.disabled()).toBe(false);
    });

    it('should accept true', () => {
      componentRef.setInput('disabled', true);
      fixture.detectChanges();
      expect(component.disabled()).toBe(true);
    });

    it('should disable the text input when disabled is true (basic)', () => {
      componentRef.setInput('variant', 'basic');
      componentRef.setInput('disabled', true);
      fixture.detectChanges();
      const input = fixture.nativeElement.querySelector('input[type="text"]') as HTMLInputElement;
      expect(input.disabled).toBe(true);
    });
  });

  describe('placeholder input', () => {
    it('should forward placeholder to the text input', () => {
      componentRef.setInput('variant', 'basic');
      componentRef.setInput('placeholder', '#3B82F6');
      fixture.detectChanges();
      const input = fixture.nativeElement.querySelector('input[type="text"]') as HTMLInputElement;
      expect(input.placeholder).toBe('#3B82F6');
    });
  });

  describe('inputId input', () => {
    it('should forward id to the text input (basic)', () => {
      componentRef.setInput('variant', 'basic');
      componentRef.setInput('inputId', 'color');
      fixture.detectChanges();
      const input = fixture.nativeElement.querySelector('input[type="text"]') as HTMLInputElement;
      expect(input.id).toBe('color');
    });

    it('should forward id to the text input (selector)', () => {
      componentRef.setInput('variant', 'selector');
      componentRef.setInput('inputId', 'color');
      fixture.detectChanges();
      const input = fixture.nativeElement.querySelector('input[type="text"]') as HTMLInputElement;
      expect(input.id).toBe('color');
    });

    it('should fall back to a stable auto id when inputId is not provided (never id="undefined")', () => {
      // Regression: binding [id] with undefined poisons BrnInput's auto id down
      // the host-directive chain, leaving the literal string id="undefined".
      componentRef.setInput('variant', 'basic');
      fixture.detectChanges();
      const input = fixture.nativeElement.querySelector('input[type="text"]') as HTMLInputElement;
      expect(input.id).not.toBe('undefined');
      expect(input.id).not.toBe('null');
      expect(input.id).toMatch(/^au-color-picker-\d+$/);
    });
  });

  // ─── Parse on keystroke + emission ───────────────────────────────────────

  describe('onTextInput() — parse on keystroke', () => {
    it('should emit valueChange with uppercase #RRGGBB when valid hex is typed', () => {
      const emitted: string[] = [];
      component.value.subscribe((v) => emitted.push(v!));

      priv(component).onTextInput('#3b82f6');

      expect(emitted).toEqual(['#3B82F6']);
    });

    it('should NOT emit valueChange when the typed text is invalid', () => {
      const emitted: string[] = [];
      component.value.subscribe((v) => emitted.push(v!));

      priv(component).onTextInput('#ZZZ');

      expect(emitted).toHaveLength(0);
    });

    it('should NOT emit for partial input that has fewer than 6 chars', () => {
      const emitted: string[] = [];
      component.value.subscribe((v) => emitted.push(v!));

      priv(component).onTextInput('#3B8');

      expect(emitted).toHaveLength(0);
    });

    it('should emit when hex is typed without leading #', () => {
      const emitted: string[] = [];
      component.value.subscribe((v) => emitted.push(v!));

      priv(component).onTextInput('FF0000');

      expect(emitted).toEqual(['#FF0000']);
    });

    it('should emit when an rgb triplet is typed', () => {
      const emitted: string[] = [];
      component.value.subscribe((v) => emitted.push(v!));

      priv(component).onTextInput('255, 0, 0');

      expect(emitted).toHaveLength(1);
    });

    it('should always update rawText regardless of validity', () => {
      priv(component).onTextInput('#invalid-partial');
      expect(priv(component).rawText()).toBe('#invalid-partial');
    });
  });

  // ─── invalid derived signal ───────────────────────────────────────────────

  describe('invalid computed', () => {
    it('should be false when rawText is empty', () => {
      componentRef.setInput('value', null);
      fixture.detectChanges();
      expect(priv(component).invalid()).toBe(false);
    });

    it('should be false when rawText has fewer than 6 chars after stripping #', () => {
      priv(component).rawText.set('#3B8');
      fixture.detectChanges();
      expect(priv(component).invalid()).toBe(false);
    });

    it('should be true when rawText has 6+ chars but is not a valid color', () => {
      priv(component).rawText.set('#ZZZZZZ');
      fixture.detectChanges();
      expect(priv(component).invalid()).toBe(true);
    });

    it('should be false for a valid hex with 6 chars', () => {
      priv(component).rawText.set('#3B82F6');
      fixture.detectChanges();
      expect(priv(component).invalid()).toBe(false);
    });

    it('should show error paragraph in basic variant when invalid', () => {
      componentRef.setInput('variant', 'basic');
      priv(component).rawText.set('#ZZZZZZ');
      fixture.detectChanges();
      const errorEl = fixture.nativeElement.querySelector('p.text-destructive');
      expect(errorEl).not.toBeNull();
    });

    it('should NOT show error paragraph when valid', () => {
      componentRef.setInput('variant', 'basic');
      componentRef.setInput('value', '#3B82F6');
      fixture.detectChanges();
      const errorEl = fixture.nativeElement.querySelector('p.text-destructive');
      expect(errorEl).toBeNull();
    });
  });

  // ─── swatchColor derived signal ───────────────────────────────────────────

  describe('swatchColor computed', () => {
    it('should return a CSS color string derived from HSV', () => {
      componentRef.setInput('value', '#FF0000');
      fixture.detectChanges();
      const color = priv(component).swatchColor();
      expect(typeof color).toBe('string');
      expect(color.startsWith('#')).toBe(true);
    });

    it('should return #000000 when value is null (fallback)', () => {
      componentRef.setInput('value', null);
      fixture.detectChanges();
      expect(priv(component).swatchColor()).toBe('#000000');
    });
  });

  // ─── Preset click ─────────────────────────────────────────────────────────

  describe('onPresetClick()', () => {
    it('should emit the preset hex value', () => {
      const emitted: string[] = [];
      component.value.subscribe((v) => emitted.push(v!));

      priv(component).onPresetClick('#EF4444');

      expect(emitted).toEqual(['#EF4444']);
    });

    it('should update rawText with the preset hex', () => {
      priv(component).onPresetClick('#22C55E');
      expect(priv(component).rawText()).toBe('#22C55E');
    });
  });

  // ─── Format toggle (advanced) ─────────────────────────────────────────────

  describe('setFormat() — advanced variant', () => {
    beforeEach(() => {
      componentRef.setInput('variant', 'advanced');
      componentRef.setInput('value', '#FF0000');
      fixture.detectChanges();
    });

    it('should set format to rgb and update rawText to rgb(...)', () => {
      priv(component).setFormat('rgb');
      expect(priv(component).format()).toBe('rgb');
      const text = priv(component).rawText() as string;
      expect(text.startsWith('rgb(')).toBe(true);
    });

    it('should set format back to hex and update rawText to #RRGGBB', () => {
      priv(component).setFormat('rgb');
      priv(component).setFormat('hex');
      expect(priv(component).format()).toBe('hex');
      const text = priv(component).rawText() as string;
      expect(text.startsWith('#')).toBe(true);
    });
  });

  // ─── Error message input ──────────────────────────────────────────────────

  describe('errorMessage input', () => {
    it('should default to Spanish fallback', () => {
      expect(component.errorMessage()).toBe('Introduce un código HEX válido.');
    });

    it('should accept a custom translated string', () => {
      componentRef.setInput('errorMessage', 'Please enter a valid HEX code.');
      fixture.detectChanges();
      expect(component.errorMessage()).toBe('Please enter a valid HEX code.');
    });
  });

  // ─── M1 regression — re-entrant value must not clobber rawText ───────────

  describe('M1 regression — re-entrant value binding', () => {
    it('typing a valid rgb triplet then receiving the re-entrant value must not overwrite rawText', () => {
      // Simulate user typing an rgb triplet that emits #FF0000
      priv(component).onTextInput('255, 0, 0');
      expect(priv(component).rawText()).toBe('255, 0, 0');

      // The form does setValue($event) → [value] input changes to the emitted hex
      componentRef.setInput('value', '#FF0000');
      fixture.detectChanges();

      // rawText must still show what the user typed, not the normalised hex
      expect(priv(component).rawText()).toBe('255, 0, 0');
    });

    it('typing a lowercase hex then receiving the uppercase re-entrant value must not move the cursor', () => {
      priv(component).onTextInput('#3b82f6');
      expect(priv(component).rawText()).toBe('#3b82f6');

      componentRef.setInput('value', '#3B82F6');
      fixture.detectChanges();

      expect(priv(component).rawText()).toBe('#3b82f6');
    });

    it('a genuine external reset (different value) must still update rawText', () => {
      componentRef.setInput('value', '#FF0000');
      fixture.detectChanges();
      expect(priv(component).rawText()).toBe('#FF0000');

      // External reset to a completely different value (e.g. form.reset())
      componentRef.setInput('value', '#22C55E');
      fixture.detectChanges();

      expect(priv(component).rawText()).toBe('#22C55E');
    });

    it('form.reset() to the same canonical value after user typed something else must resync rawText', () => {
      // Scenario: value starts at #AABBCC.  User types ff0000 (→ emits #FF0000).
      // The form echo lands (re-entrant).  Later the form resets to #AABBCC then
      // patches back to #FF0000.  Because _lastEmitted should have been cleared
      // after the first echo, the second arrival of #FF0000 must resync rawText.

      // 1. Start from a different canonical value.
      componentRef.setInput('value', '#AABBCC');
      fixture.detectChanges();
      expect(priv(component).rawText()).toBe('#AABBCC');

      // 2. User types 'ff0000' → component emits #FF0000; _lastEmitted = '#FF0000'.
      priv(component).onTextInput('ff0000');
      expect(priv(component).rawText()).toBe('ff0000');

      // 3. Re-entrant echo: form receives valueChange and echoes #FF0000 back.
      //    The ONE-SHOT guard consumes this echo (skips rawText) and clears _lastEmitted.
      componentRef.setInput('value', '#FF0000');
      fixture.detectChanges();
      // rawText preserved — the echo was suppressed correctly.
      expect(priv(component).rawText()).toBe('ff0000');
      // After the fix, _lastEmitted must be null now.
      expect(priv(component)._lastEmitted).toBeNull();

      // 4. Form resets to the original value #AABBCC (different — clears rawText).
      componentRef.setInput('value', '#AABBCC');
      fixture.detectChanges();
      expect(priv(component).rawText()).toBe('#AABBCC');

      // 5. Form patches back to #FF0000.  This is a GENUINE external set — NOT an echo.
      //    Because _lastEmitted is null, rawText MUST resync to '#FF0000'.
      componentRef.setInput('value', '#FF0000');
      fixture.detectChanges();
      expect(priv(component).rawText()).toBe('#FF0000');
    });
  });

  // ─── Keyboard on sliders ─────────────────────────────────────────────────

  describe('onSatKeydown() — steps and clamping', () => {
    beforeEach(() => {
      // Start from a known mid-point HSV
      priv(component).hsv.set({ h: 200, s: 50, v: 50 });
    });

    it('ArrowRight increases saturation by 2', () => {
      priv(component).onSatKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
      expect(priv(component).hsv().s).toBe(52);
    });

    it('ArrowLeft decreases saturation by 2', () => {
      priv(component).onSatKeydown(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
      expect(priv(component).hsv().s).toBe(48);
    });

    it('ArrowUp increases value by 2', () => {
      priv(component).onSatKeydown(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
      expect(priv(component).hsv().v).toBe(52);
    });

    it('ArrowDown decreases value by 2', () => {
      priv(component).onSatKeydown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      expect(priv(component).hsv().v).toBe(48);
    });

    it('clamps saturation at 100 on ArrowRight', () => {
      priv(component).hsv.set({ h: 200, s: 99, v: 50 });
      priv(component).onSatKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
      expect(priv(component).hsv().s).toBe(100);
    });

    it('clamps saturation at 0 on ArrowLeft', () => {
      priv(component).hsv.set({ h: 200, s: 1, v: 50 });
      priv(component).onSatKeydown(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
      expect(priv(component).hsv().s).toBe(0);
    });

    it('clamps value at 100 on ArrowUp', () => {
      priv(component).hsv.set({ h: 200, s: 50, v: 99 });
      priv(component).onSatKeydown(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
      expect(priv(component).hsv().v).toBe(100);
    });

    it('clamps value at 0 on ArrowDown', () => {
      priv(component).hsv.set({ h: 200, s: 50, v: 1 });
      priv(component).onSatKeydown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      expect(priv(component).hsv().v).toBe(0);
    });
  });

  describe('onHueKeydown() — steps and clamping', () => {
    beforeEach(() => {
      priv(component).hsv.set({ h: 180, s: 50, v: 50 });
    });

    it('ArrowRight increases hue by 3', () => {
      priv(component).onHueKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
      expect(priv(component).hsv().h).toBe(183);
    });

    it('ArrowLeft decreases hue by 3', () => {
      priv(component).onHueKeydown(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
      expect(priv(component).hsv().h).toBe(177);
    });

    it('ArrowUp increases hue by 3', () => {
      priv(component).onHueKeydown(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
      expect(priv(component).hsv().h).toBe(183);
    });

    it('ArrowDown decreases hue by 3', () => {
      priv(component).onHueKeydown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      expect(priv(component).hsv().h).toBe(177);
    });

    it('clamps hue at 360 on ArrowRight', () => {
      priv(component).hsv.set({ h: 358, s: 50, v: 50 });
      priv(component).onHueKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
      expect(priv(component).hsv().h).toBe(360);
    });

    it('clamps hue at 0 on ArrowLeft', () => {
      priv(component).hsv.set({ h: 2, s: 50, v: 50 });
      priv(component).onHueKeydown(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
      expect(priv(component).hsv().h).toBe(0);
    });
  });

  // ─── Copy handler (advanced variant) ─────────────────────────────────────

  describe('onCopy() — advanced variant', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      componentRef.setInput('variant', 'advanced');
      componentRef.setInput('value', '#3B82F6');
      fixture.detectChanges();

      // Mock clipboard API
      const clipboardMock = { writeText: vi.fn().mockResolvedValue(undefined) };
      Object.defineProperty(window.navigator, 'clipboard', {
        value: clipboardMock,
        configurable: true,
      });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should set copied() to true immediately after onCopy()', () => {
      priv(component).onCopy();
      expect(priv(component).copied()).toBe(true);
    });

    it('should reset copied() to false after COPY_RESET_MS (1300ms)', () => {
      priv(component).onCopy();
      expect(priv(component).copied()).toBe(true);
      vi.advanceTimersByTime(1300);
      expect(priv(component).copied()).toBe(false);
    });

    it('should NOT reset before COPY_RESET_MS elapses', () => {
      priv(component).onCopy();
      vi.advanceTimersByTime(1299);
      expect(priv(component).copied()).toBe(true);
    });
  });

  // ─── Drag math: pointer handlers with synthetic rect ─────────────────────

  describe('drag math — sat box', () => {
    const syntheticRect = {
      left: 0,
      top: 0,
      width: 200,
      height: 150,
      right: 200,
      bottom: 150,
    } as DOMRect;

    beforeEach(() => {
      // Arm the drag state directly to bypass pointerdown side-effects
      priv(component)._drag = { type: 'sat', rect: syntheticRect };
    });

    afterEach(() => {
      priv(component)._drag = null;
    });

    it('center of box → s=50, v=50', () => {
      const event = new PointerEvent('pointermove', { clientX: 100, clientY: 75 });
      priv(component)._onSatMove(event);
      expect(priv(component).hsv().s).toBe(50);
      expect(priv(component).hsv().v).toBe(50);
    });

    it('top-left corner → s=0, v=100', () => {
      const event = new PointerEvent('pointermove', { clientX: 0, clientY: 0 });
      priv(component)._onSatMove(event);
      expect(priv(component).hsv().s).toBe(0);
      expect(priv(component).hsv().v).toBe(100);
    });

    it('bottom-right corner → s=100, v=0', () => {
      const event = new PointerEvent('pointermove', { clientX: 200, clientY: 150 });
      priv(component)._onSatMove(event);
      expect(priv(component).hsv().s).toBe(100);
      expect(priv(component).hsv().v).toBe(0);
    });

    it('pointer beyond right boundary → clamps s at 100', () => {
      const event = new PointerEvent('pointermove', { clientX: 999, clientY: 75 });
      priv(component)._onSatMove(event);
      expect(priv(component).hsv().s).toBe(100);
    });

    it('pointer beyond left boundary → clamps s at 0', () => {
      const event = new PointerEvent('pointermove', { clientX: -50, clientY: 75 });
      priv(component)._onSatMove(event);
      expect(priv(component).hsv().s).toBe(0);
    });

    it('pointer beyond top boundary → clamps v at 100', () => {
      const event = new PointerEvent('pointermove', { clientX: 100, clientY: -50 });
      priv(component)._onSatMove(event);
      expect(priv(component).hsv().v).toBe(100);
    });

    it('pointer beyond bottom boundary → clamps v at 0', () => {
      const event = new PointerEvent('pointermove', { clientX: 100, clientY: 999 });
      priv(component)._onSatMove(event);
      expect(priv(component).hsv().v).toBe(0);
    });
  });

  describe('drag math — hue slider', () => {
    const syntheticRect = {
      left: 0,
      top: 0,
      width: 200,
      height: 14,
      right: 200,
      bottom: 14,
    } as DOMRect;

    beforeEach(() => {
      priv(component)._drag = { type: 'hue', rect: syntheticRect };
    });

    afterEach(() => {
      priv(component)._drag = null;
    });

    it('left edge → h=0', () => {
      const event = new PointerEvent('pointermove', { clientX: 0, clientY: 7 });
      priv(component)._onHueMove(event);
      expect(priv(component).hsv().h).toBe(0);
    });

    it('right edge → h=360', () => {
      const event = new PointerEvent('pointermove', { clientX: 200, clientY: 7 });
      priv(component)._onHueMove(event);
      expect(priv(component).hsv().h).toBe(360);
    });

    it('midpoint → h=180', () => {
      const event = new PointerEvent('pointermove', { clientX: 100, clientY: 7 });
      priv(component)._onHueMove(event);
      expect(priv(component).hsv().h).toBe(180);
    });

    it('pointer beyond right → clamps h at 360', () => {
      const event = new PointerEvent('pointermove', { clientX: 999, clientY: 7 });
      priv(component)._onHueMove(event);
      expect(priv(component).hsv().h).toBe(360);
    });

    it('pointer beyond left → clamps h at 0', () => {
      const event = new PointerEvent('pointermove', { clientX: -50, clientY: 7 });
      priv(component)._onHueMove(event);
      expect(priv(component).hsv().h).toBe(0);
    });
  });

  // ─── input-group migration fixtures ──────────────────────────────────────

  describe('input-group migration — structural', () => {
    it('inner text input carries hlmInputGroupInput (data-slot=input-group-control)', () => {
      componentRef.setInput('variant', 'basic');
      fixture.detectChanges();
      const input = fixture.nativeElement.querySelector(
        'input[data-slot="input-group-control"]',
      ) as HTMLInputElement | null;
      expect(input).not.toBeNull();
    });

    it('forwarded inputId reaches the inner input id when using hlmInputGroupInput', () => {
      componentRef.setInput('variant', 'selector');
      componentRef.setInput('inputId', 'migration-test-id');
      fixture.detectChanges();
      const input = fixture.nativeElement.querySelector('input[type="text"]') as HTMLInputElement;
      expect(input.id).toBe('migration-test-id');
    });

    it('invalid state sets data-matches-spartan-invalid on the inner input', () => {
      componentRef.setInput('variant', 'basic');
      fixture.detectChanges();
      priv(component).rawText.set('#ZZZZZZ'); // 6+ chars, unparseable → invalid
      fixture.detectChanges();
      const input = fixture.nativeElement.querySelector(
        'input[data-matches-spartan-invalid="true"]',
      ) as HTMLInputElement | null;
      expect(input).not.toBeNull();
    });
  });
});
