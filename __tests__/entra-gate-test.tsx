import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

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

  it('opens the app after a signed-in account is restored', async () => {
    await render(
      <EntraGate active prepare={async () => ({ username: 'signed-in-user' })}>
        <Text>Cameras</Text>
      </EntraGate>,
    );
    expect(await screen.findByText('Cameras')).toBeTruthy();
  });
});
