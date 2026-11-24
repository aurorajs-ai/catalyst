/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-category.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class AutomationUpdateStateMachineCategoryByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the category. UUID v4 format, generated automatically on creation. Referenced by the states classified under it.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the category shown in the admin screens. Seeded by the registration and client-editable afterwards; the registration never overwrites it.',
  })
  label?: string;

  @ApiProperty({
    type: Number,
    description:
      'Display order of this category among the other categories of its machine. Ascending, NULLs last. Client-editable.',
  })
  sort?: number;
}
