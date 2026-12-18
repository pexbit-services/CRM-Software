/** Tiny className joiner (motion-primitives style). */
export function cn(...parts) {
  return parts.flat().filter(Boolean).join(' ');
}
