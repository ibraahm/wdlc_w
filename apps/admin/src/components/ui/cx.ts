type ClassValue = string | false | null | undefined;

/** Joins class names, skipping the falsy ones. */
export function cx(...parts: ClassValue[]) {
  return parts.filter(Boolean).join(' ');
}
