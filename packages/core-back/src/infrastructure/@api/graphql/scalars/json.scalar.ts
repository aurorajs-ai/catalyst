import { CustomScalar, Scalar } from '@nestjs/graphql';
import { ValueNode } from 'graphql';

@Scalar('JSON', (_type) => JsonScalar)
export class JsonScalar implements CustomScalar<any, any> {
  description = 'Any custom scalar type';

  // A string is a JSON value like any other, never a document to parse.
  serialize(value: any): any {
    return value;
  }

  parseValue(value: any): object {
    return value;
  }

  parseLiteral(ast: ValueNode): object {
    return <object>(<unknown>('value' in ast ? ast.value : undefined));
  }
}
