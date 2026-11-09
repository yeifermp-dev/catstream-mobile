type Listener = (event: Record<string, unknown>) => void;

const readFile = require('fs').readFileSync as (file: string, encoding: 'utf8') => string;
const runInNewContext = require('vm').runInNewContext as (
  code: string,
  sandbox: Record<string, unknown>,
  options?: { filename?: string },
) => unknown;

function loadWorker() {
  const listeners = new Map<string, Listener>();
  const registration = { showNotification: jest.fn(async () => undefined) };
  const clients = {
    matchAll: jest.fn(async () => [] as Array<Record<string, unknown>>),
    openWindow: jest.fn(async () => undefined),
  };
  const scope: Record<string, unknown> = {
    registration,
    clients,
    addEventListener: (type: string, listener: Listener) => {
      listeners.set(type, listener);
    },
  };
  scope.self = scope;
  const source = readFile('public/sw.js', 'utf8');
  runInNewContext(source, scope, { filename: 'sw.js' });
  return { listeners, registration, clients, source };
}

async function dispatch(listener: Listener, event: Record<string, unknown>): Promise<void> {
  const waits: Promise<unknown>[] = [];
  listener({
    ...event,
    waitUntil: (pending: Promise<unknown>) => {
      waits.push(pending);
    },
  });
  await Promise.all(waits);
}

describe('service worker', () => {
  it('shows the push payload and falls back to the events page', async () => {
    const worker = loadWorker();
    const push = worker.listeners.get('push');
    expect(push).toEqual(expect.any(Function));

    await dispatch(push!, {
      data: {
        json: () => ({
          title: 'Bowl event',
          body: 'Something happened',
          url: '/events?eventId=evt-1',
          tag: 'event-evt-1',
        }),
      },
    });

    expect(worker.registration.showNotification).toHaveBeenCalledWith('Bowl event', {
      body: 'Something happened',
      tag: 'event-evt-1',
      data: { url: '/events?eventId=evt-1' },
    });

    await dispatch(push!, {
      data: {
        json: () => {
          throw new Error('bad json');
        },
      },
    });
    expect(worker.registration.showNotification).toHaveBeenLastCalledWith('Catstream', {
      body: '',
      data: { url: '/events' },
    });

    await dispatch(push!, {
      data: { json: () => ({ title: 'Elsewhere', url: 'https://api.example.com/events' }) },
    });
    expect(worker.registration.showNotification).toHaveBeenLastCalledWith('Elsewhere', {
      body: '',
      data: { url: '/events' },
    });
  });

  it('focuses an open window and navigates it, otherwise opens the events page', async () => {
    const worker = loadWorker();
    const click = worker.listeners.get('notificationclick');
    expect(click).toEqual(expect.any(Function));
    const client: {
      focus: jest.Mock;
      navigate: jest.Mock;
      postMessage: jest.Mock;
    } = {
      focus: jest.fn(async () => client),
      navigate: jest.fn(async (url: string) => url),
      postMessage: jest.fn(),
    };
    worker.clients.matchAll.mockResolvedValue([client]);

    const close = jest.fn();
    await dispatch(click!, { notification: { close, data: { url: '/events' } } });
    expect(close).toHaveBeenCalled();
    expect(client.focus).toHaveBeenCalled();
    expect(client.navigate).toHaveBeenCalledWith('/events');
    expect(worker.clients.openWindow).not.toHaveBeenCalled();

    const legacy: {
      focus: jest.Mock;
      postMessage: jest.Mock;
    } = {
      focus: jest.fn(async () => legacy),
      postMessage: jest.fn(),
    };
    worker.clients.matchAll.mockResolvedValue([legacy]);
    await dispatch(click!, { notification: { close, data: {} } });
    expect(legacy.postMessage).toHaveBeenCalledWith({ type: 'web-push-open', url: '/events' });

    worker.clients.matchAll.mockResolvedValue([]);
    await dispatch(click!, { notification: { close, data: { url: '/events' } } });
    expect(worker.clients.openWindow).toHaveBeenCalledWith('/events');
  });

  it('does not register a fetch handler or touch the cache', () => {
    const worker = loadWorker();
    expect(worker.listeners.has('fetch')).toBe(false);
    expect(worker.source).not.toMatch(/\bcaches\b/);
    expect(worker.source).not.toMatch(/addEventListener\(\s*['"]fetch['"]/);
  });
});
