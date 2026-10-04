/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
import { IamAccountDto } from '@api/iam/account/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class IamUserDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the user. UUID v4 format, generated automatically on creation. Used as primary key for referencing this user across the system.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      "Auto-incrementing sequential identifier for the user. Used for internal ordering, optimized queries, and legacy system compatibility. Unlike the UUID 'id', this provides a human-readable sequential number.",
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Reference to the associated account entity (one-to-one relationship). Each user must be linked to exactly one account, which handles authentication, authorization, and role assignments. The account contains type, email, username, and OAuth client information. This separation allows service accounts to exist without user profiles, while user accounts always have profile data. Must reference an existing active account.',
    example: '2416bff4-0667-5c51-bfa8-728f9a07454f',
  })
  accountId: string;

  @ApiProperty({
    type: () => IamAccountDto,
    description:
      'Reference to the associated account entity (one-to-one relationship). Each user must be linked to exactly one account, which handles authentication, authorization, and role assignments. The account contains type, email, username, and OAuth client information. This separation allows service accounts to exist without user profiles, while user accounts always have profile data. Must reference an existing active account.',
  })
  account?: WrapperType<IamAccountDto>;

  @ApiProperty({
    type: String,
    description:
      "User's first name or given name. Required field for all user accounts. Used in UI displays, email communications, and audit logs. Maximum 128 characters to accommodate international names with special characters. Should be stored as provided by the user without normalization to respect cultural naming conventions. This is separate from the account username used for authentication.",
  })
  name: string;

  @ApiProperty({
    type: String,
    description:
      "User's last name or family name. Optional field (NULL allowed) as some cultures may not use surnames. Maximum 255 characters to accommodate compound or hyphenated surnames. Used together with 'name' for full name display and formal communications. NULL indicates no surname provided or applicable.",
  })
  surname?: string;

  @ApiProperty({
    type: String,
    description:
      "User's profile photo as an inline data URI (`data:<mimetype>;base64,<payload>`). Only PNG, JPEG and WebP are accepted, at most 64 KB once decoded; the self-service write (iamUpdateMeAccount) validates the declared type, the magic number and the size, and NULL removes the photo. NULL indicates no photo set (the UI shows initials on a colour derived from the account id). Never carried in listings or in the cached principal; read through iamMeAvatarAccount. Used in the user menu and the account profile dialog.",
  })
  avatar?: string;

  @ApiProperty({
    type: String,
    description:
      "User's mobile phone number in international format. Optional field (NULL allowed). Maximum 64 characters to accommodate international numbers with country codes and extensions. Should be stored in E.164 format when possible (e.g., +14155552671) for consistency. Used for SMS notifications, 2FA via SMS, and emergency contact. NULL indicates no mobile number provided. Consider GDPR implications for storage.",
  })
  mobile?: string;

  @ApiProperty({
    type: String,
    description:
      "Reference to the user's preferred language/locale for UI and communications. Links to common/lang module for internationalization (i18n) support. NULL indicates system default language should be used. When set, all emails, notifications, and UI elements should be rendered in this language. Example: links to 'en-US', 'es-ES', 'fr-FR' language records. Used by frontend for locale selection and backend for localized email templates.",
  })
  langId?: string;

  @ApiProperty({
    type: String,
    description:
      'Hashed password for user authentication. NEVER stored in plain text. Aurora automatically applies bcrypt hashing with salt (work factor 10-12). Maximum 255 characters to accommodate hashed output (bcrypt produces 60 chars, but allows room for future algorithm changes). Required field - users must set password on creation. Updated through secure password change flows with current password verification. Used in authentication middleware for login validation. Password reset flows bypass this through token-based validation (see rememberToken). Minimum requirements enforced at application layer: 8+ characters, complexity rules.',
  })
  password: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates whether two-factor authentication (2FA/MFA) is enabled for this user. When true, login requires both password AND time-based one-time password (TOTP) from authenticator app. Defaults to false (2FA disabled) - users must explicitly enable and configure 2FA. When enabled, twoFactorAuthenticationSecret must be set. Enhances account security by requiring a second authentication factor. Cannot be disabled without proper identity verification to prevent account takeover.',
  })
  isTwoFactorAuthenticationEnabled: boolean;

  @ApiProperty({
    type: String,
    description:
      'Base32-encoded secret key for TOTP (Time-based One-Time Password) generation. Up to 32 characters in Base32 alphabet (A-Z, 2-7) per RFC 4648 and RFC 6238. Longer secrets (160+ bits) provide stronger security against brute-force attacks. NULL when 2FA is disabled. Generated during 2FA setup and shared with user via QR code for authenticator app (Google Authenticator, Authy, etc.). MUST be stored encrypted at rest for security. Used by authentication service to validate TOTP codes during login. Should NEVER be exposed in APIs or logs. If compromised, must be regenerated through 2FA reset flow. Paired with isTwoFactorAuthenticationEnabled.',
  })
  twoFactorAuthenticationSecret?: string;

  @ApiProperty({
    type: String,
    description:
      'SHA-256 hex digest of the password-reset token emailed to the user; the plaintext token is never stored. NULL when no reset is pending. Only one link is live per user: requesting a new one overwrites the digest and so invalidates the previous link. Cleared when the link is used to set a new password. Looked up by exact digest match, together with rememberTokenExpiresAt. NEVER expose it in logs, error messages or API responses.',
  })
  rememberToken?: string;

  @ApiProperty({
    type: String,
    description:
      'Instant after which the password-reset link stored in rememberToken is no longer accepted. NULL when no reset is pending. Computed from the database clock when the link is issued and compared against the same clock when it is used, so application-server clock skew cannot extend a link. Written only by the backend, never by a client. Cleared together with rememberToken when the link is used.',
  })
  rememberTokenExpiresAt?: string;

  @ApiProperty({
    type: Object,
    description:
      'Optional JSONB field for storing custom user metadata and preferences. Use for application-specific data that doesn\'t warrant dedicated columns. Common uses: UI preferences (theme, layout), notification settings, onboarding status, feature flags, custom profile fields, integration metadata. NULL indicates no custom metadata. Uses JSONB (PostgreSQL) for efficient querying and indexing. No schema validation - structure determined by application. Example: {"theme": "dark", "emailNotifications": true, "onboardingComplete": true} Avoid storing sensitive data here - use dedicated encrypted fields instead.',
  })
  meta?: any;

  @ApiProperty({
    type: Number,
    description:
      'Consecutive failed password logins since the last success or lock. Incremented atomically by the login flow; when it reaches OAUTH_LOGIN_MAX_ATTEMPTS the account is locked and the counter returns to zero. Written only by the backend, never by a client.',
  })
  failedLoginAttempts: number;

  @ApiProperty({
    type: String,
    description:
      'Instant until which password login is refused for this user. NULL means not locked. While it lies in the future the login answers the same invalid_grant as a wrong password and does not touch the counter. Written only by the backend, never by a client.',
  })
  lockedUntil?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the user profile was created. Automatically set on record insertion. Part of audit trail for compliance and user lifecycle tracking. Used for reporting on user registration patterns and account age calculations. Important for GDPR data retention policies and user activity analysis.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last modification to this user profile. Automatically updated on any field change. Used for tracking profile changes, cache invalidation, and security audits. Important for detecting suspicious account modifications and compliance with data change tracking requirements. Critical for audit logs when combined with hasAuditing=true for tracking who made changes.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp for user accounts. NULL indicates an active user. When set, the user is excluded from normal queries but preserved for audit trail, legal compliance, and data retention policies. Soft-deleted users cannot authenticate or be assigned to new resources. Used for GDPR "right to be forgotten" compliance while maintaining referential integrity for historical records (orders, audit logs, etc.). Consider anonymization of PII data (name, email, mobile) after soft delete for privacy compliance.',
  })
  deletedAt?: string;
}
