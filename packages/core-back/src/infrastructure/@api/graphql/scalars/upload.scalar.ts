import { CustomScalar, Scalar } from '@nestjs/graphql';
import GraphQLUpload from 'graphql-upload/GraphQLUpload.mjs';

// The methods must stay synchronous: GraphQL does not await them, so a rejected promise skips
// validation and, if no resolver awaits it, ends the process as an unhandled rejection.
@Scalar('Upload', (_type) => UploadScalar)
export class UploadScalar implements CustomScalar<any, any> {
  description = 'Upload custom scalar type';

  parseValue(value: any): any {
    return GraphQLUpload.parseValue(value);
  }

  serialize(value: any): any {
    return GraphQLUpload.serialize(value);
  }

  parseLiteral(ast: any): any {
    return GraphQLUpload.parseLiteral(ast, null);
  }
}
