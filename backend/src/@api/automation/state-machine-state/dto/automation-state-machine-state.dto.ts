/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import { AutomationStateMachineCategoryDto } from '@api/automation/state-machine-category/index.js';
import { AutomationStateMachineMachineDto } from '@api/automation/state-machine-machine/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class AutomationStateMachineStateDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the state. UUID v4 format, generated automatically on creation. Consumers store it as the `stateId` of their own rows.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all state records.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the state machine this state belongs to. Fixed at creation (createOnly): moving a state to another machine would orphan its transitions and history. Combined with code, forms the unique constraint that keeps a state code unambiguous within its machine.',
    example: 'cf3e5c96-8c82-5ced-ac42-7f737b2ab29b',
  })
  machineId: string;

  @ApiProperty({
    type: () => AutomationStateMachineMachineDto,
    description: 'AutomationStateMachineMachine [input here api field description]',
  })
  machine?: WrapperType<AutomationStateMachineMachineDto>;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the category this state is classified under. Must belong to the same machine as the state, and cannot change on a minimum state; both rules are enforced by the create and update-by-id handlers.',
    example: 'c718101f-0aec-5ddb-8ed7-e82ec051bfe1',
  })
  categoryId: string;

  @ApiProperty({
    type: () => AutomationStateMachineCategoryDto,
    description: 'AutomationStateMachineCategory [input here api field description]',
  })
  category?: WrapperType<AutomationStateMachineCategoryDto>;

  @ApiProperty({
    type: String,
    description:
      'Machine identifier of the state, unique within its machine. Consumer code resolves states by it (IAutomationStateMachineReader.findStateByCode), so it is fixed at creation (createOnly) and only the name is edited afterwards.',
  })
  code: string;

  @ApiProperty({
    type: Object,
    description:
      'Human-readable, translatable name of the state, keyed by locale — e.g. { "en": "Draft", "es": "Borrador" }. Shown in the admin screens and to end users in the panel language. Client-editable on every state, minimum states included: the registration seeds it once per row and never overwrites it afterwards. Locale keys are validated against the active system-language list (coreLangs) by the create/update handler. The generator derives the technical columns from this single declaration: name_i18n (the per-locale map), name_i18n_search_text (plain-text concatenation of every locale, for server-side iLike search across all of them — an internal column, deliberately not exposed over GraphQL) and translated_locales (the locale codes actually present, which lets the read path fall back to an available locale when the requested one is missing).',
  })
  nameI18n: any;

  @ApiProperty({
    type: String,
    description:
      'Hex color code used to paint the state badge (for example "#f97316"). NULL renders the default badge. Client-editable on every state; the color picker constrains the input and the server adds no format validation.',
  })
  color?: string;

  @ApiProperty({
    type: Boolean,
    description:
      'True for the single state a new item enters at. Exactly one state per machine has it: marking a state as initial clears the flag on the previous initial state in the same transaction, and unflagging or deleting the current initial state is rejected.',
  })
  isInitial: boolean;

  @ApiProperty({
    type: Boolean,
    description:
      "True for a state the consumer's code declares and depends on (its registration ensures it on every boot). A minimum state cannot be deleted and cannot change category. readOnly: only the registrar writes it, so no client can promote or demote a state; the column default (false) fills every state created through the API.",
  })
  isMinimum: boolean;

  @ApiProperty({
    type: Number,
    description:
      'Display order of this state among the other states of its machine. Ascending, NULLs last. Client-editable.',
  })
  sort?: number;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the state was created. Automatically set by the system. Part of the audit trail.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update. Automatically updated by the system on each modification. Part of the audit trail.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Legacy soft delete timestamp kept for schema consistency. Deletes in this platform are physical and no code reads or writes this column.',
  })
  deletedAt?: string;
}
