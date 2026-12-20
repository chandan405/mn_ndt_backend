export function sanitizeObjectKeys<T>(input: T): T {
  if (Array.isArray(input)) {
    const items: unknown[] = input.map((item: unknown) => sanitizeObjectKeys(item));
    return items as T;
  }
  if (input !== null && typeof input === 'object' && !(input instanceof Date)) {
    const clean: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      clean[key] = sanitizeObjectKeys(value);
    }
    return clean as T;
  }
  return input;
}

export function stripHtmlTags(value: string): string {
  return value.replace(/<[^>]*>?/gm, '').trim();
}
