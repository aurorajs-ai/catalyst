import {
  Component,
  DOCUMENT,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideChevronDown, lucideCircleAlert, lucideCopy } from '@ng-icons/lucide';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';

import {
  type Hsv,
  type Rgb,
  hexToRgb,
  hsvToHex,
  hsvToRgbString,
  parseAny,
  parseHex,
  rgbToHsv,
} from './color-utils';

// ─── Constants ────────────────────────────────────────────────────────────────

const PRESETS = [
  '#000000',
  '#FFFFFF',
  '#EF4444',
  '#F97316',
  '#F59E0B',
  '#EAB308',
  '#22C55E',
  '#10B981',
  '#06B6D4',
  '#3B82F6',
  '#6366F1',
  '#8B5CF6',
  '#A855F7',
  '#EC4899',
  '#64748B',
  '#78716C',
] as const;

const SWATCH_FALLBACK_HSV: Hsv = { h: 0, s: 0, v: 0 };
const COPY_RESET_MS = 1300;

const VARIANT = {
  BASIC: 'basic',
  SELECTOR: 'selector',
  ADVANCED: 'advanced',
} as const;

type ColorPickerVariant = (typeof VARIANT)[keyof typeof VARIANT];

/** Drag state for sat-box and hue slider — kept as a plain object, not a signal. */
interface DragState {
  type: 'sat' | 'hue';
  rect: DOMRect;
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Color picker with three escalating variants (basic, selector, advanced).
 *
 * - **basic**: HEX text field + live swatch. No popover.
 * - **selector** (default): swatch button + text field + chevron opens a popover
 *   with a saturation/brightness box, hue slider, and 16 preset swatches.
 * - **advanced**: like selector, plus a HEX/RGB format toggle and a copy button.
 *
 * State is kept canonically in HSV to avoid round-trip drift during drag.
 * The `value` model emits `#RRGGBB` (uppercase) on every valid parse:
 * keystroke, drag, preset click.
 *
 * The component is a **pure input/output** element (no CVA): `value` is a
 * `model<string | null>`, so it satisfies `FormValueControl` and binds to a
 * Signal Forms field via `[formField]`. The legacy `[value]` + `(valueChange)`
 * two-way pair still works — a model is exactly that input/output pair.
 *
 * @example Signal Forms (preferred)
 * ```html
 * <au-color-picker inputId="color" [formField]="form.color" />
 * ```
 *
 * @example Legacy two-way binding
 * ```html
 * <au-color-picker
 *   inputId="color"
 *   [value]="form.controls.color.value"
 *   [placeholder]="'#3B82F6'"
 *   (valueChange)="form.controls.color.setValue($event)"
 * />
 * ```
 */
@Component({
  selector: 'au-color-picker',
  imports: [NgIcon, HlmIconImports, HlmInputGroupImports, HlmPopoverImports],
  providers: [provideIcons({ lucideChevronDown, lucideCopy, lucideCheck, lucideCircleAlert })],
  host: { class: 'block' },
  styles: [
    `
      @keyframes pop-in {
        from {
          opacity: 0;
          transform: translateY(-4px) scale(0.98);
        }
        to {
          opacity: 1;
          transform: none;
        }
      }
      .color-picker-popover-content {
        animation: pop-in 140ms ease;
      }
      .sat-box {
        touch-action: none;
        cursor: crosshair;
      }
      .hue-slider {
        touch-action: none;
        cursor: pointer;
        background: linear-gradient(
          to right,
          #f00 0%,
          #ff0 17%,
          #0f0 33%,
          #0ff 50%,
          #00f 67%,
          #f0f 83%,
          #f00 100%
        );
      }
    `,
  ],
  template: `
    <!-- ─── Variant: basic ─────────────────────────────────────────────────── -->
    @if (variant() === 'basic') {
      <div>
        <hlm-input-group [class]="fieldClass()">
          <!-- Static swatch — basic has no popover -->
          <hlm-input-group-addon align="inline-start">
            <span
              aria-hidden="true"
              class="size-[22px] shrink-0 rounded-[6px]"
              [style.background]="swatchColor()"
              style="box-shadow: inset 0 0 0 1px rgba(0,0,0,.12);"
            ></span>
          </hlm-input-group-addon>

          <input
            type="text"
            class="font-mono text-[13px] tracking-[.03em]"
            [attr.data-matches-spartan-invalid]="invalid() || null"
            [id]="inputId() ?? autoId"
            [placeholder]="placeholder()"
            [disabled]="disabled() || null"
            [value]="rawText()"
            hlmInputGroupInput
            (input)="onTextInput($any($event.target).value)"
            (focus)="focused.set(true)"
            (blur)="focused.set(false)"
            spellcheck="false"
          />
        </hlm-input-group>

        @if (invalid()) {
          <p class="text-destructive mt-2 flex items-center gap-1.5 text-[12px]">
            <ng-icon
              name="lucideCircleAlert"
              hlm
              size="xs"
            />
            {{ errorMessage() }}
          </p>
        }
      </div>
    }

    <!-- ─── Variants: selector & advanced ────────────────────────────────────── -->
    <!--
      M2 anchor fix: a single hlmPopoverTrigger per popover would call
      mutableAttachTo.set(host) and the last trigger (chevron) would win,
      placing the 250px panel at the far-right edge.
      Fix: use [attachTo]="fieldGroup" on the popover so the panel is always
      anchored to the left edge of the field container; both swatch and the
      trailing button open the popover via [hlmPopoverTriggerFor]="popoverRef"
      which calls popover.open() without touching attachTo.
    -->
    @if (variant() === 'selector' || variant() === 'advanced') {
      <hlm-popover
        #popoverRef="brnPopover"
        [sideOffset]="8"
        [attachTo]="fieldGroup"
        align="start"
        (closed)="focused.set(false)"
      >
        <hlm-input-group
          #fieldGroup
          [class]="fieldClass()"
        >
          <!-- Swatch button — opens popover, anchored to fieldGroup (M2) -->
          <hlm-input-group-addon align="inline-start">
            <button
              class="size-[22px]! rounded-[6px]!"
              [style.background]="swatchColor()"
              [attr.aria-label]="'Vista previa del color — abrir selector'"
              [disabled]="disabled() || null"
              [hlmPopoverTriggerFor]="popoverRef"
              hlmInputGroupButton
              size="icon-xs"
              style="box-shadow: inset 0 0 0 1px rgba(0,0,0,.12);"
              (click)="focused.set(true)"
            ></button>
          </hlm-input-group-addon>

          <input
            type="text"
            class="font-mono text-[13px] tracking-[.03em]"
            [attr.data-matches-spartan-invalid]="invalid() || null"
            [id]="inputId() ?? autoId"
            [placeholder]="placeholder()"
            [disabled]="disabled() || null"
            [value]="rawText()"
            hlmInputGroupInput
            (input)="onTextInput($any($event.target).value)"
            (focus)="focused.set(true)"
            (blur)="focused.set(false)"
            spellcheck="false"
          />

          <!-- Trailing button: chevron (selector) or copy (advanced) -->
          <hlm-input-group-addon align="inline-end">
            @if (variant() === 'selector') {
              <button
                [attr.aria-label]="'Abrir selector de color'"
                [disabled]="disabled() || null"
                [hlmPopoverTriggerFor]="popoverRef"
                hlmInputGroupButton
                size="icon-xs"
                (click)="focused.set(true)"
              >
                <ng-icon
                  name="lucideChevronDown"
                  hlm
                  size="sm"
                />
              </button>
            } @else {
              <button
                [attr.aria-label]="copied() ? 'Copiado' : 'Copiar valor'"
                [class]="
                  copied()
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-muted-foreground hover:text-foreground'
                "
                [disabled]="disabled() || null"
                hlmInputGroupButton
                size="icon-xs"
                (click)="onCopy()"
              >
                @if (copied()) {
                  <ng-icon
                    name="lucideCheck"
                    hlm
                    size="sm"
                  />
                } @else {
                  <ng-icon
                    name="lucideCopy"
                    hlm
                    size="sm"
                  />
                }
              </button>
            }
          </hlm-input-group-addon>
        </hlm-input-group>

        <hlm-popover-content
          *hlmPopoverPortal
          class="color-picker-popover-content border-border bg-card w-[250px] rounded-[13px] border p-[14px]"
          style="box-shadow: 0 12px 32px -10px rgba(0,0,0,.45), 0 2px 8px rgba(0,0,0,.08);"
        >
          <!-- Sat/brightness box — M3: aria-valuetext verbalises both axes + hex -->
          <div
            #satBox
            tabindex="0"
            role="slider"
            class="sat-box relative h-[148px] w-full overflow-hidden rounded-[9px]"
            [attr.aria-label]="'Saturación y brillo'"
            [attr.aria-valuenow]="hsv().s"
            [attr.aria-valuemin]="0"
            [attr.aria-valuemax]="100"
            [attr.aria-valuetext]="satValueText()"
            (pointerdown)="onSatPointerDown($event, satBox)"
            (keydown)="onSatKeydown($event)"
          >
            <div
              class="absolute inset-0"
              [style.background]="'hsl(' + hsv().h + ', 100%, 50%)'"
            ></div>
            <div
              class="absolute inset-0"
              style="background: linear-gradient(to right, #fff, rgba(255,255,255,0));"
            ></div>
            <div
              class="absolute inset-0"
              style="background: linear-gradient(to top, #000, rgba(0,0,0,0));"
            ></div>
            <div
              class="pointer-events-none absolute"
              [style.left]="hsv().s + '%'"
              [style.top]="100 - hsv().v + '%'"
              [style.background]="swatchColor()"
              style="width:14px;height:14px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.45);transform:translate(-50%,-50%);"
            ></div>
          </div>

          <!-- Hue slider — M3: aria-valuetext verbalises degrees -->
          <div
            #hueSlider
            tabindex="0"
            role="slider"
            class="hue-slider relative mt-[14px] h-[14px] w-full rounded-full"
            [attr.aria-label]="'Matiz (hue)'"
            [attr.aria-valuenow]="hsv().h"
            [attr.aria-valuemin]="0"
            [attr.aria-valuemax]="360"
            [attr.aria-valuetext]="hueValueText()"
            (pointerdown)="onHuePointerDown($event, hueSlider)"
            (keydown)="onHueKeydown($event)"
          >
            <div
              class="pointer-events-none absolute"
              [style.left]="(hsv().h / 360) * 100 + '%'"
              [style.background]="'hsl(' + hsv().h + ', 100%, 50%)'"
              style="width:16px;height:16px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.35);transform:translate(-50%,-50%);top:50%;"
            ></div>
          </div>

          <!-- Hex + rgb readout (n1: swatchColor() replaces removed hexReadout()) -->
          <div class="mt-[13px] flex items-center justify-between font-mono text-[11.5px]">
            <span class="text-foreground">{{ swatchColor() }}</span>
            <span class="text-muted-foreground">{{ rgbReadout() }}</span>
          </div>

          <!-- HEX/RGB format toggle — advanced only -->
          @if (variant() === 'advanced') {
            <div class="bg-muted mt-[13px] flex gap-1 rounded-[9px] p-[3px]">
              <button
                type="button"
                class="flex-1 cursor-pointer rounded-[6px] border-none py-[6px] font-mono text-[12px] font-semibold transition-colors"
                [class]="
                  format() === 'hex'
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground bg-transparent'
                "
                (click)="setFormat('hex')"
              >
                HEX
              </button>
              <button
                type="button"
                class="flex-1 cursor-pointer rounded-[6px] border-none py-[6px] font-mono text-[12px] font-semibold transition-colors"
                [class]="
                  format() === 'rgb'
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground bg-transparent'
                "
                (click)="setFormat('rgb')"
              >
                RGB
              </button>
            </div>
          }

          <div class="bg-border my-[13px] h-px"></div>

          <!-- Preset grid -->
          <div class="grid grid-cols-8 gap-[6px]">
            @for (preset of presets; track preset) {
              <button
                type="button"
                class="focus-visible:ring-ring aspect-square w-full cursor-pointer rounded-[6px] border-none p-0 transition-shadow focus-visible:ring-2 focus-visible:outline-none"
                [style.background]="preset"
                [style.box-shadow]="
                  selectedPreset() === preset
                    ? '0 0 0 2px var(--color-card, #fff), 0 0 0 4px var(--color-ring, #18181b)'
                    : 'inset 0 0 0 1px rgba(0,0,0,.12)'
                "
                [attr.title]="preset"
                [attr.aria-label]="preset"
                (click)="onPresetClick(preset)"
              ></button>
            }
          </div>
        </hlm-popover-content>
      </hlm-popover>
    }
  `,
})
export class ColorPicker {
  // ─── Inputs ────────────────────────────────────────────────────────────────

  /**
   * Current color value (`#RRGGBB` or `null`). A `model()` so the component
   * satisfies the structural `FormValueControl<string | null>` and binds via
   * `[formField]` (Signal Forms). The legacy `[value]` + `(valueChange)`
   * binding still works — a model is exactly that input/output pair.
   */
  readonly value = model<string | null>(null);

  /** Component variant: `'basic'` | `'selector'` (default) | `'advanced'`. */
  readonly variant = input<ColorPickerVariant>(VARIANT.SELECTOR);

  /** Disables the entire component. */
  readonly disabled = input<boolean>(false);

  /** Placeholder text for the text input. */
  readonly placeholder = input<string>('#000000');

  /**
   * Forwarded to the text input's `id` so an external `<label for>` can
   * target it (a11y — there is a `<label for>` in the app form).
   */
  readonly inputId = input<string | null>(null);

  private static _nextId = 0;

  /**
   * Stable per-instance fallback for the text input's `id`. The template
   * binds `[id]` unconditionally, and binding `undefined` would poison
   * BrnInput's auto-generated id down the host-directive chain, leaving
   * the DOM with the literal string `id="undefined"`.
   */
  protected readonly autoId = `au-color-picker-${++ColorPicker._nextId}`;

  /**
   * Error message shown below the field when the input is invalid.
   * Defaults to a Spanish fallback; pass a translated string from the host.
   */
  readonly errorMessage = input<string>('Introduce un código HEX válido.');

  // ─── Outputs ───────────────────────────────────────────────────────────────

  // ─── Internal state ────────────────────────────────────────────────────────

  /** Canonical color state in HSV (avoids round-trip drift during drag). */
  protected readonly hsv = signal<Hsv>(SWATCH_FALLBACK_HSV);

  /** Raw text as typed — always echoed back, never normalised. */
  protected readonly rawText = signal<string>('');

  /** Whether the text input is focused (drives focus-visible ring on the wrapper). */
  protected readonly focused = signal<boolean>(false);

  /**
   * `true` when 6+ chars have been typed but the parse fails.
   */
  protected readonly invalid = computed<boolean>(() => {
    const text = this.rawText();
    if (!text) {
      return false;
    }
    const stripped = text.startsWith('#') ? text.slice(1) : text;
    if (stripped.length < 6) {
      return false;
    }
    return parseAny(text) === null;
  });

  /** Format for the advanced variant text display: 'hex' | 'rgb'. */
  protected readonly format = signal<'hex' | 'rgb'>('hex');

  /** Whether the copy action just completed (transient, resets after COPY_RESET_MS). */
  protected readonly copied = signal<boolean>(false);

  // ─── Derived UI values ─────────────────────────────────────────────────────

  /**
   * CSS color for the swatch and hex readout — derived from HSV.
   * Unified: `hexReadout` was identical, removed per n1.
   */
  protected readonly swatchColor = computed<string>(() => hsvToHex(this.hsv()));

  /** Current color as `rgb(r, g, b)` (for readout display). */
  protected readonly rgbReadout = computed<string>(() => hsvToRgbString(this.hsv()));

  /** WCAG aria-valuetext for the sat/brightness 2-D slider (M3). */
  protected readonly satValueText = computed<string>(() => {
    const { s, v } = this.hsv();
    return `Saturación ${s}%, brillo ${v}%, ${this.swatchColor()}`;
  });

  /** WCAG aria-valuetext for the hue slider (M3). */
  protected readonly hueValueText = computed<string>(() => `Tono ${this.hsv().h}°`);

  /** Currently selected preset (matches the computed hex from HSV). */
  protected readonly selectedPreset = computed<string>(() => hsvToHex(this.hsv()).toUpperCase());

  /**
   * Residual classes applied to the hlm-input-group host.
   *
   * Spartan now owns: base border, focus-within ring on the inner input,
   * error border + ring (via data-matches-spartan-invalid on the input),
   * and addon disabled-opacity.
   *
   * We still need:
   * - disabled: bg-muted + cursor-not-allowed on the group itself (Spartan
   *   only dims addons via group-data-[disabled], not the group host).
   * - popover-open ring: when the popover is open the inner input loses
   *   focus-visible, so focus-within does not fire. We replicate the
   *   Spartan focus ring classes (border-ring + ring-ring/50 + ring-[3px])
   *   while the popover is open.
   * - hover border tweak: dropped — the group's own border-input default
   *   and Spartan's focus transition are sufficient; the color-mix hover
   *   would fight with the primitive's border handling.
   */
  protected readonly fieldClass = computed<string>(() => {
    if (this.disabled()) {
      return 'bg-muted cursor-not-allowed opacity-55';
    }
    if (this.focused()) {
      if (this.invalid()) {
        return 'border-destructive ring-destructive/20 dark:ring-destructive/40 ring-[3px]';
      }
      return 'border-ring ring-ring/50 ring-[3px]';
    }
    return '';
  });

  // ─── Static data ───────────────────────────────────────────────────────────

  /** The 16 preset color swatches (from the handoff). */
  protected readonly presets = PRESETS;

  // ─── Private ───────────────────────────────────────────────────────────────

  private _drag: DragState | null = null;
  private _copyTimeout: ReturnType<typeof setTimeout> | null = null;

  /**
   * Tracks the last value pushed via `value.set(...)`.
   * When the model echoes that exact string back through its input side
   * (re-entrant binding — a form doing `setValue` after the change emits),
   * the effect skips the rawText update so the user's typed text is preserved.
   */
  private _lastEmitted: string | null = null;

  private readonly _document = inject(DOCUMENT);
  private readonly _destroyRef = inject(DestroyRef);

  // ─── Lifecycle ─────────────────────────────────────────────────────────────

  constructor() {
    effect(() => {
      const incoming = this.value();
      const normalized = parseHex(incoming ?? '');

      if (normalized !== null) {
        const rgb = hexToRgb(normalized) as Rgb;
        this.hsv.set(rgbToHsv(rgb.r, rgb.g, rgb.b));

        // Skip rawText update ONLY for the immediate re-entrant echo: the form
        // doing setValue($event) right after the component called value.set().
        // The guard is ONE-SHOT — clear it after consuming the echo so that a
        // subsequent form.reset() to the same canonical value is treated as a
        // legitimate external set and does resync rawText.
        const isReentrantEcho = incoming === this._lastEmitted;
        this._lastEmitted = null;
        if (!isReentrantEcho) {
          this.rawText.set(normalized);
        }
      } else if (!incoming) {
        this._lastEmitted = null;
        this.hsv.set(SWATCH_FALLBACK_HSV);
        this.rawText.set('');
      }
    });

    this._destroyRef.onDestroy(() => {
      this._endDrag();
      if (this._copyTimeout !== null) {
        clearTimeout(this._copyTimeout);
      }
    });
  }

  // ─── Text input handlers ──────────────────────────────────────────────────

  /** Called on every keystroke. Parses and emits if valid; always updates rawText. */
  protected onTextInput(raw: string): void {
    this.rawText.set(raw);

    // Try exact hex parse first — preserves the original value without round-trip drift.
    const exactHex = parseHex(raw);
    if (exactHex !== null) {
      const rgb = hexToRgb(exactHex) as Rgb;
      this.hsv.set(rgbToHsv(rgb.r, rgb.g, rgb.b));
      this._lastEmitted = exactHex;
      this.value.set(exactHex);
      return;
    }

    // Fall back to parseAny (rgb triplets, etc.) — goes via HSV
    const rgb = parseAny(raw);
    if (rgb !== null) {
      this.hsv.set(rgbToHsv(rgb.r, rgb.g, rgb.b));
      const hex = hsvToHex(this.hsv());
      this._lastEmitted = hex;
      this.value.set(hex);
    }
  }

  // ─── Preset handler ───────────────────────────────────────────────────────

  /** Sets the color from a preset hex string and emits. */
  protected onPresetClick(preset: string): void {
    // Preset values are exact hex literals — emit them directly to avoid round-trip drift.
    const normalized = parseHex(preset) as string;
    const rgb = hexToRgb(normalized) as Rgb;
    this.hsv.set(rgbToHsv(rgb.r, rgb.g, rgb.b));
    this.rawText.set(this._displayText(normalized));
    this._lastEmitted = normalized;
    this.value.set(normalized);
  }

  // ─── Format toggle (advanced) ────────────────────────────────────────────

  /** Switches between 'hex' and 'rgb' display format (advanced variant). */
  protected setFormat(newFormat: 'hex' | 'rgb'): void {
    this.format.set(newFormat);
    const hex = hsvToHex(this.hsv());
    this.rawText.set(newFormat === 'rgb' ? hsvToRgbString(this.hsv()) : hex);
  }

  // ─── Copy handler (advanced) ──────────────────────────────────────────────

  /** Copies the current text value to clipboard and shows a check icon briefly. */
  protected onCopy(): void {
    const val = this.rawText();
    if (this._document.defaultView?.navigator?.clipboard) {
      void this._document.defaultView.navigator.clipboard.writeText(val);
    }
    this.copied.set(true);
    if (this._copyTimeout !== null) {
      clearTimeout(this._copyTimeout);
    }
    this._copyTimeout = setTimeout(() => {
      this.copied.set(false);
    }, COPY_RESET_MS);
  }

  // ─── Drag: saturation/brightness box ────────────────────────────────────

  /** Initiates a sat/brightness drag on pointerdown. */
  protected onSatPointerDown(event: PointerEvent, element: HTMLElement): void {
    event.preventDefault();
    this._drag = { type: 'sat', rect: element.getBoundingClientRect() };
    this._addDragListeners();
    this._onSatMove(event);
  }

  /** Keyboard control for the sat box (arrows adjust saturation and value). */
  protected onSatKeydown(event: KeyboardEvent): void {
    const current = this.hsv();
    let { s, v } = current;
    const step = 2;

    switch (event.key) {
      case 'ArrowRight':
        s = Math.min(100, s + step);
        break;
      case 'ArrowLeft':
        s = Math.max(0, s - step);
        break;
      case 'ArrowUp':
        v = Math.min(100, v + step);
        break;
      case 'ArrowDown':
        v = Math.max(0, v - step);
        break;
      default:
        return;
    }

    event.preventDefault();
    this._updateHsv({ ...current, s, v });
  }

  // ─── Drag: hue slider ────────────────────────────────────────────────────

  /** Initiates a hue drag on pointerdown. */
  protected onHuePointerDown(event: PointerEvent, element: HTMLElement): void {
    event.preventDefault();
    this._drag = { type: 'hue', rect: element.getBoundingClientRect() };
    this._addDragListeners();
    this._onHueMove(event);
  }

  /** Keyboard control for the hue slider (arrows adjust hue). */
  protected onHueKeydown(event: KeyboardEvent): void {
    const current = this.hsv();
    let { h } = current;
    const step = 3;

    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        h = Math.min(360, h + step);
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        h = Math.max(0, h - step);
        break;
      default:
        return;
    }

    event.preventDefault();
    this._updateHsv({ ...current, h });
  }

  // ─── Private: drag internals ─────────────────────────────────────────────

  private _addDragListeners(): void {
    this._document.addEventListener('pointermove', this._onDragMove);
    this._document.addEventListener('pointerup', this._onDragEnd);
  }

  private readonly _onDragMove = (event: PointerEvent): void => {
    if (this._drag === null) {
      return;
    }
    if (this._drag.type === 'sat') {
      this._onSatMove(event);
    } else {
      this._onHueMove(event);
    }
  };

  private _onSatMove(event: PointerEvent): void {
    if (this._drag === null) {
      return;
    }
    const { rect } = this._drag;
    const rawX = (event.clientX - rect.left) / rect.width;
    const rawY = (event.clientY - rect.top) / rect.height;
    const clampedX = Math.max(0, Math.min(1, rawX));
    const clampedY = Math.max(0, Math.min(1, rawY));

    this._updateHsv({
      ...this.hsv(),
      s: Math.round(clampedX * 100),
      v: Math.round((1 - clampedY) * 100),
    });
  }

  private _onHueMove(event: PointerEvent): void {
    if (this._drag === null) {
      return;
    }
    const { rect } = this._drag;
    const rawX = (event.clientX - rect.left) / rect.width;
    const clamped = Math.max(0, Math.min(1, rawX));

    this._updateHsv({
      ...this.hsv(),
      h: Math.round(clamped * 360),
    });
  }

  private readonly _onDragEnd = (): void => {
    this._endDrag();
  };

  private _endDrag(): void {
    this._drag = null;
    this._document.removeEventListener('pointermove', this._onDragMove);
    this._document.removeEventListener('pointerup', this._onDragEnd);
  }

  /** Commits a new HSV value: updates state, syncs rawText, emits. */
  private _updateHsv(newHsv: Hsv): void {
    this.hsv.set(newHsv);
    const hex = hsvToHex(newHsv);
    this.rawText.set(this._displayText(hex));
    this._lastEmitted = hex;
    this.value.set(hex);
  }

  /** Returns the text to display based on the current format (advanced) or hex (others). */
  private _displayText(hex: string): string {
    if (this.variant() === VARIANT.ADVANCED && this.format() === 'rgb') {
      return hsvToRgbString(this.hsv());
    }
    return hex;
  }
}

export const ColorPickerImports = [ColorPicker] as const;
