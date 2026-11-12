import { transformSync } from '@babel/core';

const fs = require('fs') as { readFileSync(file: string, encoding: 'utf8'): string };
const path = require('path') as { join(...parts: string[]): string };

const entraSource = fs.readFileSync(path.join(process.cwd(), 'src/api/entraConfig.ts'), 'utf8');
const configSource = fs.readFileSync(path.join(process.cwd(), 'app.config.ts'), 'utf8');

const KEYS = [
  'EXPO_PUBLIC_ENTRA_TENANT_ID',
  'EXPO_PUBLIC_ENTRA_CLIENT_ID',
  'EXPO_PUBLIC_ENTRA_API_SCOPE',
] as const;

describe('Entra env inlining', () => {
  it('reads each public Entra value as a literal process.env property', () => {
    for (const source of [entraSource, configSource]) {
      for (const key of KEYS) {
        expect(source).toContain(`process.env.${key}`);
      }
      expect(source).not.toMatch(/process\.env\[/);
    }
  });

  it('lets the Expo production transform replace those literals', () => {
    const previous = {
      EXPO_PUBLIC_ENTRA_TENANT_ID: process.env.EXPO_PUBLIC_ENTRA_TENANT_ID,
      EXPO_PUBLIC_ENTRA_CLIENT_ID: process.env.EXPO_PUBLIC_ENTRA_CLIENT_ID,
      EXPO_PUBLIC_ENTRA_API_SCOPE: process.env.EXPO_PUBLIC_ENTRA_API_SCOPE,
    };
    process.env.EXPO_PUBLIC_ENTRA_TENANT_ID = 'tenant-placeholder';
    process.env.EXPO_PUBLIC_ENTRA_CLIENT_ID = 'client-placeholder';
    process.env.EXPO_PUBLIC_ENTRA_API_SCOPE = 'api://app-id/CatStream.Access';
    try {
      const plugin = require('babel-preset-expo/build/plugins/inline-env-vars').expoInlineEnvVars;
      const transformed = transformSync(entraSource, {
        filename: 'src/api/entraConfig.ts',
        babelrc: false,
        configFile: false,
        presets: ['@babel/preset-typescript'],
        plugins: [plugin],
        caller: { name: 'metro', isDev: false, platform: 'web' } as never,
      });
      const code = transformed?.code ?? '';
      expect(code).toContain('tenant-placeholder');
      expect(code).toContain('client-placeholder');
      expect(code).toContain('api://app-id/CatStream.Access');
      for (const key of KEYS) {
        expect(code).not.toContain(`process.env.${key}`);
      }
    } finally {
      for (const key of KEYS) {
        if (previous[key] === undefined) delete process.env[key];
        else process.env[key] = previous[key];
      }
    }
  });
});
