import { ApiProperty } from '@nestjs/swagger';

export class IamResetTwoFactorAccountDto {
  @ApiProperty({
    type: String,
    description: 'Id of the account whose two-factor authentication is cleared.',
  })
  id: string;
}
