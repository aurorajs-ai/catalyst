import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';

// normally user is implements for @apps/o-auth/shared/strategies/jwt.strategy.ts in validate method
export const CurrentAccount = createParamDecorator(
  (
    data: { accountContainer: string } = { accountContainer: 'user' },
    context: ExecutionContext,
  ) => {
    if (context.getType<string>() === 'graphql') {
      const ctx = GqlExecutionContext.create(context);
      return ctx.getContext().req[data.accountContainer];
    } else if (context.getType() === 'http') {
      return context.switchToHttp().getRequest()[data.accountContainer];
    }
  },
);
