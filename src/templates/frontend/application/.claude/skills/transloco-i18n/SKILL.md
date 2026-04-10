---
name: transloco-i18n
description: >
  Transloco internationalization patterns for Aurora Catalyst. Covers scope loading (eager vs lazy),
  translation in wrapper vs leaf components, breadcrumb/sidebar patterns, and common pitfalls.
  Trigger: When adding translations, creating i18n files, using transloco in components, or
  debugging missing translation errors.
license: MIT
metadata:
  author: aurora
  version: '1.0'
---

## When to Use

- Adding or modifying translations (i18n JSON files)
- Using transloco in a new component
- Debugging "Missing translation" warnings
- Adding a new transloco scope
- Translating sidebar navigation, breadcrumbs, or layout elements
- Changing language switching behavior

---

## Scope Loading Strategy

### Eager Scopes (loaded at app startup)

Defined in `src/app/app.config.ts` via `provideAppInitializer`:

```typescript
provideAppInitializer(() => {
  const transloco = inject(TranslocoService);
  const lang = transloco.getDefaultLang();
  return lastValueFrom(forkJoin([
    transloco.load(lang),
    transloco.load(`navigation/${lang}`),
  ]));
})
```

- **Global scope** (`public/i18n/en.json`, `es.json`) — UI labels shared across all views
- **Navigation scope** (`public/i18n/navigation/`) — sidebar menu items, breadcrumb labels

**CRITICAL**: `transloco.load()` returns an Observable, NOT a Promise. Must use `forkJoin` +
`lastValueFrom` to convert for the initializer.

### Lazy Scopes (loaded on demand)

Each bounded context loads its scope via `provideTranslocoScope` in the component:

```typescript
@Component({
  providers: [provideTranslocoScope('iam')],
  template: `<ng-container *transloco="let t; scope: 'iam'">...</ng-container>`,
})
```

---

## File Structure

```
public/i18n/
├── en.json, es.json              ← Global (eager) — Cancel, Delete, Create, Validations, etc.
├── navigation/                   ← Navigation (eager) — sidebar items, breadcrumb labels
│   ├── en.json, es.json
├── iam/                          ← Bounded context (lazy) — entity-specific labels
│   ├── en.json, es.json
```

---

## Component Patterns

### RULE 1: Never use `*transloco` on elements with `<ng-content>`

The `*transloco` structural directive delays rendering until translations load. If placed on a
wrapper element, it blocks ALL child content from rendering.

**BAD** — blocks entire sidebar including `<ng-content>`:
```html
<div *transloco="let t" hlmSidebarWrapper>
  ...
  <ng-content />
</div>
```

**GOOD** — use `inject(TranslocoService)` + `translate()` in the class:
```typescript
export class AppSidebar {
  private readonly transloco = inject(TranslocoService);
  readonly label = signal(this.transloco.translate('navigation.Platform'));
}
```

### RULE 2: Never use `TranslocoPipe` without explicit scope

The pipe infers scope from dot-separated keys, causing 404 errors:
```html
<!-- BAD — tries to load /i18n/error/es.json -->
[label]="'Platform' | transloco"
```

### RULE 3: Use `selectTranslation()` to react to language changes in wrapper components

`langChanges$` emits BEFORE new language JSONs are loaded. `selectTranslation('scope')` emits
AFTER translations are available:

```typescript
// BAD — translates before new JSONs loaded
this.transloco.langChanges$.subscribe(() => {
  this.label.set(this.transloco.translate('navigation.Platform'));
});

// GOOD — waits for translations to be ready
this.transloco.selectTranslation('navigation').subscribe(() => {
  this.label.set(this.transloco.translate('navigation.Platform'));
});
```

### RULE 4: Leaf components use `*transloco` directive normally

Components that don't wrap `<ng-content>` can use the directive safely:
```html
<ng-container *transloco="let t; scope: 'iam'">
  <h1>{{ t('iam.tag.Title') }}</h1>
</ng-container>
```

### RULE 5: Breadcrumb pattern

`useBreadcrumbs` stores translation keys — the site-header translates them:

```typescript
// Component — just stores keys
private readonly breadcrumb = useBreadcrumbs([
  { translation: 'navigation.Tags', link: '/iam/tag' },
  { translation: 'Create' },
]);
```

```html
<!-- Site-header — translates with *transloco on the <nav> only -->
<nav *transloco="let t" hlmBreadcrumb>
  @for (crumb of breadcrumbs(); track $index) {
    <a>{{ t(crumb.translation) }}</a>
  }
</nav>
```

The site-header has `provideTranslocoScope('navigation')` so `t()` can resolve both global keys
(`Create`) and navigation keys (`navigation.Tags`).

---

## Sidebar Navigation Translation

The sidebar data stores `translation` keys:

```typescript
{
  title: 'Dashboard',
  translation: 'navigation.Dashboard',
  url: '/dashboard',
  icon: 'lucideLayoutDashboard',
}
```

`app-sidebar` translates them:
- **Initial render**: `translate()` synchronous (scopes loaded eagerly)
- **Language change**: `selectTranslation('navigation')` re-evaluates

---

## Gender-aware Translations

Spanish requires gender agreement. Use nested keys:

```json
{
  "Created": { "F": "Creada", "M": "Creado" },
  "New": { "F": "Nueva", "M": "Nuevo" }
}
```

Usage with composed translations:
```typescript
toast.success(`${t('Created.F')} ${t('Successfully')}`);
// → "Creada correctamente"
```

---

## Adding a New Scope

1. Create `public/i18n/{scope}/en.json` and `es.json`
2. If needed at app startup → add to `provideAppInitializer` in `app.config.ts`
3. If needed only in specific views → use `provideTranslocoScope('{scope}')` in the component

---

## Common Errors and Fixes

| Error | Cause | Fix |
|---|---|---|
| `Missing translation for 'X'` | Scope not loaded when `translate()` called | Use `selectTranslation('scope')` or load eagerly |
| `GET /i18n/error/es.json 404` | `TranslocoPipe` inferring scope from key | Don't use `TranslocoPipe` — use directive or `translate()` |
| Sidebar/layout not rendering | `*transloco` on element with `<ng-content>` | Use `translate()` in class instead |
| Translations not updating on lang change | Using `langChanges$` | Use `selectTranslation('scope')` instead |
