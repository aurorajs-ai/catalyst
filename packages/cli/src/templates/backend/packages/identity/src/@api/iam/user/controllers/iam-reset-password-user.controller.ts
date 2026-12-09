/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/user.module.yaml
 */
import { IamResetPasswordUserDto } from '@api/iam/user/index.js';
import { IamResetPasswordUserHandler } from '@app/iam/user/index.js';
import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';

const THROTTLE_LIMIT = Number(process.env.THROTTLE_IAM_PASSWORD_RESET_LIMIT ?? 5);
const THROTTLE_TTL_MS = Number(process.env.THROTTLE_IAM_PASSWORD_RESET_TTL_MS ?? 60_000);

/**
 * Public endpoint (no @Auth): the single-use token IS the proof of identity. REST only. No
 * @Auditing, @Timezone or constraint parameter on purpose — the token and the password must have
 * no path into audit data.
 */
@ApiTags('[iam] user')
@Controller('iam/user/reset-password')
export class IamResetPasswordUserController {
  constructor(private readonly handler: IamResetPasswordUserHandler) {}

  @Post()
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: THROTTLE_LIMIT, ttl: THROTTLE_TTL_MS } })
  @ApiOperation({ summary: 'Set a new password with a password reset token and end all sessions' })
  @ApiOkResponse({ description: 'The password was changed.', type: Boolean })
  async main(@Body() payload: IamResetPasswordUserDto): Promise<boolean> {
    // Only the declared keys are forwarded: an extra `id` can never select the target.
    return await this.handler.main({ token: payload.token, password: payload.password });
  }
}
