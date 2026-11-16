# Screen context

Registry of what the open screen shows, so the assistant can answer about the open record. One root
service, `ScreenContextService`, collects contributions from the components of a screen.

## What belongs here

- `contribute(screenId, sections)`: called from the injection context of a hand-written screen's
  components (constructor or field initializer). `screenId` is `<bc>.<module>`, the chapter-id
  convention. Each section is a reader function; the contribution is withdrawn with the component.
- Readers that read the same sources the template renders from, returning translated text, only what
  the screen shows, and for tables only the warned rows plus the total count. A reader returns
  `null` while it has nothing to say (no record loaded yet).
- `snapshot()`: evaluates every reader at that moment and returns `{ screenId, ...sections }`, or
  `null` when nothing is contributed. The chat calls it once per question.

## Vocabulary

Closed set of five sections: `status` (record state), `issues` (labels), `actions` (label,
`available`, missing conditions), `facts` (label and value) and `rows` (tables with label, count and
warned rows). A new section is a deliberate change of the frontend types, the GraphQL input, the
backend limits and the renderer together. Limits live in `TOOLS_ASSISTANT_SCREEN_LIMITS`
(`backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-assistant-read-screen.function.ts`):
the backend rejects what exceeds them, so the screen must stay within them.

## What does not belong here

- Writes or actions with effects: the registry only reads.
- Data the screen does not show.
- A merge of two contributions: a held section or another screen id throws.
- Generated screens, or inferring anything from a YAML, a route or a form.
- Truncating to fit the limits.

## Public surface

`ScreenContextService` and the types in `screen-context.types.ts` (exported by `index.ts`).
