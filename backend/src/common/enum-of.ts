/**
 * `{ A: 'A', B: 'B' }` for a list of string literals, so code comparing against
 * an untyped column names a member of the list instead of retyping the literal.
 */
export const enumOf = <T extends string>(values: readonly T[]) =>
  Object.fromEntries(values.map((v) => [v, v])) as { readonly [K in T]: K };
