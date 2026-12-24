/** Returns the ids as a new list, with `id` added or removed. */
export function withToggledId(ids: ReadonlySet<string>, id: string, included: boolean): string[] {
  return included
    ? Array.from(new Set([...ids, id]))
    : Array.from(ids).filter((currentId) => currentId !== id);
}
