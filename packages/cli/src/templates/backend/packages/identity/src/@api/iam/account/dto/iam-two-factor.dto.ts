import { ApiProperty } from '@nestjs/swagger';

export class IamTwoFactorStatusDto {
  @ApiProperty({ type: Boolean, description: 'The capability is enabled on this installation.' })
  isAvailable: boolean;

  @ApiProperty({ type: Boolean, description: 'The forced policy is on (only while available).' })
  isRequired: boolean;

  @ApiProperty({
    type: Boolean,
    description: 'Two-factor authentication is active for the account.',
  })
  isEnabled: boolean;

  @ApiProperty({ type: Number, description: 'Unused recovery codes left.' })
  remainingRecoveryCodes: number;
}

export class IamTwoFactorEnrollmentDto {
  @ApiProperty({ type: String, description: 'otpauth:// URI to render as a QR code.' })
  otpauthUri: string;

  @ApiProperty({
    type: String,
    description: 'Base32 secret, returned only by the call that generated it.',
  })
  secret: string;
}

export class IamTwoFactorRecoveryCodesDto {
  @ApiProperty({
    type: [String],
    description: 'Ten one-shot recovery codes, returned only by the call that generated them.',
  })
  recoveryCodes: string[];
}
