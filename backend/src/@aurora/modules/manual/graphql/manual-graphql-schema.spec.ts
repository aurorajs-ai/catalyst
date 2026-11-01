import { buildSchema, getNamedType, GraphQLObjectType, isNonNullType } from 'graphql';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

describe('manual.graphql', () => {
  const schema = buildSchema(readFileSync(join(import.meta.dirname, 'manual.graphql'), 'utf8'));
  const tourType = schema.getType('ManualTour') as GraphQLObjectType;

  it('exposes the chapter title of a tour as a required String', () => {
    const title = tourType.getFields().title;

    expect(title).toBeDefined();
    expect(getNamedType(title.type).name).toBe('String');
    expect(isNonNullType(title.type)).toBe(true);
  });

  it('exposes the screen kind of a tour as a nullable String', () => {
    const screen = tourType.getFields().screen;

    expect(screen).toBeDefined();
    expect(getNamedType(screen.type).name).toBe('String');
    expect(isNonNullType(screen.type)).toBe(false);
  });
});
