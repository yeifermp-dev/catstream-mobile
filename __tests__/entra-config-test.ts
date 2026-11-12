import {
  classifyEntraValues,
  entraAuthority,
  missingEntraKeys,
  readEntraConfig,
  resetEntraWarning,
  shouldUseEntra,
  warnIncompleteEntra,
} from '../src/api/entraConfig';

const ready = {
  tenantId: 'tenant-placeholder',
  clientId: 'client-placeholder',
  apiScope: 'api://app-id/CatStream.Access',
};

describe('Entra config', () => {
  afterEach(() => {
    resetEntraWarning();
  });

  it('stays off when every public value is empty', () => {
    expect(classifyEntraValues({ tenantId: '', clientId: '', apiScope: '' })).toEqual({ status: 'off' });
    expect(shouldUseEntra('web', null)).toBe(false);
    expect(shouldUseEntra('ios', ready)).toBe(false);
    expect(readEntraConfig()).toBeNull();
    expect(missingEntraKeys()).toEqual([]);
  });

  it('names the missing keys and does not treat a partial config as signed-out', () => {
    const status = classifyEntraValues({
      tenantId: '',
      clientId: 'client-placeholder',
      apiScope: '',
    });
    expect(status).toEqual({
      status: 'incomplete',
      missing: ['EXPO_PUBLIC_ENTRA_TENANT_ID', 'EXPO_PUBLIC_ENTRA_API_SCOPE'],
    });
    const warnings: string[] = [];
    warnIncompleteEntra(status.status === 'incomplete' ? status.missing : [], (message) => {
      warnings.push(message);
    });
    warnIncompleteEntra(['EXPO_PUBLIC_ENTRA_TENANT_ID'], (message) => {
      warnings.push(message);
    });
    expect(warnings).toEqual([
      'Entra configuration is incomplete. Missing EXPO_PUBLIC_ENTRA_TENANT_ID, EXPO_PUBLIC_ENTRA_API_SCOPE.',
    ]);
    expect(warnings.join(' ')).not.toContain('client-placeholder');
  });

  it('enables web sign-in only when tenant, client, and scope are set', () => {
    expect(classifyEntraValues(ready)).toEqual({ status: 'ready', config: ready });
    expect(shouldUseEntra('web', ready)).toBe(true);
    expect(entraAuthority('tenant-placeholder')).toBe(
      'https://login.microsoftonline.com/tenant-placeholder',
    );
  });
});
