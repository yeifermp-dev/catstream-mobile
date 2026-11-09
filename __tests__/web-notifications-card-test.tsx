import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { WebNotificationsCard } from '../src/notifications/WebNotificationsCard';
import type { WebPushBrowser, WebPushEnvironment } from '../src/notifications/webPush';

function environment(overrides: Partial<WebPushEnvironment> = {}): WebPushEnvironment {
  return {
    supported: true,
    ios: false,
    standalone: false,
    showHomeScreenHint: false,
    ...overrides,
  };
}

function browser(overrides: Partial<WebPushBrowser> = {}): WebPushBrowser {
  return {
    requestPermission: jest.fn(async () => 'granted'),
    registerServiceWorker: jest.fn(async () => ({
      pushManager: {
        subscribe: jest.fn(),
        getSubscription: jest.fn(async () => null),
      },
    })),
    getRegistration: jest.fn(async () => null),
    getPublicKey: jest.fn(async () => ({ enabled: true as const, publicKey: 'key' })),
    saveSubscription: jest.fn(async () => undefined),
    deleteSubscription: jest.fn(async () => undefined),
    readSubscribed: jest.fn(async () => false),
    ...overrides,
  };
}

describe('WebNotificationsCard', () => {
  it('shows Enable and calls requestPermission from the tap', async () => {
    let release: (value: string) => void = () => undefined;
    const actions = browser({
      requestPermission: jest.fn(
        () =>
          new Promise<string>((resolve) => {
            release = resolve;
          }),
      ),
    });
    await render(<WebNotificationsCard environment={environment()} browser={actions} />);

    expect(screen.getByText('Alerts for bowl events in this browser.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Enable notifications' }));
    expect(actions.requestPermission).toHaveBeenCalledTimes(1);
    expect(actions.registerServiceWorker).not.toHaveBeenCalled();
    await act(async () => {
      release('denied');
    });
    expect(screen.getByText('Notification permission was not granted')).toBeTruthy();
  });

  it('shows Disable once a subscription exists', async () => {
    const actions = browser({ readSubscribed: jest.fn(async () => true) });
    await render(<WebNotificationsCard environment={environment()} browser={actions} />);
    expect(await screen.findByRole('button', { name: 'Disable notifications' })).toBeTruthy();
  });

  it('shows the Home Screen hint on iOS outside standalone mode', async () => {
    await render(
      <WebNotificationsCard
        environment={environment({
          supported: false,
          ios: true,
          showHomeScreenHint: true,
        })}
        browser={browser()}
      />,
    );
    expect(screen.getByText(/Add to Home Screen/)).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('hides the control when push is unavailable', async () => {
    await render(
      <WebNotificationsCard
        environment={environment({ supported: false })}
        browser={browser()}
      />,
    );
    expect(screen.getByText('Push notifications are not available in this browser.')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
