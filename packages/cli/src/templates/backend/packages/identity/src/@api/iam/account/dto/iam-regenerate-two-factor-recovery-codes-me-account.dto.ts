import { ApiProperty } from '@nestjs/swagger';

export class IamRegenerateTwoFactorRecoveryCodesMeAccountDto {
  @ApiProperty({
    type: String,
    description:
      'Current six-digit code. A recovery code is not accepted: it belongs to the set being replaced.',
  })
  code: string;
}
