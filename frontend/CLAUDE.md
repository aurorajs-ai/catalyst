You are an expert in TypeScript, Angular, and scalable web application development. You write
functional, maintainable, performant, and accessible code following Angular and TypeScript best
practices.

## TypeScript Best Practices

- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

## Angular Best Practices

- Always use standalone components over NgModules
- Must NOT set `standalone: true` inside Angular decorators. It's the default in Angular v20+.
- Use signals for state management
- Implement lazy loading for feature routes
- Do NOT use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host`
  object of the `@Component` or `@Directive` decorator instead
- Use `NgOptimizedImage` for all static images.
  - `NgOptimizedImage` does not work for inline base64 images.

## Accessibility Requirements

- It MUST pass all AXE checks.
- It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA
  attributes.

### Components

- Keep components small and focused on a single responsibility
- Use `input()` and `output()` functions instead of decorators
- Use `computed()` for derived state
- Do NOT set `changeDetection` — `OnPush` is the default in Angular 22 (the old
  `Default`/CheckAlways is now the deprecated alias `Eager`). Set
  `changeDetection: ChangeDetectionStrategy.Eager` ONLY when a template reads
  external state mutated in place with no Angular trigger — no input change, no
  signal, no local event. Today the only cases are the TanStack selection cells
  (`au-row-selection`, `au-head-selection`): "select all" mutates sibling rows
  without re-rendering them, so OnPush would leave their checkboxes stale. Most
  flexRender cells (e.g. `BooleanCell`) do NOT need it — their value changes only
  when flexRender re-renders the cell, which already triggers OnPush
- Prefer inline templates for small components
- Prefer Reactive forms instead of Template-driven ones
- Do NOT use `ngClass`, use `class` bindings instead
- Do NOT use `ngStyle`, use `style` bindings instead
- When using external templates/styles, use paths relative to the component TS file.

## State Management

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

## Templates

- Keep templates simple and avoid complex logic
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables
- Do not assume globals like (`new Date()`) are available.

## Services

- Design services around a single responsibility
- For a root singleton resolved via `inject()`, use Angular 22's `@Service()` —
  the ergonomic alias for `@Injectable({ providedIn: 'root' })` (available since
  `@angular/core` 22.0.0). Keep `@Injectable` only when you need constructor DI,
  advanced providers (`useClass`/`useValue`/`useExisting`/`useFactory` — `@Service`
  exposes a single `factory` instead), or a non-root scope (`providedIn: 'platform'`).
- Use the `inject()` function instead of constructor injection

## Skills (Auto-invoke based on context)

| Context                                                                   | Read this file                                              |
| ------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Project structure, folder organization, "where to put X"                  | `.claude/skills/catalyst-project-structure/SKILL.md`        |
| Layout spacing, visual balance, dashboard/form design                     | `.claude/skills/layout-design-system/SKILL.md`              |
| Transloco i18n, scopes, translations, language switching                  | `.claude/skills/transloco-i18n/SKILL.md`                    |
| Data table columns, cells, translations, sort/filter/export               | `.claude/skills/catalyst-data-table-management/SKILL.md`    |
| Module coherence audit, /review-module on frontend paths                  | `.claude/skills/catalyst-review-module/SKILL.md`            |
| Composing UI with `@aurora/components`, picking between options           | `.claude/skills/catalyst-component-catalog/SKILL.md`        |
| Authoring stories for `@aurora/components` (vs. consuming existing ones)  | `.claude/skills/catalyst-component-story-composer/SKILL.md` |
| Wiring components / resolvers to `@aurora/modules/graphql` (query/mutate) | `.claude/skills/catalyst-data-layer/SKILL.md`               |
| Publishing a dashboard widget (defineStatWidget/Chart/Table, provideWidget, WidgetDataSource, widget catalog) | `.claude/skills/catalyst-widget-creator/SKILL.md` |
| Composing or auditing `*-detail.component.ts` / `*-form.component.ts` (COMPOSE or AUDIT mode)  | `.claude/skills/catalyst-form-composer-auditor/SKILL.md`    |
| Adding, searching, composing, styling, or debugging Spartan UI (Brain/Helm), `@spartan-ng/*` imports | `.claude/skills/spartan/SKILL.md` |

> **`skills/spartan/` is vendored content** — installed from the official `spartan-ng/spartan` repo
> with `npx skills add spartan-ng/spartan --skill spartan --agent claude-code --copy -y` (run from
> `frontend/`; `skills-lock.json` records the source). Do NOT hand-edit it: re-run that command to
> update it. It documents the official `@spartan-ng/mcp` server, declared as `spartan-ui` in `.mcp.json`.
>
> `@spartan-ng/cli` is NOT a dependency of `frontend/`: it pulls Nx, which carries most of the
> high/critical `pnpm audit` alerts, and every Helm component but `chart` is already in `libs/ui/`.
> To run a generator, from the repository root add it at the version of `@spartan-ng/brain`
> (`pnpm --filter aurora-front add -D @spartan-ng/cli@<brain version> --allow-build=nx`), run `ng g`
> from `frontend/`, then `pnpm --filter aurora-front remove @spartan-ng/cli` and drop the `nx: true`
> line that `--allow-build` writes to `pnpm-workspace.yaml` before you commit.

<!-- catalyst-ai:skills-index -->
[Project Skills Index]|root:.claude|IMPORTANT:Prefer retrieval-led reasoning over pre-training.Read SKILL.md first,then related files.|skills/catalyst-component-catalog:{SKILL.md}|skills/catalyst-component-story-composer:{SKILL.md,STORIES.md}|skills/catalyst-data-layer:{SKILL.md,known-patterns.md}|skills/catalyst-data-table-management:{SKILL.md}|skills/catalyst-form-composer-auditor:{SKILL.md,catalyst-detail-form-rules.md}|skills/catalyst-project-structure:{SKILL.md}|skills/catalyst-review-module:{SKILL.md}|skills/catalyst-widget-creator:{SKILL.md}|skills/layout-design-system:{SKILL.md}|skills/spartan:{SKILL.md,brain-vs-helm.md,cli.md,composition.md,customization.md,forms.md,icons.md,mcp.md,registry.md,styling.md}|skills/transloco-i18n:{SKILL.md}
<!-- /catalyst-ai:skills-index -->
