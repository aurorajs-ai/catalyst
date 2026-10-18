import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Narrow REST body of the self-service profile update. It declares no id, password, roles,
 * tenants, scopes or active flag; a key the body carries beyond these is dropped by the handler.
 */
export class IamUpdateMeUserDto {
  @ApiProperty({ type: String, description: "User's first name." })
  name?: string;

  @ApiProperty({ type: String, description: "User's last name." })
  surname?: string;

  @ApiProperty({ type: String, description: "User's mobile phone number." })
  mobile?: string;

  @ApiProperty({ type: String, description: "User's preferred language id." })
  langId?: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      "User's profile photo as a `data:<mimetype>;base64,<payload>` URI. Only PNG, JPEG and WebP, at most 64 KB once decoded. NULL removes the photo.",
  })
  avatar?: string | null;
}

export class IamUpdateMeAccountDto {
  @ApiProperty({ type: String, description: 'Primary email address of the account.' })
  email?: string;

  @ApiProperty({ type: String, description: 'Unique username of the account.' })
  username?: string;

  @ApiProperty({
    type: String,
    required: false,
    description:
      'Current password of the account. Required only when the email changes; verified, never stored or returned.',
  })
  currentPassword?: string;

  @ApiProperty({
    type: () => IamUpdateMeUserDto,
    description: 'Personal data of the account user.',
  })
  user?: WrapperType<IamUpdateMeUserDto>;
}
