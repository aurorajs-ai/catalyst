# Handoff: Color Picker Input (Spartan UI / Angular)

## Overview
A form input for picking a color. Visually it is a Spartan **input** field with a **color preview swatch on the left**, a monospace HEX/RGB text value, and (in two of the three variants) a **popover** containing a saturation/brightness area, a hue slider, a format toggle, and a grid of preset swatches. It ships in three escalating variants plus a documented set of states (default, hover, focus/open, disabled, error).

## About the Design Files
The file in this bundle — `Color Picker Input.dc.html` — is a **design reference built in HTML**. It is a prototype showing the intended look and behavior, **not production code to copy directly**. Your task is to **recreate it in your Angular + Spartan UI codebase** using Spartan's existing primitives (`hlm*` directives, `brn-*` headless components) and your Tailwind theme tokens. Spartan does **not** ship a color-picker component, so this is a *composition* of existing primitives plus a small amount of custom HSV math.

## Fidelity
**High-fidelity.** Colors, spacing, radii, typography and interactions are final. Recreate pixel-for-pixel using Spartan/Tailwind tokens (don't hardcode the hex values below if your theme already defines them — map to the token instead).

## How it maps to Spartan UI

| Design piece | Spartan / Angular primitive |
|---|---|
| The field container (border, ring, height) | `<input hlmInput>` styling — but since we need a swatch + input + buttons in one box, wrap them: build a `<div>` with the same classes Spartan applies to `hlmInput` (`flex h-9 w-full rounded-md border border-input bg-transparent px-3 ... focus-within:ring-2 focus-within:ring-ring`) and put a borderless `<input>` inside. Use `focus-within:` so the whole box gets the ring. |
| Text value | plain `<input>` (no border, `bg-transparent outline-none`), `font-mono text-sm` |
| Label | `<label hlmLabel>` |
| Swatch / open trigger | `<button hlmBtn variant="ghost" size="icon">` or a bare button styled as a rounded swatch |
| Popover (variants 2 & 3) | `<brn-popover>` + `<div hlmPopoverContent>` (or `<hlm-popover-content>`), trigger via `brnPopoverTrigger` |
| HEX/RGB toggle (variant 3) | `<brn-toggle-group hlm>` / `hlm-tabs`, or a small segmented control with `hlmBtn` ghost buttons |
| Copy button (variant 3) | `<button hlmBtn variant="ghost" size="icon">` with lucide `Copy`/`Check` icons (`@spartan-ng/ui-icon-helm` + lucide) |
| Error message | `<p class="text-sm text-destructive">` |
| Icons | lucide-angular (`lucideChevronDown`, `lucideCopy`, `lucideCheck`, `lucideCircleAlert`, `lucideSun`, `lucideMoon`) |

Recommended file location (matches Spartan conventions):
```
libs/ui/color-picker/
  helm/src/lib/
    hlm-color-picker.component.ts      // the field + preview + (optional) popover
    hlm-color-picker-content.ts        // sat/hue/presets UI
    color-utils.ts                     // hsv/rgb/hex conversion (see below)
    index.ts
```
If you don't have a Nx `libs/ui` setup, a single standalone component `color-picker.component.ts` is fine.

## Screens / Views

### Variant 01 — "Básico"
- **Purpose:** text-only HEX entry with a live preview swatch. No popover.
- **Layout:** label, then a field row: `[ swatch 22×22 ] [ input flex-1 ] `. Height 38px (`h-9` in Tailwind ≈ 36px; this mock uses 38 — use `h-9` or a custom `h-[38px]`). Field padding `0 10px`, `gap 8px`, radius 8px (`rounded-md`).
- **Behavior:** typing updates the swatch live; if 6+ chars don't parse as a valid HEX, show error border + "Introduce un código HEX válido."

### Variant 02 — "Con selector"
- Field row: `[ swatch-button ] [ input flex-1 ] [ chevron-button ]`.
- Clicking the swatch or chevron opens a **popover** (250px wide, `rounded-[13px]`, `p-3.5`, shadow `0 12px 32px -10px rgba(0,0,0,.45)`):
  - Saturation/brightness box: 148px tall, `rounded-[9px]`, `cursor-crosshair`. Background = `hsl(H,100%,50%)` with a white→transparent gradient (left→right) and a transparent→black gradient (top→bottom) stacked on top. Draggable thumb (14px circle, white border).
  - Hue slider: 14px tall pill, full rainbow gradient, draggable 16px thumb.
  - A row showing current `{HEX}` and `{rgb(r, g, b)}` in `font-mono text-xs`.
  - Divider, then an 8-column preset grid (16 swatches). Selected preset gets a double ring.

### Variant 03 — "Avanzado"
- Like 02 but the trailing button is a **copy** button (clipboard → check icon for ~1.3s), and the popover adds a **HEX / RGB segmented toggle** above the divider that changes how the value is written into the input.

### States (documented row)
- **Default:** `border-input`.
- **Hover:** border lightens toward ring (`border-color: color-mix(in srgb, var(--ring) 45%, var(--input))`).
- **Focus / Open:** `border-ring` + `ring-2 ring-ring/28` (`focus-within:ring-2`).
- **Disabled:** `bg-muted opacity-55 cursor-not-allowed`, muted text.
- **Error:** `border-destructive` + `ring-2 ring-destructive/26`, destructive text + helper message.

## Interactions & Behavior
- **Text input → color:** parse on every keystroke. Accept `#RRGGBB` (with/without `#`) and `r, g, b` triplets. Only update the swatch/HSV state when the parse succeeds; always echo the raw typed text back into the input.
- **Sat/brightness drag:** pointerdown on the box starts a drag; track `pointermove`/`pointerup` on `window`. `s = x/width*100`, `v = (1 - y/height)*100`, clamped 0–100.
- **Hue drag:** same pattern; `h = x/width*360`, clamped 0–360.
- **Preset click:** sets color from the preset hex.
- **Format toggle (v3):** switches the input's written value between `#RRGGBB` and `rgb(r, g, b)`.
- **Copy (v3):** `navigator.clipboard.writeText(value)`, swap icon to a green check for 1300ms.
- **Popover dismiss:** click-outside closes (Spartan's `brn-popover` handles this for you — drop the manual overlay the HTML mock uses).
- **Animation:** popover entry `pop-in` — `opacity 0→1`, `translateY(-4px)→0`, `scale(.98)→1`, 140ms ease.

## State Management
Per instance:
- `value: string` — the raw text in the input.
- `hsv: { h, s, v }` — canonical color state (HSV avoids round-trip drift while dragging).
- `open: boolean` — popover state (delegate to `brn-popover` if you use it).
- `format: 'hex' | 'rgb'` (v3 only).
- `copied: boolean` (v3 only, transient).
- `invalid: boolean` — derived from parse result.

Emit a `(colorChange)` output (or implement `ControlValueAccessor` so it works with `ngModel` / Reactive Forms — recommended for a Spartan input).

## Design Tokens
These already exist in a Spartan/shadcn Tailwind theme — **use the token, not the literal**. Reference values (light → dark):

| Token | Light | Dark |
|---|---|---|
| `--background` | `#fafafa` | `#09090b` |
| `--card` | `#ffffff` | `#18181b` |
| `--foreground` | `#09090b` | `#fafafa` |
| `--muted` | `#f4f4f5` | `#27272a` |
| `--muted-foreground` | `#71717a` | `#a1a1aa` |
| `--border` | `#e4e4e7` | `#27272a` |
| `--input` | `#e4e4e7` | `#27272a` |
| `--ring` | `#18181b` | `#d4d4d8` |
| `--primary` | `#18181b` | `#fafafa` |
| `--destructive` | `#ef4444` | `#f87171` |

Other values:
- **Radius:** field `8px` (`rounded-md`), popover `13px`, swatches `6px`.
- **Field height:** `38px`. **Swatch:** `22×22`. **Sat box:** `148px` tall. **Hue:** `14px` tall. **Popover width:** `250px`.
- **Typography:** UI text `Geist` (use your existing sans). Color values `Geist Mono` / your `font-mono`, `13px`, `letter-spacing .03em`.
- **Shadow (popover):** `0 12px 32px -10px rgba(0,0,0,.45), 0 2px 8px rgba(0,0,0,.08)`.
- **Swatch inner ring:** `inset 0 0 0 1px rgba(0,0,0,.12)` (light) / `rgba(255,255,255,.18)` (dark).
- **Presets:** `#000000 #FFFFFF #EF4444 #F97316 #F59E0B #EAB308 #22C55E #10B981 #06B6D4 #3B82F6 #6366F1 #8B5CF6 #A855F7 #EC4899 #64748B #78716C`.

## Color math (port directly to `color-utils.ts`)
The HTML mock contains pure functions you can copy almost verbatim into TypeScript: `hsvToRgb`, `rgbToHsv`, `rgbToHex`, `hexToRgb`, `parseHex`, `parseAny`. They're framework-agnostic — lift them out of the `<script type="text/x-dc">` block at the bottom of `Color Picker Input.dc.html`.

## Files
- `Color Picker Input.dc.html` — the full interactive design reference (all 3 variants + states + light/dark toggle). Open it in a browser to interact. The logic class at the bottom documents exact behavior.

---

## Ready-to-paste prompt for Claude Code

> I'm using **Spartan UI** (`@spartan-ng/...`) on Angular with a shadcn-style Tailwind theme. Build a reusable **color picker input** component, located at `libs/ui/color-picker/` (or a standalone component if I have no Nx libs).
>
> Compose it from existing Spartan primitives — do **not** pull in a third-party color picker:
> - The field is a `flex` box styled like `hlmInput` (`h-9 rounded-md border border-input bg-transparent px-3 focus-within:ring-2 focus-within:ring-ring`) containing a left preview swatch (22×22, `rounded-[6px]`, inner 1px ring), a borderless `font-mono text-sm` `<input>`, and a trailing action button.
> - The popover uses `<brn-popover>` + `hlmPopoverContent`. Inside: a 148px saturation/brightness box (HSV), a 14px rainbow hue slider, a current HEX + rgb readout, a HEX/RGB segmented toggle, and an 8-col grid of 16 preset swatches.
> - Icons via lucide-angular (`lucideChevronDown`, `lucideCopy`, `lucideCheck`, `lucideCircleAlert`).
>
> Implement `ControlValueAccessor` so it works with Reactive Forms / `ngModel`, emitting `#RRGGBB`. Keep canonical state in HSV to avoid drag drift. Support a `format` input (`'hex' | 'rgb'`) and a `disabled` state. Drive all colors from my theme CSS variables (`--input`, `--border`, `--ring`, `--destructive`, `--muted`, `--card`, `--foreground`), never hardcoded.
>
> States to match: default, hover (border lightens toward ring), focus/open (`border-ring` + `ring-2`), disabled (`bg-muted opacity-55`), error (`border-destructive` + `ring-2 ring-destructive/30` + helper text).
>
> I'm attaching a high-fidelity HTML reference (`Color Picker Input.dc.html`). Match its layout, spacing, radii and the popover `pop-in` animation (140ms, fade + 4px rise + slight scale). Port the pure color-conversion functions from the `<script>` block at the bottom into a `color-utils.ts`.
