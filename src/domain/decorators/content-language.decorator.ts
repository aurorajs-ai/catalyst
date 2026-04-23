import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';

export const ContentLanguage = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  let request;

  if (context.getType<string>() === 'graphql') {
    request = GqlExecutionContext.create(context).getContext().req;
  } else if (context.getType() === 'http') {
    request = context.switchToHttp().getRequest();
  }

  // all headers are lowercase
  return request.headers['content-language'];
});
