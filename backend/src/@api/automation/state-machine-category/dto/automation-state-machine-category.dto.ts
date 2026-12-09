/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-category.module.yaml
 */
import { AutomationStateMachineMachineDto } from '@api/automation/state-machine-machine/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class AutomationStateMachineCategoryDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the category. UUID v4 format, generated automatically on creation. Referenced by the states classified under it.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all category records.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the state machine that owns this category. Fixed at creation (createOnly). Combined with code, forms the unique constraint that keeps a category code unambiguous within its machine (the same code MAY repeat across machines).',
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
      "Machine identifier of the category, unique within its machine. Declared by the consumer's registration and referenced by consumer code and by query filters (`state.category.code`), so it is fixed at creation (createOnly) and never edited from the admin screens.",
  })
  code: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the category shown in the admin screens. Seeded by the registration and client-editable afterwards; the registration never overwrites it.',
  })
  label: string;

  @ApiProperty({
    type: Number,
    description:
      'Display order of this category among the other categories of its machine. Ascending, NULLs last. Client-editable.',
  })
  sort?: number;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the category was created. Automatically set by the system. Part of the audit trail.',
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
