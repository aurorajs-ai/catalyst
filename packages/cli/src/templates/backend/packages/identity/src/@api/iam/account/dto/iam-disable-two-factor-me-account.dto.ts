import { ApiPropertyOptional } from '@nestjs/swagger';

export class IamDisableTwoFactorMeAccountDto {
  @ApiPropertyOptional({
    type: String,
    description: 'Current six-digit code. Send exactly one of `code` and `recoveryCode`.',
  })
  code?: string;

  @ApiPropertyOptional({
    type: String,
    description:
      'An unused recovery code; it is consumed. Send exactly one of `code` and `recoveryCode`.',
  })
  recoveryCode?: string;
}
