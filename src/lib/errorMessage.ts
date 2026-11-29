/** User-facing text from a thrown value. Unknown throws use the fallback. */
export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}
