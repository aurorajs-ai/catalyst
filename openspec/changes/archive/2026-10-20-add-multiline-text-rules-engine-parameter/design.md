## Context

See proposal.md - Why. The rules engine keeps two type axes in its port
(`@bridges/automation/rules-engine/ports/automation-rules-engine-declaration.dto.ts`):
`AutomationRulesEngineValueType` (fields and condition values) and
`AutomationRulesEngineParameterType` (action parameters, the value types without `BOOLEAN` plus
`EMAIL_LIST`). Every layer derives its behavior from the parameter type:

```
port union --> boot validator (PARAMETER_TYPES) --> registrar --> action type "parameters" jsonb
                                                                        |
save validation: switch (parameter.type) <-- definition save <-- editor: CELL_CONTROL[type] -> @case
                                                                        |
FORWARD_PDF execute: trim() --> forwarder: mailer.sendMail({ text: body })
```

The forwarder already sends `text` (plain text) and the registration only trims the edges, so line
breaks already survive from storage to the mail. The only layer that loses them is the editor's
single-line `<input>`.

## Goals / Non-Goals

**Goals:**

- A parameter type that the editor renders as a text area, end to end through the existing type
  switch points.

**Non-Goals:**

- No length limit on `MULTILINE_TEXT` (`TEXT` parameters have none either).
- No HTML body for the forwarded mail.
- No change to `TEXT`: it keeps accepting any string, line breaks included, through the API.
- The definition grid summary keeps rendering the parameter as inline text; line breaks collapse there
  as in any HTML text node. The full text is visible in the cell editor.

## Decisions

### D1. A new parameter type, not a flag on `TEXT`

`MULTILINE_TEXT` joins `AutomationRulesEngineParameterType` only. A `multiline: true` flag on the
declaration was rejected: the editor maps type to control 1:1 (`CELL_CONTROL[type]`), and a flag adds
a second axis plus an invalid combination (`multiline` on `NUMBER`) that needs its own validation.
Because the type is not added to `AutomationRulesEngineValueType`, a field declared `MULTILINE_TEXT`
fails the boot through the existing `VALUE_TYPES` check, and condition values keep their input with no
extra code. The owner gave explicit consent for this artifact (Architectural Artifact Gate, comment on
T-302). The port stays in `@bridges/automation/rules-engine/ports` (HR-BRIDGES-003); the union is
already exported by the port barrel (HR-BARRELS-002).

### D2. The name states the property, not the size

`MULTILINE_TEXT`, not `LONG_TEXT`: `TEXT` parameters have no length limit, so length does not separate
the two types. Line breaks do.

### D3. Validation reuses the `TEXT` branch

Boot: `PARAMETER_TYPES` gains `MULTILINE_TEXT`; `checkResolver` already forbids a resolver on any type
other than `OPTIONS` and `REFERENCE`. Save: `case 'MULTILINE_TEXT':` falls through with `case 'TEXT':`
(a string). Client: `isParameterValid` already accepts a string in its default branch. This is the
behavior of BR-AUTOMATION-RULES-ENGINE-025, derogated by a successor that only adds the type to its
list; a sibling rule ("extiende") was rejected because the statement of 025 enumerates the parameter
types and would become false. The changed code keeps its `@rule BR-AUTOMATION-RULES-ENGINE-025`
citations during implementation; `/business-rules:promote` assigns the successor's identifier and
replaces them, as the previous change on this rule did.

### D4. Editor: a textarea through the existing cell switch

`PARAMETER_TYPE` and `CELL_CONTROL` gain `MULTILINE_TEXT`; the cell component adds an
`@case ('MULTILINE_TEXT')` with an `hlmTextarea` (Spartan primitive, already used by the key-value and
procedure forms) bound like the `TEXT` input. `onText` reads `.value` from an
`HTMLInputElement | HTMLTextAreaElement`, so its cast stays true for both controls.

### D5. FORWARD_PDF declares `body` as `MULTILINE_TEXT`

The registration changes one declaration line. `subject` stays `TEXT`: a mail subject is one line.
The forwarder code does not change; a test proves a body with line breaks reaches `sendMail` as `text`
unchanged.

### D6. Test strategy (test-first)

- Backend, runner `pnpm --filter aurora-back test <file-name filter>`:
  - declaration validator spec: a `MULTILINE_TEXT` parameter is accepted; a `MULTILINE_TEXT` field
    and a `MULTILINE_TEXT` parameter with a resolver fail the boot.
  - definition validation spec: a string with line breaks is accepted; a non-string is rejected with
    `rulesEngineDefinitionParameterInvalid`.
  - purchase invoice header registration spec: `body` is declared `MULTILINE_TEXT`; `execute` keeps the
    inner line breaks and trims only the edges.
  - pdf forwarder spec: a multi-line body reaches `sendMail` as `text`.
- Frontend, runner `npx ng test --include='src/app/domains/admin/apps/automation/rules-engine-definition/**/*.spec.ts' --watch=false`
  from `frontend/`:
  - derive spec: `parameterControlKind('MULTILINE_TEXT')` is the text-area control.
  - cell component spec: a `MULTILINE_TEXT` parameter renders a textarea and writes the typed value
    with its line breaks; a `TEXT` parameter still renders an input.

## Risks / Trade-offs

- [A consumer outside this repo switches exhaustively over `AutomationRulesEngineParameterType`] → it
  gets a compile error at the new value, which is the intended signal; no consumer in this repo does.
- [A stored `FORWARD_PDF` body typed before the change] → it is a string, valid for the new type; the
  registrar rewrites the action type's `parameters` at the next boot, no migration.

## Migration Plan

None. Deploy as usual; the registrar rewrites the action type's `parameters` on the first boot.
