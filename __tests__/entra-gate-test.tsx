import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { resetEntraWarning } from '../src/api/entraConfig';
import { EntraGate } from '../src/auth/EntraGate';

describe('Entra gate', () => {
  it('renders the app when Entra is not configured', async () => {
    await render(
      <EntraGate active={false}>
        <Text>Cameras</Text>
      </EntraGate>,
    );
    expect(screen.getByText('Cameras')).toBeTruthy();
    expect(screen.queryByTestId('entra-sign-in')).toBeNull();
  });

  it('asks for sign-in when Entra is configured and no account is present', async () => {
    const signIn = jest.fn(async () => undefined);
    await render(
      <EntraGate active prepare={async () => null} signIn={signIn} account={() => null}>
        <Text>Cameras</Text>
      </EntraGate>,
    );
    await fireEvent.press(await screen.findByTestId('entra-sign-in'));
    expect(signIn).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Cameras')).toBeNull();
  });

  it('shows the missing setting names instead of opening the app', async () => {
    resetEntraWarning();
    const warnings: string[] = [];
    const original = console.warn;
    console.warn = (message?: unknown) => {
      warnings.push(String(message));
    };
    try {
      await render(
        <EntraGate active={false} missing={['EXPO_PUBLIC_ENTRA_TENANT_ID', 'EXPO_PUBLIC_ENTRA_API_SCOPE']}>
          <Text>Cameras</Text>
        </EntraGate>,
      );
      expect(
        screen.getByText('Entra sign-in is incomplete. Missing EXPO_PUBLIC_ENTRA_TENANT_ID, EXPO_PUBLIC_ENTRA_API_SCOPE.'),
      ).toBeTruthy();
      expect(screen.queryByText('Cameras')).toBeNull();
      expect(warnings.join(' ')).toContain('EXPO_PUBLIC_ENTRA_TENANT_ID');
      expect(warnings.join(' ')).toContain('EXPO_PUBLIC_ENTRA_API_SCOPE');
      expect(warnings.join(' ')).not.toContain('client-placeholder');
    } finally {
      console.warn = original;
    }
  });

  it('opens the app after a signed-in account is restored', async () => {
    await render(
      <EntraGate active prepare={async () => ({ username: 'signed-in-user' })}>
        <Text>Cameras</Text>
      </EntraGate>,
    );
    expect(await screen.findByText('Cameras')).toBeTruthy();
  });
});
