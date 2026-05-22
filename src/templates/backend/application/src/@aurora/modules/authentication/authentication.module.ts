import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { authenticationStrategyProvider } from './infrastructure/factory/authentication-strategy.factory';
import { AuroraHubConsumerAdapter } from './infrastructure/strategies/aurora-hub-consumer.adapter';
import { JwtPassportStrategy } from './infrastructure/strategies/jwt-passport.strategy';

@Module({
  imports: [PassportModule.register({ defaultStrategy: 'jwt' })],
  providers: [AuroraHubConsumerAdapter, authenticationStrategyProvider, JwtPassportStrategy],
  exports: [authenticationStrategyProvider, JwtPassportStrategy],
})
export class AuthenticationModule {}
