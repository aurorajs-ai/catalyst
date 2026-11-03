import { ApiProperty } from '@nestjs/swagger';

export class IamChangePasswordMeAccountDto {
  @ApiProperty({
    type: String,
    description:
      'Current password of the authenticated account. Verified server side with the sign-in verifier; a failure counts as a failed login attempt.',
  })
  currentPassword: string;

  @ApiProperty({
    type: String,
    description:
      'New password. Stored as a bcrypt hash; every token and session of the account is revoked afterwards, the calling one included.',
  })
  newPassword: string;
}
