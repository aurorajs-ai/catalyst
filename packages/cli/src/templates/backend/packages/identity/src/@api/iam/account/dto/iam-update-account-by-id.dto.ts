/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccountTypeEnum } from '@api/graphql.js';
import { IamUpdateUserByIdDto } from '@api/iam/user/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class IamUpdateAccountByIdDto {
  @ApiProperty({
    type: String,
    description: 'Unique identifier for the account. Used as primary key across the system.',
  })
  id: string;

  @ApiProperty({
    enum: IamAccountTypeEnum,
    description:
      'Type of account determining authentication and authorization behavior. USER: Regular user account with login credentials, associated with a person. SERVICE: Service account for API integrations and automated systems, typically without login UI access. Service accounts may have different permission scopes.',
    example: IamAccountTypeEnum.USER,
  })
  type?: IamAccountTypeEnum;

  @ApiProperty({
    type: String,
    description:
      "Optional unique identifier code for the account, typically used for external system integrations or customer-facing account numbers. Must be unique across all accounts. Can be NULL for accounts that don't require external identification codes.",
  })
  code?: string;

  @ApiProperty({
    type: String,
    description:
      "Primary email address for the account. Used for authentication and notifications. Must be unique across all accounts. Can be NULL for service accounts that don't require email-based communication. Validated against RFC 5322 format.",
    example: 'john@gmail.com',
  })
  email?: string;

  @ApiProperty({
    type: String,
    description:
      'Unique username for account identification and login. Must be uniqueacross all accounts. Required for all account types. Typically followsnaming conventions: lowercase, alphanumeric with hyphens/underscores.',
  })
  username?: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates whether the account is currently active and allowed to authenticate. Defaults to false (inactive) for security - accounts must be explicitly activated after creation, typically after email verification or admin approval. Inactive accounts cannot log in or access protected resources. This is separate from soft-delete (deletedAt) - inactive accounts can be reactivated.',
    example: true,
  })
  isActive?: boolean;

  @ApiProperty({
    type: String,
    description:
      'Reference to the OAuth client application that this account belongs to. Each account must be associated with exactly one OAuth client for proper authentication and authorization scoping. The client determines available permissions and resources for the account.',
    example: '589cf4d0-af83-5c3a-8683-3c162633d000',
  })
  clientId?: string;

  @ApiProperty({
    type: Array,
    description:
      'Optional array of tags for categorizing and filtering accounts. Each tag is limited to 64 characters. Uses GIN index for efficient array search operations. Common uses: department tags, customer segments, feature flags, or custom organizational categories. NULL indicates no tags assigned.',
  })
  tags?: string[];

  @ApiProperty({
    type: Array,
    description:
      'OAuth 2.0 scopes defining the access permissions for this account. Scopes limit what resources and operations the account can access. Each scope is a string up to 64 characters (e.g., "read:users", "write:posts"). NULL indicates default scope set. Used by OAuth authorization flows.',
  })
  scopes?: string[];

  @ApiProperty({
    type: Boolean,
    description:
      "Controls whether dTenants is widened to include descendant tenants of the account's direct tenant associations. When true, every recalculation of dTenants (account create, account update, and the token-issuance refresh) unions the direct tenants with their current descendants in the tenant tree; when false, dTenants holds only the direct associations. Persisted so that the token-issuance refresh - which has no other way to know the caller's original intent - can honor the same choice made when the account was created or last updated. Defaults to false, preserving today's behavior of no expansion unless explicitly requested.",
    example: true,
  })
  hasAddChildTenants?: boolean;

  @ApiProperty({
    type: Object,
    description:
      "Optional JSON field for storing custom account metadata and properties. Use for application-specific data that doesn't warrant dedicated columns. Examples: UI preferences, feature flags, custom fields, integration metadata. NULL indicates no custom metadata. No schema validation - use carefully.",
  })
  meta?: any;

  @ApiProperty({
    type: [String],
    description:
      'Many-to-many relationship defining the roles assigned to this account. An account can have zero or more roles. Roles determine the permissions and access levels for the account. NULL or empty indicates no roles assigned (account has no permissions). When roles change, denormalizedPermissions and denormalizedApplicationCodes are automatically updated.',
  })
  roleIds?: string[];

  @ApiProperty({
    type: [String],
    description:
      'Many-to-many relationship defining which tenants (organizations) this account belongs to. Enables multi-tenancy where one account can access multiple organizations. NULL or empty indicates no tenant associations. When tenants change, denormalizedTenantIds is automatically updated. Used for data isolation and access control in multi-tenant environments.',
  })
  tenantIds?: string[];

  @ApiProperty({
    type: () => IamUpdateUserByIdDto,
    description:
      "One-to-one relationship to the user profile containing personal information. For USER type accounts, this links to the associated user profile with name, surname, password, and other personal details. NULL for SERVICE type accounts which don't have user profiles. The user entity contains authentication credentials and personal data.",
  })
  user?: WrapperType<IamUpdateUserByIdDto>;
}
