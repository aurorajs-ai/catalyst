interface JsonSchemaNode {
  properties?: Record<string, JsonSchemaNode>;
  items?: JsonSchemaNode;
  anyOf?: JsonSchemaNode[];
  description?: string;
}

/**
 * The schema a provider receives: the text of the major version with the descriptions of the
 * version on their paths. Every key keeps its place, so the model answers in the declared order.
 */
export function toolsBuildAgentOutputSchema(
  outputSchema: string,
  descriptions: Record<string, string>,
): Record<string, unknown> {
  const schema = JSON.parse(outputSchema) as JsonSchemaNode;
  // The same walk as `toolsAgentOutputPaths`, which names the paths a description can have.
  const enter = (node: JsonSchemaNode, path: string): void => {
    for (const branch of node.anyOf ?? [node]) {
      for (const [name, child] of Object.entries(branch.properties ?? {})) {
        describe(child, path ? `${path}.${name}` : name);
      }
      if (branch.items) describe(branch.items, `${path}[]`);
    }
  };
  const describe = (node: JsonSchemaNode, path: string): void => {
    enter(node, path);
    if (Object.hasOwn(descriptions, path)) node.description = descriptions[path];
  };

  enter(schema, '');

  return schema as Record<string, unknown>;
}
