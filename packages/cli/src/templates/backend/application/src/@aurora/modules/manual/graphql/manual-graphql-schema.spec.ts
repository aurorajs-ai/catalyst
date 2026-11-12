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

  it('takes an optional route on manualSearch', () => {
    const queryType = schema.getType('Query') as GraphQLObjectType;
    const route = queryType.getFields().manualSearch?.args.find(({ name }) => name === 'route');

    expect(route).toBeDefined();
    expect(getNamedType(route!.type).name).toBe('String');
    expect(isNonNullType(route!.type)).toBe(false);
  });

  it('exposes the guided actions of a chapter as a required list of required ManualIndexAction', () => {
    const chapterType = schema.getType('ManualIndexChapter') as GraphQLObjectType;
    const actions = chapterType.getFields().actions;

    expect(actions).toBeDefined();
    expect(String(actions.type)).toBe('[ManualIndexAction!]!');
  });

  it('describes a ManualIndexAction with id, route, kind, label and an optional tourId and detailMode, and no permission', () => {
    const actionType = schema.getType('ManualIndexAction') as GraphQLObjectType;
    const fields = actionType.getFields();

    expect(Object.keys(fields).sort()).toEqual([
      'detailMode',
      'id',
      'kind',
      'label',
      'route',
      'tourId',
    ]);
    expect(String(fields.id.type)).toBe('ID!');
    expect(String(fields.route.type)).toBe('String!');
    expect(String(fields.kind.type)).toBe('String!');
    expect(String(fields.label.type)).toBe('String!');
    expect(String(fields.tourId.type)).toBe('String');
    expect(String(fields.detailMode.type)).toBe('String');
  });
});
