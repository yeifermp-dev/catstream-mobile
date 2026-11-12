import { entraAuthority, readEntraConfig, shouldUseEntra } from '../src/api/entraConfig';

const configured = {
  EXPO_PUBLIC_ENTRA_TENANT_ID: 'tenant-placeholder',
  EXPO_PUBLIC_ENTRA_CLIENT_ID: 'client-placeholder',
  EXPO_PUBLIC_ENTRA_API_SCOPE: 'api://app-id/CatStream.Access',
};

describe('Entra config', () => {
  it('stays disabled when any public value is empty', () => {
    expect(readEntraConfig({})).toBeNull();
    expect(
      readEntraConfig({
        EXPO_PUBLIC_ENTRA_TENANT_ID: 'tenant-placeholder',
        EXPO_PUBLIC_ENTRA_CLIENT_ID: '',
        EXPO_PUBLIC_ENTRA_API_SCOPE: configured.EXPO_PUBLIC_ENTRA_API_SCOPE,
      }),
    ).toBeNull();
    expect(shouldUseEntra('web', null)).toBe(false);
    expect(shouldUseEntra('ios', readEntraConfig(configured))).toBe(false);
  });

  it('enables web sign-in only when tenant, client, and scope are set', () => {
    const config = readEntraConfig(configured);
    expect(config).toEqual({
      tenantId: 'tenant-placeholder',
      clientId: 'client-placeholder',
      apiScope: 'api://app-id/CatStream.Access',
    });
    expect(shouldUseEntra('web', config)).toBe(true);
    expect(entraAuthority('tenant-placeholder')).toBe(
      'https://login.microsoftonline.com/tenant-placeholder',
    );
  });
});
