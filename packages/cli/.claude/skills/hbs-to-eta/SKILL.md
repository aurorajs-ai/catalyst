---
name: hbs-to-eta
description: >
  Manual HBS-to-Eta template translation for Aurora code generation.
  Trigger: When porting Handlebars (.hbs) templates from aurora-cli to Eta (.eta) in aurora-catalyst-cli,
  reviewing translated templates, or comparing old HBS vs new Eta output.
license: MIT
metadata:
  author: aurora
  version: '1.0'
  auto_invoke: 'Porting HBS templates, translating Handlebars to Eta, comparing .hbs vs .eta, migrating templates'
allowed-tools: Read, Edit, Write, Glob, Grep, Bash, Task
---

## When to Use

- Porting an existing `.hbs` template from `aurora-cli` to `.eta` in `aurora-catalyst-cli`
- Reviewing a translated `.eta` template for completeness against its `.hbs` source
- Debugging generated output differences between old and new CLI
- Looking up the Eta equivalent of a Handlebars helper or block construct

---

## Translation Workflow

1. **Read the OLD HBS template** in `aurora-cli/src/templates/` (full file, every line)
2. **Read the NEW Eta template** in `aurora-catalyst-cli/src/templates/codegen/`
3. **Build a comparison table** listing every feature/block in the HBS and whether the Eta has it
4. **Port missing features** using the syntax mapping and helper mapping below
5. **Verify the partial pattern** - if the Eta file just delegates to `<%~ include('/partials/...', it) %>` with no other content, inline the partial and delete it
6. **Test whitespace** - follow the eta-templating skill rules for `-%>`, `<%_ _%>`, etc.

---

## Syntax Mapping (HBS -> Eta)

| HBS                                        | Eta                                               | Notes                                       |
| ------------------------------------------ | ------------------------------------------------- | ------------------------------------------- |
| `{{ expr }}`                               | `<%= expr %>`                                     | Escaped interpolation                       |
| `{{{ expr }}}`                             | `<%~ expr %>`                                     | Raw/unescaped output                        |
| `{{! comment }}`                           | `<%/* comment */%>`                               | Template comment                            |
| `{{#if cond}}`                             | `<% if (cond) { -%>`                              | Open conditional                            |
| `{{else}}`                                 | `<% } else { -%>`                                 | Else branch                                 |
| `{{/if}}`                                  | `<% } -%>`                                        | Close block                                 |
| `{{#unless cond}}`                         | `<% if (!cond) { -%>`                             | Negated conditional                         |
| `{{#each items}}`                          | `<% for (const item of items) { -%>`              | Loop (for-of)                               |
| `{{#each items}}` (indexed)                | `<% for (let i = 0; i < items.length; i++) { -%>` | Indexed loop                                |
| `{{ @index }}`                             | `<%= i %>`                                        | Loop index (manual)                         |
| `{{ @first }}`                             | `<%= i === 0 %>`                                  | First iteration (manual)                    |
| `{{ @last }}`                              | `<%= i === items.length - 1 %>`                   | Last iteration (manual)                     |
| `{{ ../parentVar }}`                       | `<%= parentVar %>`                                | Parent scope (Eta has JS scoping, no `../`) |
| `{{> partialName }}`                       | `<%~ include('/partials/partialName', it) %>`     | Partial inclusion                           |
| `{{#and a b}}`                             | `<% if (a && b) { -%>`                            | Logical AND                                 |
| `{{#or a b}}`                              | `<% if (a \|\| b) { -%>`                          | Logical OR                                  |
| `{{#eq a b}}`                              | `<% if (a === b) { -%>`                           | Equality check                              |
| `{{#unlessEq a b}}`                        | `<% if (a !== b) { -%>`                           | Inequality check                            |
| `{{ setVar 'x' val }}`                     | `<%_ const x = val; _%>`                          | Variable declaration                        |
| `{{ push arr item }}`                      | `<%_ arr.push(item); _%>`                         | Array push                                  |
| `{{ array item1 item2 }}`                  | `[item1, item2]`                                  | Array literal (native JS)                   |
| `{{ object key=val }}`                     | `{ key: val }`                                    | Object literal (native JS)                  |
| `{{ sumStrings a b c }}`                   | `a + b + c` or `` `${a}${b}${c}` ``               | String concatenation                        |
| `{{ ternary cond t f }}`                   | `<%= cond ? t : f %>`                             | Ternary expression                          |
| `{{ bracketOpen }}` / `{{ bracketClose }}` | `{` / `}`                                         | Literal braces                              |

---

## Helper Namespace Mapping

HBS helpers are flat globals. Eta organizes them under `it.*` namespaces:

| HBS Helper Category                                                                                                                           | Eta Namespace        | Example                                              |
| --------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | ---------------------------------------------------- |
| `toPascalCase`, `toCamelCase`, `toKebabCase`, `toSnakeCase`, `toUpperSnakeCase`, `replaceI18n`                                                | `it.fmt.*`           | `it.fmt.toPascalCase(name)`                          |
| `get*Properties`, `has*Properties`, `count*Properties`                                                                                        | `it.filters.*`       | `it.filters.getEnumProperties(props)`                |
| `getPropertyName`, `getDrizzleColumn`, `getGraphqlType`, `getJavascriptType`, `getDtoType`, `get*FromPropertyRelationship`, `isAllowProperty` | `it.mappers.*`       | `it.mappers.getPropertyName(prop)`                   |
| `is*Property` (boolean checks on single property)                                                                                             | `it.predicates.*`    | `it.predicates.isRelationshipProperty(prop)`         |
| `importManager`, `constructorInjectorManager`, `returnTypeManager`, `variablesInjectorManager`                                                | `it.gen.*`           | `it.gen.importManager({ imports })`                  |
| `config.*` constants                                                                                                                          | `it.config.*`        | `it.config.appsContainer`                            |
| `getVariableNameAdditionalApi`                                                                                                                | `it.additionalApi.*` | `it.additionalApi.getVariableNameAdditionalApi(api)` |
| `mocker`                                                                                                                                      | `it.mock.*`          | `it.mock.mocker({ property, type })`                 |
| `isAllowPath`, `notInArray`                                                                                                                   | `it.allow.*`         | `it.allow.isAllowPath(...)`                          |
| `uuid`                                                                                                                                        | `it.uuid`            | `it.uuid()` or `it.uuid(bc, mod, label)`             |

### Available `it` Top-Level Data (from template-engine.ts)

```
it.schema           - Module schema (aggregateProperties, boundedContextName, moduleName, etc.)
it.isI18n           - Whether module has i18n properties
it.propertyType     - Property type enum (ENUM, VARCHAR, INT, etc.)
it.relationshipType - Relationship type enum (MANY_TO_MANY, MANY_TO_ONE, etc.)
it.fmt              - String formatting
it.filters          - Property filtering/counting
it.mappers          - Type mapping, relationship extraction
it.predicates       - Boolean property checks
it.gen              - Code generation closures (importManager, constructorInjectorManager, etc.)
it.config           - Constants (appsContainer, auroraCorePackage, etc.)
it.additionalApi    - Additional API helpers
it.mock             - Mock data generation
it.allow            - Path/operation allowlists
it.uuid             - UUID generator (v4 random, v5 deterministic)
```

---

## Critical Translation Patterns

### Pattern 1: Nested HBS Helper Calls -> Composed Function Calls

**HBS:**

```hbs
{{toPascalCase
  (getModuleNameFromPropertyRelationship property.relationship.modulePath)
}}
```

**Eta:**

```eta
<%= it.fmt.toPascalCase(it.mappers.getModuleNameFromPropertyRelationship(property.relationship.modulePath)) %>
```

### Pattern 2: setVar + push + array/object -> Native JS

**HBS:**

```hbs
{{setVar
  'importsArray'
  (array
    (object items='Injectable' path='@angular/core')
    (object
      items=(array 'DocumentNode' 'FetchResult') path='@apollo/client/core'
    )
  )
~}}
{{#unlessEq (countWebComponentsProperties schema.aggregateProperties) 0}}
  {{push
    importsArray
    (object
      items='findByIdWithRelationsQuery'
      path=(sumStrings
        config.appsContainer '/' (toKebabCase schema.boundedContextName)
      )
    )
  ~}}
{{/unlessEq}}
{{{importManager (object imports=importsArray)}}}
```

**Eta:**

```eta
<%_
    let importsArray = [
        { items: 'Injectable', path: '@angular/core' },
        { items: ['DocumentNode', 'FetchResult'], path: '@apollo/client/core' },
    ];
    if (it.filters.countWebComponentsProperties(it.schema.aggregateProperties) !== 0) {
        importsArray.push({
            items: 'findByIdWithRelationsQuery',
            path: it.config.appsContainer + '/' + it.fmt.toKebabCase(it.schema.boundedContextName),
        });
    }
-%>
<%~ it.gen.importManager({ imports: importsArray }) %>
```

### Pattern 3: each with Relationship Extraction

**HBS:**

```hbs
{{#each (getWebComponentsProperties schema.aggregateProperties)}}
  private readonly
  {{toCamelCase
    (getModuleNameFromPropertyRelationship this.relationship.modulePath)
  }}Service:
  {{toPascalCase
    (getModuleNameFromPropertyRelationship this.relationship.modulePath)
  }}Service,
{{/each}}
```

**Eta:**

```eta
<% for (const prop of it.filters.getWebComponentsProperties(it.schema.aggregateProperties)) {
    const relModCamel = it.fmt.toCamelCase(it.mappers.getModuleNameFromPropertyRelationship(prop.relationship.modulePath));
    const relModPascal = it.fmt.toPascalCase(it.mappers.getModuleNameFromPropertyRelationship(prop.relationship.modulePath));
-%>
    private readonly <%= relModCamel %>Service: <%= relModPascal %>Service,
<% } -%>
```

### Pattern 4: Comma-Separated Lists with @last

**HBS:**

```hbs
{{#each items}}{{this}}{{#unless @last}}, {{/unless}}{{/each}}
```

**Eta:**

```eta
<% for (let i = 0; i < items.length; i++) { -%>
<%= items[i] %><%= i < items.length - 1 ? ', ' : '' -%>
<% } -%>
```

### Pattern 5: constructorInjectorManager with Dynamic Injections

**HBS:**

```hbs
{{
    setVar 'injectionsArray' (
        array
            (object variableName='graphqlService' className='GraphQLService')
    )
~}}
{{#each (getWebComponentsProperties schema.aggregateProperties) }}
{{ push ../injectionsArray (object variableName=(toCamelCase (getModuleNameFromPropertyRelationship this.relationship.modulePath)) className=(sumStrings (toPascalCase (getModuleNameFromPropertyRelationship this.relationship.modulePath)) 'Service')) ~}}
{{/each}}
{{{ constructorInjectorManager (object injections=injectionsArray) }}}
```

**Eta:**

```eta
<%_
    let injectionsArray = [
        { variableName: 'graphqlService', className: 'GraphQLService' },
    ];
    for (const prop of it.filters.getWebComponentsProperties(it.schema.aggregateProperties)) {
        const relModName = it.mappers.getModuleNameFromPropertyRelationship(prop.relationship.modulePath);
        injectionsArray.push({
            variableName: it.fmt.toCamelCase(relModName) + 'Service',
            className: it.fmt.toPascalCase(relModName) + 'Service',
        });
    }
-%>
<%~ it.gen.constructorInjectorManager({ injections: injectionsArray }) %>
```

---

## Common Gotchas

### 1. `this` Context in HBS -> Explicit Variable in Eta

**HBS** `{{#each}}` binds `this` to the current item. **Eta** loops use explicit variables.

```hbs
{{#each properties}}
    {{ this.name }}      <!-- current item -->
    {{ ../moduleName }}  <!-- parent scope -->
{{/each}}
```

```eta
<% for (const prop of properties) { -%>
    <%= prop.name %>
    <%= moduleName %>
<% } -%>
```

### 2. HBS Block Helpers with `~` Whitespace -> Eta `-%>` / `<%_`

HBS uses `{{~ }}` and `{{ ~}}` for whitespace trimming. Eta uses `<%_ _%>` (slurp both sides) and `<% -%>` (trim trailing newline).

### 3. HBS `{{#unlessEq X 0}}` -> Eta `!== 0`

The HBS `unlessEq` helper is a negated equality check. In Eta, use standard JS:

```eta
<% if (it.filters.countWebComponentsProperties(it.schema.aggregateProperties) !== 0) { -%>
```

### 4. Relationship Property Access Differs

**HBS:** `this.relationship.modulePath` (inside `{{#each}}`)
**Eta:** `prop.relationship.modulePath` or `prop.relationship?.modulePath` (explicit variable)

### 5. Guard Against Missing Partial Pattern

If an Eta template contains ONLY a header + `<%~ include('/partials/...', it) %>`, the partial is unnecessary. **Inline the partial content directly** and delete the partial file. This pattern was identified as an anti-pattern during initial Eta migration.

### 6. Verify Conditions Match HBS Logic Exactly

Some old Eta translations used simplified conditions. Example:

- **Wrong Eta:** `hasWebComponents` (any web component)
- **Correct HBS logic:** `countGridSelect > 0 || countSelect > 0 || countMultipleSelect > 0` (specific types only)

Always cross-reference the exact HBS condition, don't assume a boolean shorthand covers the same cases.

### 7. Missing HBS Helpers in Eta

Some HBS helpers don't have direct Eta equivalents. Implement manually:

| HBS Helper                        | Eta Replacement                            |
| --------------------------------- | ------------------------------------------ |
| `getForeignKey(object)`           | Convention: `modCamel + 'Id'`              |
| `hasValidationFormControl(prop)`  | Check `validators.length > 0` manually     |
| `initialFormGroupData(prop)`      | Manual default value logic in script block |
| `hasCommaInValidationFormControl` | Use `validators.join(', ')`                |

---

## Verification Checklist

After porting a template:

- [ ] **Every HBS block** has an Eta equivalent (no missing `{{#if}}`, `{{#each}}`, conditional sections)
- [ ] **Every HBS helper call** maps to the correct `it.namespace.method()` call
- [ ] **Web component types** are all handled: `select`, `multiple-select`, `async-search-multiple-select`, `grid-select-element`, `grid-elements-manager`, `grid-select-multiple-elements`
- [ ] **Conditional imports** match HBS logic (i18n, web components, dates, timestamps, enums, booleans)
- [ ] **Dynamic injections** (constructor params, imports) use `it.gen.*` managers, not hardcoded
- [ ] **additionalApis** support ported (queries + mutations) if present in HBS
- [ ] **Whitespace is clean** - no extra blank lines from uncontrolled `<% %>` tags
- [ ] **No stale partials** - if content was inlined, delete the partial file
- [ ] **No references to deleted partials** remain in codebase (search with `rg`)

---

## File Locations

| What                | Old (aurora-cli)                  | New (aurora-catalyst-cli)                     |
| ------------------- | --------------------------------- | --------------------------------------------- |
| Backend templates   | `src/templates/back/`             | `src/templates/codegen/backend/`              |
| Frontend templates  | `src/templates/front/`            | `src/templates/codegen/frontend/`             |
| Partials            | (inline in templates)             | `src/templates/codegen/partials/`             |
| HBS helpers         | `src/@cliter/handlebars/helpers/` | N/A (replaced by `it.*` namespaces)           |
| Eta engine          | N/A                               | `src/generator/engine/template-engine.ts`     |
| Property filters    | `src/@cliter/handlebars/helpers/` | `src/generator/domain/property-filters.ts`    |
| Property mappers    | `src/@cliter/handlebars/helpers/` | `src/generator/domain/property-mappers.ts`    |
| Property predicates | `src/@cliter/handlebars/helpers/` | `src/generator/domain/property-predicates.ts` |
| Code gen utils      | `src/@cliter/handlebars/helpers/` | `src/generator/utils/code-gen.ts`             |
| String utils        | `src/@cliter/handlebars/helpers/` | `src/generator/utils/string-utils.ts`         |

---

## Commands

```bash
# Compare HBS vs Eta template side-by-side
bat /Users/carlos/Projects/aurora/aurora-cli/src/templates/front/module/__module_name__/<FILE>.hbs
bat /Users/carlos/Projects/aurora/aurora-catalyst-cli/src/templates/codegen/frontend/module/__module_name__/<FILE>.eta

# Search for all usages of a specific HBS helper in old templates
rg 'helperName' /Users/carlos/Projects/aurora/aurora-cli/src/templates/

# Search for references to a partial in aurora-catalyst-cli
rg "include.*partials/front/" /Users/carlos/Projects/aurora/aurora-catalyst-cli/src/templates/

# List all frontend Eta templates
fd '\.eta$' /Users/carlos/Projects/aurora/aurora-catalyst-cli/src/templates/codegen/frontend/

# List all partials
fd '\.eta$' /Users/carlos/Projects/aurora/aurora-catalyst-cli/src/templates/codegen/partials/
```
