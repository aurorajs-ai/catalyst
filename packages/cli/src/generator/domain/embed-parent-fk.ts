/**
 * Single source of truth for the "embed parent FK": the property a
 * `*-form-embed` injects programmatically from `parentValue()` at submit time.
 * It is the FIRST many-to-one of the aggregate.
 *
 * Four templates must agree on it — the form-embed (drops the property, so it
 * declares no `<rel>Options` input for it), the dialog-frame embed branch and
 * the list `ngOnInit` option loading (neither may bind or load a relation the
 * form-embed has no input for), and the columns (hides the parent column in
 * embed mode). Reachable from templates as
 * `it.filters.getEmbedParentFkProperty(...)`.
 */
import type { Property } from './model.ts';

export function getEmbedParentFkProperty(properties: Property[] | undefined): Property | undefined {
  return (properties || []).find((p) => p.relationship?.type === 'many-to-one');
}
