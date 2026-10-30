import { automationStateMachineBadRequest } from './automation-state-machine-bad-request.function.js';

/**
 * A reorder must list exactly the current ids, no more and no fewer, none twice: the renumbering
 * needs every element, so a partial or foreign list is rejected before any write. `scope` names the
 * entity or definition whose elements are being ordered, for the error message.
 */
export function automationRulesEngineAssertReorderList(
  currentIds: string[],
  givenIds: string[],
  params: { scope: string },
): void {
  const current = new Set(currentIds);
  const given = new Set(givenIds);
  const isExactSet =
    given.size === givenIds.length &&
    given.size === current.size &&
    givenIds.every((id) => current.has(id));

  if (!isExactSet) {
    throw automationStateMachineBadRequest(
      'rulesEngineReorderListInvalid',
      'The list must contain every current element exactly once, and no other',
      params,
    );
  }
}
