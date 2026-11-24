# Guided action

Runs a guided action declared in `blueprint/<bc>/actions.yaml` for any part of the application that
shows actions: the assistant chat and the command palette.

## What belongs here

- `GuidedActionRunner.run(action, options)`: navigates to the action's screen, opens the creation
  form for `create`, optionally starts the declared tour, and, for an action that carries a
  `prefill`, writes the values the assistant proposed into the open form through the `assisted-form`
  registry.
- A `create` action carries `detailMode`, read by the manual compile from the module's
  `front.detailMode`: `view` (the form is a page of its own) makes the runner navigate straight to
  `<route>/new`, without rendering the list; `dialog`, or no value (a screen with no module YAML),
  navigates to the list and activates its create control.
- The wait for the form to register is bounded; when nothing registers the runner writes nothing and
  logs one warning with the action id.

## What does not belong here

- Saving or submitting a form: the runner never does either.
- Deciding which action to run or which values to prefill: the caller decides (the chat takes them
  from the validated answer, the palette passes none).
- Declaring actions: they live in `actions.yaml` and reach the app through the manual compile.
- Writing into fields: that is the `assisted-form` registry's job; the runner only calls it.

## Public surface

`GuidedActionRunner`, `GuidedAction`, `GuidedActionRunOptions` (exported by `index.ts`).

Dependency direction: this module imports from `manual/` (tours, the manual index) and from
`assisted-form/`; `manual/` never imports this module.
