import { ApiProperty } from '@nestjs/swagger';

export class IamResetPasswordUserDto {
  @ApiProperty({
    type: String,
    description: 'Token received in the password reset link. Single use and short lived.',
  })
  token: string;

  @ApiProperty({
    type: String,
    description:
      'New password, at least 8 characters. Stored as a bcrypt hash; every session of the account is revoked afterwards.',
  })
  password: string;
}
