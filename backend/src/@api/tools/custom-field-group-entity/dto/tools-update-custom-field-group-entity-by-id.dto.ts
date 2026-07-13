/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsUpdateCustomFieldGroupEntityByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the group-entity association record. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      "Foreign key to the custom_field_group being associated. Combined with entityType, forms the unique constraint that prevents associating the same group to the same entity twice. Removing this association retains the entity's already-persisted values for the group's definitions; it only stops them from surfacing until re-association (design.md D6).",
    example: 'b8b1fad9-8f07-52f8-9fb9-3bed18308536',
  })
  groupId?: string;

  @ApiProperty({
    type: String,
    description:
      'Discriminator string naming the associated aggregate — NOT a foreign key, because no single table represents "any entity that can consume custom fields". Reuses this project\'s existing aggregate-identity vocabulary: the aggregate\'s `aggregateName` as declared in its own *.aurora.yaml (BC-prefixed PascalCase, globally unique across the whole schema — e.g. "BusinessPartnerPortalBusinessPartner", "IamAccount"). Consumers resolve "which entities is this group associated to" by filtering custom_field_group_entity on their own aggregateName. See also the analogous discriminator pattern in sap-integration/sap-sync-state.aurora.yaml\'s entityType field (there scoped to SAP\'s own entity vocabulary instead of Aurora\'s aggregateName).',
  })
  entityType?: string;
}
