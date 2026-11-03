import { ApiProperty } from '@nestjs/swagger';

export class IamActivateTwoFactorMeAccountDto {
  @ApiProperty({
    type: String,
    description:
      'Current six-digit code of the pending secret. Verified under the second-factor lockout; on success 2FA becomes active.',
  })
  code: string;
}
