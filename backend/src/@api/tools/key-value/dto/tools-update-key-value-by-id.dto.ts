/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
import { ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

export class ToolsUpdateKeyValueByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the key-value record. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      "Unique identifier key for the configuration value. Maximum 64 characters. Must be unique across all records. Recommended to use dot notation for namespacing (e.g., 'app.feature.enabled', 'email.smtp.host').",
  })
  key?: string;

  @ApiProperty({
    enum: ToolsKeyValueTypeEnum,
    description:
      'Data type of the stored value. Determines parsing and validation rules. ARRAY: JSON array. BOOLEAN: true/false. DATE: Date without time. NUMBER: Numeric value. OBJECT: JSON object. SECRET: Encrypted sensitive data. STRING: Text value. TIME: Time without date. TIMESTAMP: Date and time.',
  })
  type?: ToolsKeyValueTypeEnum;

  @ApiProperty({
    type: String,
    description:
      'Serialized value content. Stored as text regardless of type; parsed based on the type field. NULL indicates no value set. For OBJECT and ARRAY types, stores JSON string. For SECRET type, stores encrypted data.',
  })
  value?: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates if this value should be cached in memory for faster access. Default: false. Set to true for frequently accessed configuration values to improve application performance.',
  })
  isCached?: boolean;

  @ApiProperty({
    type: Boolean,
    description:
      'Activation status of the configuration. Default: true. Inactive configurations (false) are ignored by the application but preserved for audit or potential reactivation.',
  })
  isActive?: boolean;

  @ApiProperty({
    type: String,
    description:
      "Human-readable explanation of the configuration's purpose and usage. Optional but recommended for documentation. Helps developers understand the configuration's role and expected values.",
  })
  description?: string;
}
