import { ToolsCustomFieldDefinitionTypeEnum } from '@api/graphql.js';
import type { IToolsCustomFieldDefinitionReader } from '@bridges/tools/custom-field/index.js';

import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE as ENTITY_TYPE } from './business-partner-portal-purchase-invoice-custom-field-entity-type.constant.js';

/**
 * The keys of the active definitions of an invoice, header ones first, each once: the extra fields
 * step 1 asks for, and among them the `plain` ones, the only ones whose values can be stored in the
 * clear.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-045
 */
export async function businessPartnerPortalReadExtraFieldKeys(
  reader: IToolsCustomFieldDefinitionReader,
): Promise<{ all: string[]; plain: string[] }> {
  const definitions = [
    ...(await reader.listActiveDefinitions(ENTITY_TYPE.HEADER)),
    ...(await reader.listActiveDefinitions(ENTITY_TYPE.POSITION)),
  ];
  const keysOf = (list: typeof definitions) => [...new Set(list.map(({ key }) => key))];
  const encrypted = new Set(
    keysOf(definitions.filter(({ type }) => type === ToolsCustomFieldDefinitionTypeEnum.ENCRYPTED)),
  );

  return {
    all: keysOf(definitions),
    plain: keysOf(definitions).filter((key) => !encrypted.has(key)),
  };
}

/**
 * A copy of a step 1 answer, which may be partial, with only the extra fields of those names. A
 * name nobody knows is left out: it can be an ENCRYPTED field that the model misspelled or whose
 * definition is no longer active.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-068
 */
export function businessPartnerPortalKeepExtraFields<T>(answer: T, names: readonly string[]): T {
  const { extraFields } = answer as { extraFields?: { name: string }[] };
  if (!extraFields) return answer;

  return { ...answer, extraFields: extraFields.filter(({ name }) => names.includes(name)) };
}
