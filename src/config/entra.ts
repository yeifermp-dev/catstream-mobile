export interface EntraConfig {
  tenantId: string;
  clientId: string;
  apiScope: string;
}

export interface EntraEnvValues {
  tenantId: string;
  clientId: string;
  apiScope: string;
}

export const ENTRA_ENV_KEYS = [
  'EXPO_PUBLIC_ENTRA_TENANT_ID',
  'EXPO_PUBLIC_ENTRA_CLIENT_ID',
  'EXPO_PUBLIC_ENTRA_API_SCOPE',
] as const;

export type EntraEnvKey = (typeof ENTRA_ENV_KEYS)[number];

export type EntraEnvStatus =
  | { status: 'off' }
  | { status: 'incomplete'; missing: EntraEnvKey[] }
  | { status: 'ready'; config: EntraConfig };

/** Public Entra login host. The tenant id is the only variable part. */
export const ENTRA_AUTHORITY_HOST = 'https://login.microsoftonline.com';

function trimmed(value: string | undefined): string {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Each EXPO_PUBLIC_ENTRA_* read is a literal `process.env.NAME`.
 * Expo inlines only that form. A dynamic lookup or passing the env object
 * into another function stays empty in the web bundle.
 */
export function readEntraValues(): EntraEnvValues {
  return {
    tenantId: trimmed(process.env.EXPO_PUBLIC_ENTRA_TENANT_ID),
    clientId: trimmed(process.env.EXPO_PUBLIC_ENTRA_CLIENT_ID),
    apiScope: trimmed(process.env.EXPO_PUBLIC_ENTRA_API_SCOPE),
  };
}

export function classifyEntraValues(values: EntraEnvValues): EntraEnvStatus {
  const missing: EntraEnvKey[] = [];
  if (!values.tenantId) missing.push('EXPO_PUBLIC_ENTRA_TENANT_ID');
  if (!values.clientId) missing.push('EXPO_PUBLIC_ENTRA_CLIENT_ID');
  if (!values.apiScope) missing.push('EXPO_PUBLIC_ENTRA_API_SCOPE');
  if (missing.length === ENTRA_ENV_KEYS.length) return { status: 'off' };
  if (missing.length > 0) return { status: 'incomplete', missing };
  return { status: 'ready', config: values };
}

export function readEntraStatus(): EntraEnvStatus {
  return classifyEntraValues(readEntraValues());
}

export function readEntraConfig(): EntraConfig | null {
  const status = readEntraStatus();
  return status.status === 'ready' ? status.config : null;
}

export function missingEntraKeys(): EntraEnvKey[] {
  const status = readEntraStatus();
  return status.status === 'incomplete' ? status.missing : [];
}

let warned = false;

/** Logs key names only. Values are never included. */
export function warnIncompleteEntra(missing: readonly string[], log: (message: string) => void = console.warn): void {
  if (missing.length === 0 || warned) return;
  warned = true;
  log(`Entra configuration is incomplete. Missing ${missing.join(', ')}.`);
}

export function resetEntraWarning(): void {
  warned = false;
}

export function entraAuthority(tenantId: string): string {
  return `${ENTRA_AUTHORITY_HOST}/${encodeURIComponent(tenantId)}`;
}

export function shouldUseEntra(platform: string, config: EntraConfig | null): boolean {
  return platform === 'web' && config != null;
}
