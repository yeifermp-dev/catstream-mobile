export interface EntraConfig {
  tenantId: string;
  clientId: string;
  apiScope: string;
}

/** Public Entra login host. The tenant id is the only variable part. */
export const ENTRA_AUTHORITY_HOST = 'https://login.microsoftonline.com';

function trimmed(value: string | undefined): string {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Entra is enabled only when all three public values are non-empty.
 * An empty value keeps the existing Cloudflare Access cookie behavior.
 */
export function readEntraConfig(env: Record<string, string | undefined> = process.env): EntraConfig | null {
  const tenantId = trimmed(env.EXPO_PUBLIC_ENTRA_TENANT_ID);
  const clientId = trimmed(env.EXPO_PUBLIC_ENTRA_CLIENT_ID);
  const apiScope = trimmed(env.EXPO_PUBLIC_ENTRA_API_SCOPE);
  if (!tenantId || !clientId || !apiScope) return null;
  return { tenantId, clientId, apiScope };
}

export function entraAuthority(tenantId: string): string {
  return `${ENTRA_AUTHORITY_HOST}/${encodeURIComponent(tenantId)}`;
}

export function shouldUseEntra(platform: string, config: EntraConfig | null): boolean {
  return platform === 'web' && config != null;
}
