import { ApiProperty } from '@nestjs/swagger';

export class IamForgotPasswordUserDto {
  @ApiProperty({
    type: String,
    description:
      'Email of the account that forgot its password. The answer is the same whether or not the email belongs to an active account.',
  })
  email: string;
}
