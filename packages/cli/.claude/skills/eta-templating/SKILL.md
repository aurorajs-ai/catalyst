---
name: eta-templating
description: >
  Expert Eta JS template authoring for Aurora code generation.
  Trigger: When writing, editing, or reviewing .eta templates for code generation.
license: MIT
metadata:
  author: aurora
  version: '1.0'
  auto_invoke: 'Writing .eta templates, editing templates, reviewing template output, code generation templates'
---

## When to Use

- Writing new `.eta` templates for backend or frontend code generation
- Editing existing templates in `packages/cli/src/templates/codegen/`
- Debugging template output (extra blank lines, wrong indentation, misplaced whitespace)
- Reviewing generated code for formatting issues traceable to template problems
- Creating partials in `packages/cli/src/templates/codegen/partials/`

---

## Obsession: Clean Output

The **#1 priority** is that generated code has ZERO unnecessary blank lines or whitespace. Every single `<%` tag must be evaluated for its whitespace impact. Generated TypeScript/Angular must look hand-written — never machine-generated.

---

## Eta Tag Reference

| Tag                 | Name               | Purpose                                  | Whitespace Effect                               |
| ------------------- | ------------------ | ---------------------------------------- | ----------------------------------------------- |
| `<%= expr %>`       | Interpolate        | Output expression (escaped)              | Preserves surrounding whitespace                |
| `<%~ expr %>`       | Raw output         | Output without escaping / render helpers | Preserves surrounding whitespace                |
| `<% code %>`        | Execute            | Run JS (if/for/let)                      | **Leaves the line it occupies as a blank line** |
| `<%_ code _%>`      | Slurp              | Run JS, trim ALL surrounding whitespace  | **Removes the entire line**                     |
| `<% code -%>`       | Newline-trim right | Run JS, trim trailing newline            | Removes newline after tag                       |
| `<%- code %>`       | Newline-trim left  | Run JS, trim preceding newline           | Removes newline before tag                      |
| `<%/* comment */%>` | Comment            | Ignored by engine                        | **Leaves a blank line**                         |

### Aurora Eta Configuration

```typescript
const eta = new Eta({
  autoEscape: false, // generating code, not HTML
  autoTrim: false, // ALL whitespace preserved — you control it manually
  views: TEMPLATES_DIR,
});
```

`autoTrim: false` means **every tag is responsible for its own whitespace**. There is no safety net.

---

## Critical Rules

### Rule 1: Variable Declarations — ALWAYS Use `<%_ _%>` (Slurp)

Variable setup must produce ZERO output lines.

```eta
<%/* CORRECT */%>
<%_ let importsArray = [
    { items: 'Injectable', path: '@nestjs/common' },
]; _%>

<%/* WRONG — leaves blank line */%>
<% let importsArray = [
    { items: 'Injectable', path: '@nestjs/common' },
]; %>
```

### Rule 2: Control-Only Lines (if/for/closing braces) — Use `<% -%>` or `<%_ _%>`

Lines that ONLY contain logic (no output) must not produce blank lines.

```eta
<%/* CORRECT — no blank lines in output */%>
<% for (const prop of properties) { -%>
    @ApiProperty()
    <%= it.fmt.toCamelCase(prop.name) %>: string;
<% } -%>

<%/* WRONG — blank lines before/after each property */%>
<% for (const prop of properties) { %>
    @ApiProperty()
    <%= it.fmt.toCamelCase(prop.name) %>: string;
<% } %>
```

### Rule 3: Conditional Push to Arrays — Use `<%_ _%>`

Mutations inside conditionals must be invisible in output.

```eta
<%/* CORRECT */%>
<% for (const prop of it.filters.getEnumProperties(properties)) { -%>
<%_ importsArray.push({
    items: `${it.schema.aggregateName}${it.fmt.toPascalCase(prop.name)}`,
    path: '@api/graphql',
}); _%>
<% } -%>

<%/* WRONG — blank lines per iteration */%>
<% for (const prop of it.filters.getEnumProperties(properties)) { %>
<%_ importsArray.push({
    items: `${it.schema.aggregateName}${it.fmt.toPascalCase(prop.name)}`,
    path: '@api/graphql',
}); _%>
<% } %>
```

### Rule 4: Comments — Use `<%/* */%>` on Same Line or with Trim

Comments produce blank lines unless handled.

```eta
<%/* CORRECT — comment on a slurped line */%>
<%_ /* ONE TO ONE Relationship */ _%>

<%/* ACCEPTABLE — comment before a control line that already trims */%>
<%/* ONE TO ONE Relationship */%>
<% for (const prop of oneToOneProps) { -%>
```

### Rule 4b: NO quotes inside `//` comments in JS blocks — Eta's parser breaks

Eta's tag scanner recognizes JS strings and `/* */` comments, but NOT `//` line
comments. Inside a `<%_ ... _%>` or `<% ... %>` block, an apostrophe (or `"` or
backtick) in a `//` comment opens a phantom string. The failure is
non-deterministic from the author's point of view:

- Second quote on the SAME line → closes the phantom string → parses by luck.
- A later real string literal in the block → re-balances → parses by luck.
- Otherwise → `EtaParser Error: Bad template syntax — unclosed string`.

"Parses by luck" is a landmine: editing unrelated code below the comment can
shift the balance and break the template with a baffling error.

```eta
<%/* WRONG — apostrophe in a // comment inside a JS block */%>
<%_
  // the target's table is imported here
  const x = 1;
_%>

<%/* CORRECT — /* */ comments are parser-safe (apostrophes and backticks OK) */%>
<%_
  /* the target's table — even `backticks` are fine here */
  const x = 1;
_%>
```

Rule of thumb: inside eta JS blocks, write comments as `/* */`, or keep `//`
comments free of `'`, `"`, and backticks. `//` comments in the OUTPUT portion
of the template (emitted into generated code) are plain text to Eta — safe.

### Rule 4c: NO backtick, `${`, or unescaped `\` in OUTPUT that lands inside a host template literal

Rule 4b is about the template's own SOURCE (Eta's parser). This rule is its
OUTPUT-side twin: a partial's rendered OUTPUT can still break the file it is
rendered INTO, when that file wraps the partial's output inside a JS/TS
`` template: `...` `` literal (an Angular `@Component({ template: \`...\` })`,
for instance). A literal backtick, an unescaped `${`, or a trailing `\` in the
OUTPUT — even inside an HTML comment — closes or corrupts that literal early.
The emitted `.ts` file is then a `SyntaxError`, the generation aborts mid-run,
and **everything queued after the crash point is silently never written** —
there is no partial-failure recovery in the write pipeline.

Measured: `partials/fields/boolean-field.eta` rendered an HTML comment quoting
an HTML attribute as `` `for` `` (backticks, for emphasis) directly inside the
host component's `template: \`...\`` literal. Every module with a `boolean`
property aborted generation with `SyntaxError: ',' expected.` at that exact
line, and every file queued after it in the run was never regenerated
(`harden-generator-emission-contract`, Defect A).

```eta
<%/* WRONG — backticks inside an HTML comment that lands in a template: `...` literal */%>
<!-- No `for` on the label: ... -->

<%/* CORRECT — same information, no backtick */%>
<!-- No 'for' on the label: ... -->
```

Rule of thumb: before writing ANY comment or string into a partial's OUTPUT,
ask what host literal it renders into. A partial under
`frontend/module/**/features/` almost always renders into a component's
`template: \`...\`` — quote with `'` there, never `` ` ``, and never emit a
bare `${` or a trailing unescaped `\`. Prefer asserting the render **parses**
(e.g. `ts.transpileModule` with `reportDiagnostics: true`) over asserting the
absence of one specific character — a template that swaps the backtick for
`${` still breaks the same way, and a parse check catches the whole class
where a character check catches only the one incident already fixed.

### Rule 5: Inline Output — No Trim Tags

When the tag is embedded inline within output text, use plain `<%= %>`.

```eta
<%/* CORRECT */%>
    private readonly repository: <%= it.fmt.toPascalCase(bc) %>I<%= it.fmt.toPascalCase(mod) %>Repository,

<%/* WRONG — slurp eats surrounding content */%>
    private readonly repository: <%_= it.fmt.toPascalCase(bc) _%>I<%_= it.fmt.toPascalCase(mod) _%>Repository,
```

### Rule 6: Intentional Blank Lines in Output — Use Empty Lines Between Output Blocks

A blank line in the template between two OUTPUT lines produces a blank line in the output. This is intentional and desired for readability.

```eta
<%/* CORRECT — one blank line separates properties in output */%>
    @ApiProperty({ type: String })
    name: string;

    @ApiProperty({ type: Number })
    age: number;
```

### Rule 7: Conditional Output Blocks — Trim the Logic, Keep the Content

```eta
<%/* CORRECT — only the output lines appear */%>
<% if (it.isI18n) { -%>
    @ColumnConfigAction,
<% } -%>

<%/* WRONG — extra blank lines around the output */%>
<% if (it.isI18n) { %>
    @ColumnConfigAction,
<% } %>
```

---

## Template Data Object (`it`)

Templates receive data via the `it` variable with these namespaces:

| Namespace             | Purpose                                       | Example                                  |
| --------------------- | --------------------------------------------- | ---------------------------------------- |
| `it.schema`           | Module schema (properties, names, config)     | `it.schema.aggregateProperties`          |
| `it.filters`          | Property filtering functions                  | `it.filters.getEnumProperties(props)`    |
| `it.mappers`          | Type mapping functions                        | `it.mappers.getDrizzleColumn(prop)`      |
| `it.predicates`       | Boolean checks on properties                  | `it.predicates.isRelationship(prop)`     |
| `it.fmt`              | String formatting utilities                   | `it.fmt.toPascalCase(name)`              |
| `it.config`           | Constants and configuration                   | `it.config.APP_CONTAINER`                |
| `it.gen`              | Code generation helpers (closures)            | `it.gen.importManager({ imports })`      |
| `it.mock`             | Mock data generator                           | `it.mock.mocker({ property, type })`     |
| `it.allow`            | Path/operation allowlist checks               | `it.allow.isAllowPath(...)`              |
| `it.additionalApi`    | Additional API helpers                        | `it.additionalApi.*`                     |
| `it.uuid`             | UUID generator (v4 random / v5 deterministic) | `it.uuid()` or `it.uuid(bc, mod, label)` |
| `it.isI18n`           | Whether module has i18n properties            | `it.isI18n`                              |
| `it.propertyType`     | Property type enum                            | `it.propertyType.ENUM`                   |
| `it.relationshipType` | Relationship type enum                        | `it.relationshipType.MANY_TO_MANY`       |

---

## Common Template Patterns

### Pattern 1: Import Array + importManager

The standard pattern for generating TypeScript imports:

```eta
<%_ let importsArray = [
    { items: 'Injectable', path: '@nestjs/common' },
    { items: ['QueryStatement'], path: it.config.auroraCorePackage },
]; _%>
<% for (const prop of it.filters.getEnumProperties(it.schema.aggregateProperties)) { -%>
<%_ importsArray.push({
    items: `${it.schema.aggregateName}${it.fmt.toPascalCase(prop.name)}`,
    path: '@api/graphql',
}); _%>
<% } -%>
<%~ it.gen.importManager({ imports: importsArray }) %>
```

Key points:

- `<%_ _%>` for array declaration and `.push()` calls
- `<% -%>` for `for`/`if` control lines
- `<%~ %>` for `importManager` (renders raw multi-line output)

### Pattern 2: Conditional Class Members

```eta
export class <%= it.fmt.toPascalCase(bc) %><%= it.fmt.toPascalCase(mod) %>Service
{
    constructor(
        private readonly repository: <%= it.fmt.toPascalCase(bc) %>I<%= it.fmt.toPascalCase(mod) %>Repository,
<% if (it.isI18n) { -%>
        private readonly repositoryI18n: <%= it.fmt.toPascalCase(bc) %>I<%= it.fmt.toPascalCase(mod) %>I18nRepository,
<% } -%>
    ) {}
}
```

### Pattern 3: Loop with Separator (Comma-Separated)

```eta
<%/* Inline loop — no newlines between items */%>
[<% for (let i = 0; i < items.length; i++) { -%>
'<%= items[i] %>'<%= i < items.length - 1 ? ', ' : '' -%>
<% } -%>]
```

### Pattern 4: Include Partials

```eta
<%~ include('/partials/declare-i18n-repository', { ...it }) %>
<%~ include('/partials/inputs/varchar-input', { ...it, property: prop }) %>
```

- Path starts with `/` (relative to `views` root = `packages/cli/src/templates/codegen/`)
- Always spread `{ ...it }` to pass full context
- Add extra data as needed: `{ ...it, property: prop }`

### Pattern 5: Property Iteration with Type Dispatch

```eta
<% for (const prop of it.filters.getDtoProperties(it.schema.aggregateProperties)) { -%>
<% if (it.filters.isAllowProperty(it.schema.moduleName, prop)) { -%>
<% if (prop.relationship?.type === it.relationshipType.MANY_TO_ONE) { -%>
    <%/* many-to-one specific output */%>
<% } else if (prop.type === it.propertyType.ENUM) { -%>
    <%/* enum specific output */%>
<% } else { -%>
    <%/* default property output */%>
<% } -%>
<% } -%>
<% } -%>
```

---

## Directory Structure

```
packages/cli/src/templates/codegen/
  backend/
    @app/__module_name__/          # Domain layer (services, aggregates, repos)
    @api/__module_name__/          # API layer (controllers, resolvers, DTOs)
    additional-@api/__module_name__/ # Custom API endpoints
    bounded-context/               # BC-level files (seeds, modules)
    test/acceptance/               # E2E test templates
    types/enum/                    # GraphQL enum type templates
    postman/                       # Postman collection templates
  frontend/
    module/__module_name__/        # Angular components, services, GraphQL
    module-translations/           # i18n JSON files
  partials/                        # Reusable fragments
    inputs/                        # Form input partials (varchar, int, enum...)
    relationships/                 # Relationship web component partials
```

File naming: `__bounded_context_name__` and `__module_name__` are replaced at runtime with kebab-case values.

---

## Whitespace Debugging Checklist

When generated output has unwanted blank lines:

1. **Find the blank line** in the output — note its position relative to known content
2. **Locate the template region** producing that area
3. **Check every `<% %>` tag** in that region:
   - Is it a control-only line (if/for/})? Add `-%>` or use `<%_ _%>`
   - Is it a variable mutation? Use `<%_ _%>`
   - Is it a comment `<%/* */%>`? It produces a blank line — use `<%_ /* */ _%>` instead
4. **Verify the fix** — rebuild and regenerate, check the exact output

### Quick Diagnostic

```bash
# Generate a module and inspect output for blank lines
./bin/dev.js load back module --name=iam/account --target=backend --verbose

# Diff generated file against expected output
diff generated-file.ts expected-file.ts
```

---

## Anti-Patterns

### Never: Mixing Trim Directions Incorrectly

```eta
<%/* WRONG — double-trims eat output content */%>
<%_ if (condition) { _%>
    content here
<%_ } _%>
<%/* Result: "content here" is glued to previous/next line */%>

<%/* CORRECT — trim only the control lines */%>
<% if (condition) { -%>
    content here
<% } -%>
```

### Never: Using `<%= %>` for Multi-Line Helpers

```eta
<%/* WRONG — importManager output gets escaped */%>
<%= it.gen.importManager({ imports: importsArray }) %>

<%/* CORRECT — raw output for multi-line helpers */%>
<%~ it.gen.importManager({ imports: importsArray }) %>
```

### Never: Leaving `<% %>` on Its Own Line Without Trim

```eta
<%/* WRONG — every one of these produces a blank line */%>
<% if (a) { %>
<% if (b) { %>
    output
<% } %>
<% } %>
<%/* Result: 2 blank lines before output, 2 after */%>

<%/* CORRECT */%>
<% if (a) { -%>
<% if (b) { -%>
    output
<% } -%>
<% } -%>
```

---

## Trim Tag Decision Tree

```
Is this line ONLY control flow (if/for/else/})?
  YES → Use <% code -%>
  NO  ↓

Is this line a variable declaration or .push()?
  YES → Use <%_ code _%>
  NO  ↓

Is this line inline output (text around the tag)?
  YES → Use plain <%= expr %> or <%~ expr %>
  NO  ↓

Is this a comment?
  YES → Use <%_ /* comment */ _%> or place on same line as a control tag
  NO  → Evaluate case-by-case; default to <% -%> for safety
```