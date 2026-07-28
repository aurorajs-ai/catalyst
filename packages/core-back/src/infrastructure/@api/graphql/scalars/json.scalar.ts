import { CustomScalar, Scalar } from '@nestjs/graphql';
import { ValueNode } from 'graphql';

@Scalar('JSON', (_type) => JsonScalar)
export class JsonScalar implements CustomScalar<any, any> {
  description = 'Any custom scalar type';

  serialize(value: any): object {
    if (typeof value === 'string') return JSON.parse(value);
    return value;
  }

  parseValue(value: any): object {
    return value;
  }

  parseLiteral(ast: ValueNode): object {
    return <object>(<unknown>('value' in ast ? ast.value : undefined));
  }
}
