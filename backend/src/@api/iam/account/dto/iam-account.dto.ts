/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccountTypeEnum } from '@api/graphql.js';
import { IamRoleDto } from '@api/iam/role/index.js';
import { IamTenantDto } from '@api/iam/tenant/index.js';
import { IamUserDto } from '@api/iam/user/index.js';
import { OAuthClientDto } from '@api/o-auth/client/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class IamAccountDto {
  @ApiProperty({
    type: String,
    description: 'Unique identifier for the account. Used as primary key across the system.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      "Auto-incrementing sequential identifier for the account. Used for internal ordering and legacy system compatibility. Unlike the UUID 'id', this provides a human-readable sequential number.",
  })
  rowId: number;

  @ApiProperty({
    enum: IamAccountTypeEnum,
    description:
      'Type of account determining authentication and authorization behavior. USER: Regular user account with login credentials, associated with a person. SERVICE: Service account for API integrations and automated systems, typically without login UI access. Service accounts may have different permission scopes.',
    example: IamAccountTypeEnum.USER,
  })
  type: IamAccountTypeEnum;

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
  username: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates whether the account is currently active and allowed to authenticate. Defaults to false (inactive) for security - accounts must be explicitly activated after creation, typically after email verification or admin approval. Inactive accounts cannot log in or access protected resources. This is separate from soft-delete (deletedAt) - inactive accounts can be reactivated.',
    example: true,
  })
  isActive: boolean;

  @ApiProperty({
    type: String,
    description:
      'Reference to the OAuth client application that this account belongs to. Each account must be associated with exactly one OAuth client for proper authentication and authorization scoping. The client determines available permissions and resources for the account.',
    example: '589cf4d0-af83-5c3a-8683-3c162633d000',
  })
  clientId: string;

  @ApiProperty({
    type: () => OAuthClientDto,
    description: 'OAuthClient [input here api field description]',
  })
  client?: WrapperType<OAuthClientDto>;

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
    type: Array,
    description:
      "Denormalized array of application codes that this account has access to. Stored for query performance optimization to avoid joins. Should be kept in sync with the account's roles and permissions. Updated automatically when roles or permissions change. Required field - empty array indicates no application access.",
  })
  dApplicationCodes: string[];

  @ApiProperty({
    type: Object,
    description:
      'Denormalized JSON structure containing the flattened permission tree for this account. Combines permissions from all assigned roles for fast authorization checks. Structure: { "all": ["permission.name", ...], "[roleId]": ["permission.name", ...] }. Recalculated on account create, on account update with roleIds, and on every token issuance (password / authorization_code / refresh_token grants). Persist is write-only-if-changed: no UPDATE is issued when the snapshot is already current. A recalculation failure at token issuance is fail-soft (the stored snapshot is returned and the error is logged; the token issuance always succeeds). Required field - empty object indicates no permissions granted. Uses JSONB for efficient querying and indexing in PostgreSQL.',
  })
  dPermissions: any;

  @ApiProperty({
    type: Array,
    description:
      "Denormalized array of tenant IDs that this account belongs to. Stored for query performance to quickly filter data by tenant access. Derived from the account's direct tenant associations, extended with their current descendants when hasAddChildTenants is true. Recalculated on account create, on account update, and on every token issuance (password / authorization_code / refresh_token grants). Persist is write-only-if-changed: no UPDATE is issued when the snapshot is already current. A recalculation failure at token issuance is fail-soft (the stored snapshot is returned and the error is logged; the token issuance always succeeds). Required field - empty array indicates no tenant access.",
  })
  dTenants: string[];

  @ApiProperty({
    type: Array,
    description:
      "Denormalized array of the ancestor tenant IDs (parent, grandparent, up to the root) of the account's DIRECT tenant associations, deduplicated and excluding the direct tenants themselves. Independent of hasAddChildTenants. Walked in memory over the tenant rows with a visited set, so a parentId cycle or a self-parent ends the walk and a parentId that names no tenant ends that branch. Same lifecycle as dTenants: recalculated on account create, on account update that touches the tenant scope, and on every token issuance (password / authorization_code / refresh_token grants); persist is write-only-if-changed and a recalculation failure at token issuance is fail-soft. It is NOT an authorization boundary: it only decides which shared table views an account sees, never which data it reads. Using it as a data scope would open each account to the data of its parent tenants; tenant-scoped data keeps reading dTenants only. Empty array means no ancestors.",
  })
  dAncestorTenants: string[];

  @ApiProperty({
    type: Boolean,
    description:
      "Controls whether dTenants is widened to include descendant tenants of the account's direct tenant associations. When true, every recalculation of dTenants (account create, account update, and the token-issuance refresh) unions the direct tenants with their current descendants in the tenant tree; when false, dTenants holds only the direct associations. Persisted so that the token-issuance refresh - which has no other way to know the caller's original intent - can honor the same choice made when the account was created or last updated. Defaults to false, preserving today's behavior of no expansion unless explicitly requested.",
    example: true,
  })
  hasAddChildTenants: boolean;

  @ApiProperty({
    type: Object,
    description:
      "Optional JSON field for storing custom account metadata and properties. Use for application-specific data that doesn't warrant dedicated columns. Examples: UI preferences, feature flags, custom fields, integration metadata. NULL indicates no custom metadata. No schema validation - use carefully.",
  })
  meta?: any;

  @ApiProperty({
    type: () => [IamRoleDto],
    description:
      'Many-to-many relationship defining the roles assigned to this account. An account can have zero or more roles. Roles determine the permissions and access levels for the account. NULL or empty indicates no roles assigned (account has no permissions). When roles change, denormalizedPermissions and denormalizedApplicationCodes are automatically updated.',
  })
  roles?: WrapperType<IamRoleDto>[];

  @ApiProperty({
    type: () => [IamTenantDto],
    description:
      'Many-to-many relationship defining which tenants (organizations) this account belongs to. Enables multi-tenancy where one account can access multiple organizations. NULL or empty indicates no tenant associations. When tenants change, denormalizedTenantIds is automatically updated. Used for data isolation and access control in multi-tenant environments.',
  })
  tenants?: WrapperType<IamTenantDto>[];

  @ApiProperty({
    type: () => IamUserDto,
    description:
      "One-to-one relationship to the user profile containing personal information. For USER type accounts, this links to the associated user profile with name, surname, password, and other personal details. NULL for SERVICE type accounts which don't have user profiles. The user entity contains authentication credentials and personal data.",
  })
  user?: WrapperType<IamUserDto>;

  @ApiProperty({
    type: String,
    description:
      'Identity of the module that governs this account, if any. NULL means IAM manages the record directly through its own screens and API. A non-null value (e.g. "business-partner-portal") names the bounded context that created the account on IAM\'s behalf; only a caller declaring that same identity may update or delete it. Written server-side only, never supplied by a client.',
  })
  managedBy?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the account was created. Automatically set on record insertion. Part of audit trail.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the account was last updated. Automatically updated on any field modification. Part of audit trail.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL indicates an active (non-deleted) account. When set, the account is excluded from normal queries but preserved for audit trail and potential recovery. Soft-deleted accounts cannot authenticate. This is different from isActive=false: deleted accounts are permanently removed from operations, while inactive accounts can be reactivated.',
  })
  deletedAt?: string;
}
