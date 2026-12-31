/**
 * Module: Shared regular expressions
 * Shared literal escaping for internal regular expressions.
 * Callers construct their own patterns so user-provided names remain literal.
 */

/** Escape a string before interpolating it into a regular expression. */
export function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
