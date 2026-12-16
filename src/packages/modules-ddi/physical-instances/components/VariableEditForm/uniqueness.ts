export function normalizeForUniqueness(value: string): string {
  return value.trim();
}

export function duplicateKeys(items: { id: string; value: string }[]): Set<string> {
  return new Set(duplicateGroups(items).flatMap((group) => group.ids));
}

export function duplicateGroups(
  items: { id: string; value: string }[],
): { value: string; ids: string[] }[] {
  const idsByValue = new Map<string, string[]>();
  for (const { id, value } of items) {
    const key = normalizeForUniqueness(value);
    if (!key) continue;
    idsByValue.set(key, [...(idsByValue.get(key) ?? []), id]);
  }
  return [...idsByValue.entries()]
    .filter(([, ids]) => ids.length > 1)
    .map(([value, ids]) => ({ value, ids }));
}
