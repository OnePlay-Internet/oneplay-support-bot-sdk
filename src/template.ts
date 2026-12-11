function lookup(scope: Record<string, unknown>, path: string): unknown {
  let value: unknown = scope;
  for (const key of path.split(".")) {
    if (typeof value !== "object" || value === null) return undefined;
    value = (value as Record<string, unknown>)[key];
  }
  return value;
}

/** Replaces `{{path.to.value}}` placeholders. Unknown paths render as an empty string. */
export function formatTemplate(template: string, scope: Record<string, unknown>): string {
  return template.replace(/\{\{\s*([\w$.-]+)\s*\}\}/g, (_match, path: string) => {
    const value = lookup(scope, path);
    return value === undefined || value === null ? "" : String(value);
  });
}
