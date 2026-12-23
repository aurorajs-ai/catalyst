interface JsonSchemaNode {
  properties?: Record<string, JsonSchemaNode>;
  items?: JsonSchemaNode;
  anyOf?: JsonSchemaNode[];
}

/**
 * The paths of the output fields and list items of an agent, as descriptions and comparators name
 * them: `header.total`, `matches[].value`.
 */
export function toolsAgentOutputPaths(outputSchema: string): Set<string> {
  const paths = new Set<string>();

  const enter = (node: JsonSchemaNode, path: string): void => {
    for (const branch of node.anyOf ?? [node]) {
      for (const [name, child] of Object.entries(branch.properties ?? {})) {
        const childPath = path ? `${path}.${name}` : name;
        paths.add(childPath);
        enter(child, childPath);
      }
      if (branch.items) {
        paths.add(`${path}[]`);
        enter(branch.items, `${path}[]`);
      }
    }
  };

  enter(JSON.parse(outputSchema) as JsonSchemaNode, '');

  return paths;
}
