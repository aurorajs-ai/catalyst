/**
 * Supplier-side write port: seeds ONE `tools` custom-field group with its definitions as part of a
 * consumer BC's boot-time seeding. Sibling of `IToolsKeyValueSeeder`: the consumer relays seed data
 * that semantically belongs to `tools`, and has no domain vocabulary of its own for it.
 *
 * The DTOs reuse the supplier's GraphQL input types verbatim (`@api/graphql`), with no local
 * near-duplicate interface (HR-ACL-001). The caller owns the ids: they are literals, so the group
 * gate below recognises its own seed on every boot.
 *
 * See `.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`.
 */
import type {
  ToolsCreateCustomFieldDefinitionInput,
  ToolsCreateCustomFieldGroupInput,
} from '@api/graphql.js';

export interface IToolsCustomFieldSeeder {
  /**
   * Group gate: when a group with `group.id` already exists NOTHING is written (what an admin
   * deleted is not resurrected, what an admin edited is not overwritten). Otherwise the group and
   * all its definitions are created in ONE transaction, so a failure leaves neither behind.
   *
   * @returns whether it wrote.
   */
  seedGroup(
    group: ToolsCreateCustomFieldGroupInput,
    definitions: ToolsCreateCustomFieldDefinitionInput[],
  ): Promise<boolean>;
}
