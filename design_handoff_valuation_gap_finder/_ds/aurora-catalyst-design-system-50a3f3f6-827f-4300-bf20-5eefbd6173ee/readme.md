# Aurora Catalyst — Design System

A design system for **Aurora Catalyst**, the administration platform built by
**Avvale**. Aurora Catalyst is an internal-facing control plane for identity,
access, integrations and background operations — an IAM / OAuth / SAP-integration
console. The UI is in **Spanish**, runs as an Angular single-page app, and is built
on **spartan-ng** (the Angular port of shadcn/ui, itself layered on Radix-style
primitives and Tailwind).

This project re-expresses that product as a portable, framework-agnostic design
system: CSS design tokens, a set of React UI primitives that mirror the product's
`hlm*` components, foundation specimen cards, and an interactive UI-kit recreation
of the real app.

---

## Sources

Everything here was reverse-engineered from real product material provided by the user:

- **Codebase** — `frontend/` (read-only mount): an Angular 22 app.
  - `frontend/src/styles.css` — the multi-theme token source (neutral, avvale, sap,
    modern-minimal, amber…). Our tokens are lifted verbatim from here.
  - `frontend/libs/ui/**` — the vendored spartan-ng component library (~55 families:
    `button`, `card`, `badge`, `input`, `table`, `dialog`, `sidebar`, …). Exact
    class strings (heights, paddings, radii) were copied from these directives.
  - `frontend/src/@aurora/**` — Aurora's own composite components (data-table, chart,
    search-select, password-strength…) and navigation data.
  - `frontend/public/i18n/**` — Spanish/English copy (drives the tone guide below).
  - `frontend/public/assets/avatar.png` — the only shipped raster asset (copied to `assets/`).
- **Screenshots** — `uploads/*.png`: sign-in, dashboard, Accounts/Applications/Shipments
  tables, create/edit forms, dialogs, queue manager. Used for high-level layout only;
  the codebase is the source of truth for component values.
- **Reference library** — [spartan-ng/spartan](https://github.com/spartan-ng/spartan):
  the upstream project the product's `libs/ui` is generated from. Browse it to
  understand the full primitive set, `brain` (behavior) vs `helm` (styling) split,
  and to pull any component we have not yet recreated.

> If you can open these sources, do — they let you build with far higher fidelity
> than the recreations alone.

---

## Content fundamentals

How Aurora Catalyst writes:

- **Language: Spanish (es).** UI strings are Spanish; some technical domain nouns stay
  in English by convention — `Accounts`, `Roles`, `Tenants`, `Scopes`, `Shipments`,
  `Access Tokens`, `Bounded contexts`, `HUB`. Don't translate these back and forth;
  match the product's mix (see `public/i18n/navigation/es.json`).
- **Voice: second person informal ("tú").** "Gestiona tu dashboard y sus widgets.",
  "Introduce tu correo electrónico para iniciar sesión", "Rellena la información de la cuenta."
  Instructions are imperative and short.
- **Casing: sentence case** everywhere — titles, buttons, labels. Not Title Case.
  ("Iniciar sesión", "Editar layout", "Nuevo Cuenta", "Gestor de colas".)
- **Page pattern:** an icon + `H1` title, then a one-line muted description below it
  ("Supervisa y administra las colas de trabajos en segundo plano.").
- **Buttons are verbs:** `Guardar`, `Cancelar`, `Crear`, `Volver`, `Exportar`,
  `Vincular`, `Actualizar`, `Reintentar fallidos`.
- **Confirmations** name the object and warn of permanence: "¿Estás seguro de que deseas
  eliminar \"{{name}}\"? Esta acción no se puede deshacer."
- **Status words:** `Éxito`, `Activa`, `Revocado`, `En espera`, `Fallidos`, `Completados`.
- **No emoji.** Meaning is carried by Lucide icons and colored badges, never emoji.
- **Numbers/tables:** dates as locale strings ("7/5/2026, 12:04:09 AM"); IDs and codes
  shown in the mono font.

---

## Visual foundations

- **Color.** Two shipped themes, both OKLCH:
  - **Base (`:root`) — neutral.** The look in the screenshots: **near-black primary**
    (`oklch(0.205 0 0)`) on white surfaces, neutral grays, and a **blue chart ramp**.
    This is the canonical Aurora Catalyst appearance.
  - **`.theme-avvale` — branded green/teal.** Avvale's brand palette: green primary
    (`oklch(0.6781 0.181 137.516)`), teal secondary. Apply the class on any wrapper.
  - Each theme has a `.dark` scope. Components read **semantic aliases only**
    (`--primary`, `--card`, `--border`, `--sidebar`…), so they work under either theme.
  - Status: destructive (red), success (green — the soft "Éxito" badge), warning (amber).
- **Type.** **Inter** for all UI (matches the product's branded themes and the
  screenshots), **JetBrains Mono** for code/IDs/payloads. Body default is **14px**
  (`--text-sm`); page titles 30px/700 with tight tracking; big stats 36px/700.
- **Spacing & shape.** 0.25rem base unit. Radius base 10px (8px in avvale): controls
  `rounded-md` (8px), cards `rounded-xl` (14px), badges/avatars fully round.
- **Elevation.** Deliberately soft. Cards use a **1px hairline ring (foreground/10)
  plus `shadow-xs`**, not heavy drop shadows. Dialogs get `shadow-lg`.
- **Surfaces / layout.** A fixed **256px sidebar** (its own `--sidebar-*` tokens) +
  a **52px top header** with breadcrumb and utility icons; content area with generous
  32px gutters. No full-bleed hero imagery — this is a dense admin tool. Backgrounds are
  flat solid surfaces; the only gradient is the decorative sign-in side panel.
- **Cards** = rounded-xl, hairline ring, soft shadow, 24px padding (16px for `size="sm"`
  stat cards). Composed from header/title/description/content/footer slots.
- **Tables** carry the product: muted medium-weight header row, hairline row dividers,
  hover highlight, chevron sort affordances, `⋯` ghost-icon row menus, and a footer with
  rows-per-page select + pager.
- **Motion.** Restrained. 120–180ms ease transitions on hover/background/color; buttons
  **dip 1px on press**; dialogs fade + pop (4px rise); skeletons/spinners respect
  `prefers-reduced-motion`. No bouncy or decorative looping animation.
- **Interaction states.** Hover = subtle background wash (`--muted`) or slight primary
  opacity drop; focus = **3px ring** in `--ring` + border color; disabled = 50% opacity,
  no pointer events; invalid = destructive border + ring.

---

## Iconography

- **Lucide** is the icon system (`@ng-icons/lucide` in the product). Line icons,
  **2px stroke**, ~16–18px in UI, ~22px in the brand mark.
- In this design system, HTML cards and the UI kit load Lucide from CDN
  (`unpkg.com/lucide`) and render `<i data-lucide="name">` / a small `Icon` helper.
  Real navigation icon names were taken from the codebase: `lucideLayoutDashboard`,
  `lucideBox` (HUB), `lucideShieldUser` (IAM), `lucideShieldEllipsis` (OAuth),
  `lucidePlugZap` (SAP), `lucideListTodo` (queues), `lucideChartBar` (reports),
  `lucidePackage` (Northwind), `lucideUsers`, `lucideTag`, etc.
- **No emoji, no custom pictograms.** Meaning comes from Lucide + colored `Badge`s.
- **Logo:** no dedicated logo asset ships in the sources. The product composes its mark
  from a **Lucide glyph on a primary-filled rounded square** next to an "Aurora Catalyst"
  wordmark — reproduced in `guidelines/brand-lockup.card.html`. Do **not** invent a logo;
  use the glyph-in-square lockup or plain wordmark.

---

## What's in here (index / manifest)

**Root**
- `styles.css` — the single entry point consumers link. `@import`s only.
- `tokens/` — `fonts.css`, `colors.css`, `typography.css`, `spacing.css`, `base.css`.
- `assets/` — `avatar.png` (the one shipped raster).
- `guidelines/` — foundation specimen cards (Colors, Type, Spacing, Brand).
- `components/` — reusable React primitives (below).
- `ui_kits/aurora-catalyst/` — interactive admin recreation.
- `SKILL.md` — Agent-Skills manifest for downloading/using this system elsewhere.

**Components** (`window.AuroraCatalystDesignSystem_50a3f3`), grouped — full coverage of
the product's 55 spartan-ng families:
- **forms/** — `Button`, `Input`, `Label`, `Checkbox`, `Switch`, `NativeSelect`, `Field`
- **forms-extended/** — `Textarea`, `RadioGroup`, `Slider`, `Toggle`, `ToggleGroup`,
  `ButtonGroup`, `InputGroup`, `InputOTP`
- **pickers/** — `Select`, `Combobox`, `Autocomplete`, `Calendar`, `DatePicker`
- **data-display/** — `Badge`, `Card` (+ `CardHeader`, `CardTitle`, `CardDescription`,
  `CardContent`, `CardFooter`), `Avatar`, `Separator`, `Skeleton`, `Table`
  (+ `TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell`)
- **feedback/** — `Dialog`, `Progress`, `Spinner`
- **panels/** — `Sheet`, `AlertDialog`, `Toast` + `Toaster` (sonner), `Alert`, `Empty`
- **overlays/** — `DropdownMenu`, `ContextMenu`, `Popover`, `Tooltip`, `HoverCard`,
  `Command`, `Menubar`
- **layout/** — `Accordion`, `Collapsible`, `Item`, `Kbd` + `KbdGroup`, `AspectRatio`,
  `ScrollArea`, `Resizable`, `Carousel`, `Typography`
- **navigation/** — `Breadcrumb`, `Tabs`
- **navigation-extended/** — `Pagination`, `TablePagination`, `NavigationMenu`, `Sidebar`

Each component directory has `<Name>.jsx`, `<Name>.d.ts`, `<Name>.prompt.md`, and a
`@dsCard`-tagged demo `.html`.

---

## Coverage & caveats

- **Fonts** are loaded from Google Fonts (Inter, JetBrains Mono) via `@import`, not
  bundled `@font-face` binaries. If Aurora ships licensed brand fonts, drop the files in
  and add `@font-face` rules — flag raised for the user.
- **Component coverage: all 55 spartan-ng families** in the product's `libs/ui` are
  recreated (some as composed APIs — e.g. `sonner` → `Toast`/`Toaster`, `toggle-group`
  folded into `Toggle.jsx`, `collapsible` into `Accordion.jsx`). The composite Aurora
  `@aurora/components` layer (rich TanStack `data-table`, ECharts `chart`, async
  `search-select`, `password-strength`) is approximated by the primitives + UI kit,
  not ported 1:1.
- **Two themes shipped** (neutral base + avvale); the other product themes (sap, sap-flat,
  modern-minimal, amber) were not ported.
