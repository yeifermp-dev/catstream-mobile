/** Committed EAS project id. Override with EXPO_PUBLIC_EAS_PROJECT_ID. */
export const EAS_PROJECT_ID = '08b56704-e586-43f7-b83c-24aa7c07400d';

export function easProjectIdFromEnv(value: string | undefined): string {
  const trimmed = value?.trim();
  if (trimmed) return trimmed;
  return EAS_PROJECT_ID;
}
