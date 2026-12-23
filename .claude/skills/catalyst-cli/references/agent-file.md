# The `.agent` file

An agent called from code is declared in `blueprint/<bc>/agents/<agent>.agent` (YAML).

```bash
catalyst generate back agent --name=<bc>/<agent>   # --force to update an existing file
```

It emits `backend/src/@app/<bc>/agents/<agent>.agent.ts` (input type, output type, definition
constant) and adds it to `agents/index.ts`. An invalid file writes nothing. As with a module, an
existing file is left alone without `--force`, and with it a hand edit produces an `.origin` file.
There is no `generate front agent`.

## Example

```yaml
code: ticket-triage # kebab-case, equals the file name
major: 1 # raise it when the shape of input or output changes
input:
  subject: { type: text }
  body: { type: text, stored: false }
  openedOn: { type: date }
  attachment: { type: document, required: false }
  labels:
    type: list
    items:
      type: object
      fields:
        code: { type: text }
        hint: { type: text, nullable: true }
output:
  category:
    type: text
    enum: [INCIDENT, QUESTION]
    compare: exact
    description: The kind of ticket
  dueDate: { type: text, nullable: true, compare: date, description: YYYY-MM-DD }
  summary: { type: text, compare: none, stored: false }
  effortHours: { type: [number, 'null'], compare: number, tolerance: 0.5 }
  matches:
    type: list
    description: One entry per label that applies
    key: [code]
    items:
      type: object
      fields:
        code: { type: text, compare: exact }
        value:
          anyOf:
            - { type: text }
            - { type: list, items: { type: text } }
            - { type: 'null' }
          compare: exact
  keywords: { type: list, items: { type: text }, compare: containsAll }
content:
  provider: anthropic
  model: claude-sonnet-5-5
  effort: low
  maxTokens: 2000
  systemPrompt: |
    You triage support tickets. Answer only with the requested JSON.
  messageTemplate: |
    Subject: {{subject}}
    Opened on: {{openedOn}}
    {{body}}
    {{#each labels}}
    - {{code}}{{#if hint}}: {{hint}}{{/if}}
    {{/each}}
```

`content` is what version `<major>.0` is seeded with. A file never holds credentials or business
data. An unknown key anywhere is an error. A field name is a letter followed by letters, digits or
`_`. YAML anchors (`&name`, `*name`) repeat a shape. Quote `'null'`.

## Input fields

| `type`                                  | TypeScript                | Extra keys |
| --------------------------------------- | ------------------------- | ---------- |
| `text`                                  | `string`, or the enum     | `enum`     |
| `number`, `boolean`                     | `number`, `boolean`       |            |
| `date`                                  | `string` (`YYYY-MM-DD`)   |            |
| `object`                                | object                    | `fields`   |
| `list`                                  | array                     | `items`    |
| `document` (top level only)             | `ToolsAgentDocument`      |            |
| `conversation` (top level only)         | `ToolsAgentMessage[]`     |            |

A field also takes `required: false`, `nullable: true` and `stored: false` (never written to a run).
Without them it is required, not nullable and stored.

## Output fields

Every output field is always answered: there is no `required`. `type` is `text`, `number`,
`integer`, `boolean`, `object` (`fields`) or `list` (`items`: a scalar or an object). `enum` applies
to `text`. A field also takes `description`, `stored: false` and `compare`.

The three ways to say "or something else" emit different JSON Schema, and are one shape:

| Written as                  | JSON Schema                                |
| --------------------------- | ------------------------------------------ |
| `nullable: true`            | `anyOf: [<schema>, { type: 'null' }]`      |
| `type: [number, 'null']`    | `type: ['number', 'null']` (scalars only)  |
| `anyOf: [...]`              | `anyOf` (scalars, lists of scalars, null)  |

The order of the fields is the order in which the model answers.

## Comparators

A **leaf** is compared as a whole: a scalar, a union, or a list of scalars. Every leaf declares
`compare`. An object and a list of objects declare none: their leaves do.

| `compare`     | Applies to                | Meaning                                       |
| ------------- | ------------------------- | --------------------------------------------- |
| `exact`       | every leaf                | Same value; a list, same items in order       |
| `number`      | `number`, `integer`       | Within `tolerance` (required, 0 or more)      |
| `date`        | `text`                    | Same day                                      |
| `text`        | `text`                    | Same normalized text                          |
| `containsAll` | list of scalars           | Every expected item is present, in any order  |
| `none`        | every leaf                | Not compared                                  |

The items of a list of scalars declare neither `compare` nor `stored`. A list of objects is matched
by position, or by `key: [<scalar fields of its items>]`.

## Paths

Descriptions, comparators, list keys and not stored fields are listed by path: `category`,
`header.total`, `matches[].value`. The description of the items of a list is `matches[]`.

## Message template

Handlebars, closed. Values are written as they are, with no HTML escape. Block helpers: `if`, `unless`, `each` (lists only). Value helpers:
`(eq a b)`, `{{join list ", "}}`, `{{json value}}`. `this`, `../`, block params and `@index`,
`@first`, `@last` work inside `each`. Partials, decorators, other helpers and unknown fields are
errors. A `document` or a `conversation` cannot be printed. The check is
`findToolsAgentTemplateProblems`, one file kept identical in the CLI and in the backend.

## Shape hash

SHA-256 of names, types, required, nullable or union, and enum values of input and output.
Descriptions, comparators, `key`, `stored`, `content` and the order of declaration are not shape.
