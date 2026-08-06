type ClassValue = string | number | false | null | undefined;

/**
 * Joins truthy class name values with a single space. Kept dependency-free
 * for now; can be swapped for `clsx`/`tailwind-merge` if class conflicts
 * become a problem as the UI grows.
 */
export function cn(...values: ClassValue[]): string {
  return values.filter(Boolean).join(" ");
}
