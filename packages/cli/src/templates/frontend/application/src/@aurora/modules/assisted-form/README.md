# Assisted form

Registry of the form that is open right now, so the assistant can explain it and fill part of it.
One root service, `AssistedFormService`, holds at most one registration.

## What belongs here

- `register({ formId, mode, form, fields })`: called by a generated `*-form.component.ts` of a
  module that declares `hasAssistant: true`, from its injection context. `mode` is passed as the
  signal and never read at registration (reading an input there throws NG0950). It unregisters with
  the form; a newer registration replaces the slot.
- `snapshot()`: the live state of the form (labels, kinds, options, values, errors, required and
  empty). A masked field (`password`, `encrypted`, `hasAssistant: false`) carries no value or
  options.
- `patch(values)`: writes only an exact option of an unmasked `enum` or `boolean` field and returns
  what was `written` and what was `dropped`. The announcement in the chat is built from that result.
- `focus(field)` / `clearHighlight()`: text and relation fields receive the keyboard focus (with a
  fallback to the first tabbable descendant for value controls that are not native inputs);
  fixed-option selectors are highlighted with Tailwind classes. The highlight is removed by four
  events (value change, another highlight, `clearHighlight()`, unregister) and never by a timer.

Every function returns `null` / `false` when no form is open and changes nothing.

## What does not belong here

- Saving, submitting or deleting: the registry never does any of them.
- Writing text or relation fields, or resolving a name to an id.
- Inferring what a field is: the registry knows only what the generated descriptor declares.
- Hand-written screens: they take part only when someone registers them by hand.
- Screen data (state, issues, actions, facts, tables): it is not a field. See
  `../screen-context/README.md` («screen data → screen-context»).

## Public surface

`AssistedFormService` and the types in `assisted-form.types.ts` (exported by `index.ts`).
