// Immutable set by dot-path: setIn(obj, "a.b.c", 1)
export function setIn<T extends object>(obj: T, path: string, value: unknown): T {
  const [head, ...rest] = path.split(".");
  const current = (obj as Record<string, unknown>)[head];

  if (Array.isArray(obj)) {
    const copy = [...obj];
    copy[Number(head)] =
      rest.length === 0
        ? value
        : setIn(copy[Number(head)] ?? {}, rest.join("."), value);
    return copy as unknown as T;
  }

  return {
    ...obj,
    [head]:
      rest.length === 0
        ? value
        : setIn(
            (current && typeof current === "object" ? current : {}) as object,
            rest.join("."),
            value,
          ),
  };
}

// Read by dot-path (used to check the existing value's type)
export function getIn(obj: unknown, path: string): unknown {
  return path
    .split(".")
    .reduce<unknown>(
      (acc, key) =>
        acc && typeof acc === "object"
          ? (acc as Record<string, unknown>)[key]
          : undefined,
      obj,
    );
}